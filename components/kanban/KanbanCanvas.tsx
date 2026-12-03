"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  closestCorners,
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { Check, Eye, GripVertical, Plus } from "lucide-react";
import {
  Lane,
  LANE_COLOR_DOT_CLASS,
  LANE_COLOR_LABELS,
  LANE_COLORS,
  LaneColor,
  Member,
  ReorderItem,
  Task,
  TaskStatus,
} from "@/lib/schemas/board";
import { BoardGroupBy, BoardSortBy } from "@/store/useKanbanStore";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DirectCreateSignal, KanbanLane } from "./KanbanLane";
import { TaskCard } from "./TaskCard";
import { InlineCreatePayload } from "./InlineTaskComposer";
import {
  AssigneeSwimlaneBoard,
  AssigneeSwimlaneGroup,
} from "./AssigneeSwimlaneBoard";
import { EmptyCanvasWelcome } from "./EmptyCanvasWelcome";

interface KanbanCanvasProps {
  boardName: string;
  lanes: Lane[];
  tasks: Task[];
  allTasks: Task[];
  members: Member[];
  selectedTaskId: string | null;
  isInspectorDocked: boolean;
  groupBy: BoardGroupBy;
  sortBy: BoardSortBy;
  hideEmptyLanes: boolean;
  expandedCardSubtasks: Record<string, boolean>;
  collapsedAssigneeGroups: Record<string, boolean>;
  directCreateSignal: DirectCreateSignal | null;
  focusAddSectionSignal?: number;
  hasActiveFilter: boolean;
  isViewTransitioning: boolean;
  onClearFilters: () => void;
  onSelectTask: (taskId: string) => void;
  onToggleCardSubtasksExpand: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onOpenSubtask: (taskId: string, subtaskId: string) => void;
  onInlineCreate: (
    status: TaskStatus,
    payload: InlineCreatePayload
  ) => Promise<void>;
  onReorderTasks: (updates: ReorderItem[]) => Promise<boolean>;
  onMoveTaskToAssigneeCell: (
    taskId: string,
    targetLaneId: string,
    targetAssigneeId: string | null
  ) => Promise<void>;
  onAddLane: (label: string, color?: LaneColor, isDone?: boolean) => Lane | null;
  onRestoreDefaultLanes: () => void;
  onOpenFile: () => void;
  onOpenCommandPalette: () => void;
  onAddSectionAt: (referenceLaneId: string, position: "left" | "right") => void;
  onUpdateLane: (
    laneId: string,
    patch: Partial<Pick<Lane, "label" | "color" | "isDone" | "collapsed">>
  ) => void;
  onToggleLaneCollapse: (laneId: string) => void;
  onSetAllLanesCollapsed: (collapsed: boolean) => void;
  onReorderLanes: (orderedLaneIds: string[]) => void;
  onDeleteLane: (laneId: string) => void;
  onSetAllCardSubtasksExpanded: (expanded: boolean) => void;
  onToggleHideEmptyLanes: () => void;
  onToggleAssigneeGroupCollapsed: (groupKey: string) => void;
}

function resolveTargetLane(overId: string, laneIds: Set<string>, tasks: Task[]): string | null {
  if (overId.startsWith("lane:")) {
    const candidate = overId.replace("lane:", "");
    return laneIds.has(candidate) ? candidate : null;
  }
  if (overId.startsWith("col:")) {
    const candidate = overId.replace("col:", "");
    return laneIds.has(candidate) ? candidate : null;
  }
  if (overId.startsWith("cell:")) {
    const parts = overId.split(":");
    const candidate = parts[2];
    return candidate && laneIds.has(candidate) ? candidate : null;
  }
  const overTask = tasks.find((t) => t.id === overId);
  return overTask ? overTask.status : null;
}

function sortLaneTasks(list: Task[], sortBy: BoardSortBy): Task[] {
  const copy = [...list];
  if (sortBy === "due_date") {
    return copy.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return a.order - b.order;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }
  if (sortBy === "story_points") {
    return copy.sort((a, b) => (b.storyPoints ?? -1) - (a.storyPoints ?? -1));
  }
  if (sortBy === "newest") {
    return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return copy.sort((a, b) => a.order - b.order);
}

export function KanbanCanvas({
  boardName,
  lanes,
  tasks,
  allTasks,
  members,
  selectedTaskId,
  isInspectorDocked,
  groupBy,
  sortBy,
  hideEmptyLanes,
  expandedCardSubtasks,
  collapsedAssigneeGroups,
  directCreateSignal,
  focusAddSectionSignal = 0,
  hasActiveFilter,
  isViewTransitioning,
  onClearFilters,
  onSelectTask,
  onToggleCardSubtasksExpand,
  onToggleSubtask,
  onOpenSubtask,
  onInlineCreate,
  onReorderTasks,
  onMoveTaskToAssigneeCell,
  onAddLane,
  onRestoreDefaultLanes,
  onOpenFile,
  onOpenCommandPalette,
  onAddSectionAt,
  onUpdateLane,
  onToggleLaneCollapse,
  onSetAllLanesCollapsed,
  onReorderLanes,
  onDeleteLane,
  onSetAllCardSubtasksExpanded,
  onToggleHideEmptyLanes,
  onToggleAssigneeGroupCollapsed,
}: KanbanCanvasProps) {
  const [activeDragType, setActiveDragType] = useState<"task" | "lane" | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [dragPreviewMap, setDragPreviewMap] = useState<
    Map<string, { status: TaskStatus; order: number }> | null
  >(null);

  // Inline "+ Add section" drafting state
  const [addingSection, setAddingSection] = useState(false);
  const [sectionName, setSectionName] = useState("");
  const [sectionColor, setSectionColor] = useState<LaneColor>("cobalt");
  const [sectionIsDone, setSectionIsDone] = useState(false);
  const sectionInputRef = useRef<HTMLInputElement>(null);

  const openAddSectionForm = () => {
    setAddingSection(true);
    window.requestAnimationFrame(() => sectionInputRef.current?.focus());
  };

  useEffect(() => {
    if (focusAddSectionSignal > 0) {
      setAddingSection(true);
      window.requestAnimationFrame(() => sectionInputRef.current?.focus());
    }
  }, [focusAddSectionSignal]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const sortedLanes = useMemo(
    () => [...lanes].sort((a, b) => a.order - b.order),
    [lanes]
  );

  const laneIdSet = useMemo(() => new Set(sortedLanes.map((l) => l.id)), [sortedLanes]);
  const laneDoneMap = useMemo(
    () => new Map(sortedLanes.map((l) => [l.id, l.isDone])),
    [sortedLanes]
  );
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const allTaskDoneMap = useMemo(
    () => new Map(allTasks.map((t) => [t.id, laneDoneMap.get(t.status) ?? false])),
    [allTasks, laneDoneMap]
  );

  const effectiveTasks = useMemo(() => {
    if (!dragPreviewMap) return tasks;
    return tasks.map((t) => {
      const override = dragPreviewMap.get(t.id);
      return override ? { ...t, status: override.status, order: override.order } : t;
    });
  }, [tasks, dragPreviewMap]);

  const unfilteredLaneCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of allTasks) {
      counts.set(t.status, (counts.get(t.status) ?? 0) + 1);
    }
    return counts;
  }, [allTasks]);

  const tasksByLane = useMemo(() => {
    const grouped = new Map<string, Task[]>();
    for (const lane of sortedLanes) {
      grouped.set(lane.id, []);
    }
    for (const task of effectiveTasks) {
      const bucket = grouped.get(task.status);
      if (bucket) bucket.push(task);
    }
    for (const [id, list] of grouped.entries()) {
      grouped.set(id, sortLaneTasks(list, sortBy));
    }
    return grouped;
  }, [effectiveTasks, sortedLanes, sortBy]);

  const visibleLanes = useMemo(() => {
    if (!hideEmptyLanes) return sortedLanes;
    return sortedLanes.filter((lane) => (tasksByLane.get(lane.id)?.length ?? 0) > 0);
  }, [sortedLanes, hideEmptyLanes, tasksByLane]);

  const hiddenEmptyCount = sortedLanes.length - visibleLanes.length;

  const assigneeGroups = useMemo<AssigneeSwimlaneGroup[]>(() => {
    const groups: AssigneeSwimlaneGroup[] = members.map((m) => ({
      key: m.id,
      memberId: m.id,
      member: m,
      label: m.name,
    }));
    groups.push({
      key: "__unassigned__",
      memberId: null,
      member: null,
      label: "Unassigned",
    });
    // Sort groups with tasks first while keeping Unassigned visible
    return groups.sort((a, b) => {
      const countA = effectiveTasks.filter((t) => (t.assigneeId ?? "__unassigned__") === a.key).length;
      const countB = effectiveTasks.filter((t) => (t.assigneeId ?? "__unassigned__") === b.key).length;
      if (countA > 0 && countB === 0) return -1;
      if (countA === 0 && countB > 0) return 1;
      return 0;
    });
  }, [members, effectiveTasks]);

  const activeTask =
    activeDragType === "task" && activeDragId
      ? effectiveTasks.find((t) => t.id === activeDragId) ?? null
      : null;

  const activeLane =
    activeDragType === "lane" && activeDragId
      ? sortedLanes.find((l) => l.id === activeDragId.replace("col:", "")) ?? null
      : null;

  const computeTaskReorder = (
    activeId: string,
    overId: string,
    baseTasks: Task[]
  ): { nextMap: Map<string, { status: TaskStatus; order: number }>; updates: ReorderItem[] } | null => {
    const moving = baseTasks.find((t) => t.id === activeId);
    if (!moving) return null;

    const targetStatus = resolveTargetLane(overId, laneIdSet, baseTasks);
    if (!targetStatus) return null;

    const grouped = new Map<string, Task[]>();
    for (const lane of sortedLanes) {
      grouped.set(lane.id, []);
    }
    for (const t of baseTasks) {
      const bucket = grouped.get(t.status);
      if (bucket) bucket.push(t);
    }
    for (const bucket of grouped.values()) {
      bucket.sort((a, b) => a.order - b.order);
    }

    const sourceStatus = moving.status;
    const isContainerDrop =
      overId.startsWith("lane:") || overId.startsWith("col:") || overId.startsWith("cell:");

    if (sourceStatus === targetStatus) {
      const laneList = grouped.get(sourceStatus) ?? [];
      const oldIndex = laneList.findIndex((t) => t.id === activeId);
      const newIndex = isContainerDrop
        ? laneList.length - 1
        : laneList.findIndex((t) => t.id === overId);

      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return null;
      grouped.set(sourceStatus, arrayMove(laneList, oldIndex, newIndex));
    } else {
      const sourceList = (grouped.get(sourceStatus) ?? []).filter((t) => t.id !== activeId);
      grouped.set(sourceStatus, sourceList);

      const destList = [...(grouped.get(targetStatus) ?? [])];
      const insertAt = isContainerDrop
        ? destList.length
        : destList.findIndex((t) => t.id === overId);
      const movedTask: Task = { ...moving, status: targetStatus };

      if (insertAt === -1) {
        destList.push(movedTask);
      } else {
        destList.splice(insertAt, 0, movedTask);
      }
      grouped.set(targetStatus, destList);
    }

    const affectedLanes = Array.from(new Set([sourceStatus, targetStatus]));
    const nextMap = new Map<string, { status: TaskStatus; order: number }>();
    const updates: ReorderItem[] = [];

    for (const [laneId, list] of grouped.entries()) {
      list.forEach((t, idx) => {
        nextMap.set(t.id, { status: laneId, order: idx });
        if (affectedLanes.includes(laneId)) {
          updates.push({ id: t.id, status: laneId, order: idx });
        }
      });
    }

    return { nextMap, updates };
  };

  const handleDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    if (id.startsWith("col:")) {
      setActiveDragType("lane");
      setActiveDragId(id);
    } else {
      setActiveDragType("task");
      setActiveDragId(id);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    if (activeDragType !== "task" || groupBy === "assignee") return;
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const moving = effectiveTasks.find((t) => t.id === activeId);
    const targetLane = resolveTargetLane(overId, laneIdSet, effectiveTasks);
    if (!moving || !targetLane || moving.status === targetLane) return;

    const result = computeTaskReorder(activeId, overId, effectiveTasks);
    if (result) {
      setDragPreviewMap(result.nextMap);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const activeId = String(active.id);
    const currentType = activeDragType;
    const currentEffective = effectiveTasks;

    setActiveDragType(null);
    setActiveDragId(null);
    setDragPreviewMap(null);

    if (!over) return;
    const overId = String(over.id);

    // 1. Horizontal Section Rearrangement (Image 3)
    if (currentType === "lane") {
      const fromLaneId = activeId.replace("col:", "");
      const toLaneId = resolveTargetLane(overId, laneIdSet, currentEffective);
      if (!toLaneId || fromLaneId === toLaneId) return;

      const currentOrder = sortedLanes.map((l) => l.id);
      const oldIdx = currentOrder.indexOf(fromLaneId);
      const newIdx = currentOrder.indexOf(toLaneId);
      if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
        onReorderLanes(arrayMove(currentOrder, oldIdx, newIdx));
      }
      return;
    }

    // 2. Swimlane Assignee Cell Drop (Image 5)
    if (groupBy === "assignee") {
      const movingTask = tasks.find((t) => t.id === activeId);
      if (!movingTask) return;

      let targetLaneId: string | null = null;
      let targetAssigneeId: string | null = movingTask.assigneeId;

      if (overId.startsWith("cell:")) {
        const [, assigneeKey, laneId] = overId.split(":");
        targetLaneId = laneId ?? null;
        targetAssigneeId = assigneeKey === "__unassigned__" ? null : (assigneeKey ?? null);
      } else {
        const overTask = tasks.find((t) => t.id === overId);
        if (overTask) {
          targetLaneId = overTask.status;
          targetAssigneeId = overTask.assigneeId;
        }
      }

      if (
        targetLaneId &&
        (targetLaneId !== movingTask.status || targetAssigneeId !== movingTask.assigneeId)
      ) {
        void onMoveTaskToAssigneeCell(movingTask.id, targetLaneId, targetAssigneeId);
      }
      return;
    }

    // 3. Standard Column Task Drop & Reorder
    const result = computeTaskReorder(activeId, overId, currentEffective);
    if (result && result.updates.length > 0) {
      void onReorderTasks(result.updates);
      return;
    }

    if (dragPreviewMap) {
      const updates: ReorderItem[] = [];
      for (const [id, pos] of dragPreviewMap.entries()) {
        const original = tasks.find((t) => t.id === id);
        if (!original || original.status !== pos.status || original.order !== pos.order) {
          updates.push({ id, status: pos.status, order: pos.order });
        }
      }
      if (updates.length > 0) {
        void onReorderTasks(updates);
      }
    }
  };

  const handleDragCancel = () => {
    setActiveDragType(null);
    setActiveDragId(null);
    setDragPreviewMap(null);
  };

  const handleCreateSection = (e: React.FormEvent) => {
    e.preventDefault();
    const created = onAddLane(sectionName, sectionColor, sectionIsDone);
    if (created) {
      setSectionName("");
      setSectionColor("cobalt");
      setSectionIsDone(false);
      setAddingSection(false);
    }
  };

  const noSections = sortedLanes.length === 0;

  const addSectionColumn = (
    <div
      className={cn(
        "flex w-[calc(100vw-3rem)] max-w-[300px] shrink-0 snap-start flex-col gap-2.5 pt-1 sm:w-[268px] sm:max-w-none",
        noSections ? "h-auto px-0" : "h-full px-3 sm:px-4"
      )}
    >
      {hiddenEmptyCount > 0 && (
        <button
          type="button"
          onClick={onToggleHideEmptyLanes}
          className="flex h-8 items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-[12px] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>
            Show {hiddenEmptyCount} hidden empty{" "}
            {hiddenEmptyCount === 1 ? "column" : "columns"}
          </span>
        </button>
      )}

      {addingSection ? (
        <form
          onSubmit={handleCreateSection}
          className="space-y-3 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 shadow-overlay"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="new-section-name"
              className="text-[12px] font-medium text-[var(--ink-muted)]"
            >
              New section
            </label>
            <Input
              ref={sectionInputRef}
              id="new-section-name"
              autoFocus
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setAddingSection(false);
                  setSectionName("");
                }
              }}
              placeholder="e.g. Backlog, QA, Blocked"
              required
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[12px] text-[var(--ink-muted)]">Indicator color</span>
            <div className="flex items-center gap-1.5">
              {LANE_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSectionColor(color)}
                  aria-label={`Color ${LANE_COLOR_LABELS[color]}`}
                  title={LANE_COLOR_LABELS[color]}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-[6px] border transition-colors",
                    sectionColor === color
                      ? "border-[var(--accent-cobalt)] bg-[var(--bg-elevated)]"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                  )}
                >
                  <span
                    className={cn("h-2.5 w-2.5 rounded-full", LANE_COLOR_DOT_CLASS[color])}
                  />
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            role="checkbox"
            aria-checked={sectionIsDone}
            onClick={() => setSectionIsDone((prev) => !prev)}
            className="flex w-full items-center gap-2 rounded-[6px] py-0.5 text-left text-[12px] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
          >
            <span
              className={cn(
                "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                sectionIsDone
                  ? "border-[var(--status-sage)] bg-[var(--status-sage)] text-white"
                  : "border-[var(--border-strong)] bg-[var(--bg-elevated)]"
              )}
            >
              {sectionIsDone && <Check className="h-3 w-3 stroke-[2.5]" />}
            </span>
            <span>Counts as completed</span>
          </button>

          <div className="flex items-center justify-end gap-1.5 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setAddingSection(false);
                setSectionName("");
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!sectionName.trim()}>
              Add section
            </Button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={openAddSectionForm}
          className={cn(
            "flex h-9 w-full items-center gap-2 rounded-[6px] border border-dashed px-3 text-[13px] font-medium transition-colors",
            noSections
              ? "border-[var(--border-strong)] bg-[var(--bg-surface)]/55 text-[var(--ink-primary)] hover:border-[var(--ink-muted)] hover:bg-[var(--bg-surface)]"
              : "border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--ink-primary)]"
          )}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add section</span>
        </button>
      )}
    </div>
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div
        className={cn(
          "relative z-0 flex h-full w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden px-3 pb-[74px] pt-[62px] transition-[padding] duration-200 sm:snap-none sm:px-6 sm:pb-[76px] sm:pt-[68px]",
          isInspectorDocked && "lg:pr-[516px]"
        )}
      >
        {noSections ? (
          <EmptyCanvasWelcome
            boardName={boardName}
            isAddingSection={addingSection}
            addSectionSlot={addSectionColumn}
            onStartAddSection={openAddSectionForm}
            onRestoreDefaultLanes={onRestoreDefaultLanes}
            onOpenFile={onOpenFile}
            onOpenCommandPalette={onOpenCommandPalette}
          />
        ) : visibleLanes.length === 0 && hideEmptyLanes ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-center">
            <p className="text-[14px] font-medium text-[var(--ink-primary)]">
              All {sortedLanes.length} empty columns are hidden.
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={onToggleHideEmptyLanes}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Show empty columns</span>
            </Button>
          </div>
        ) : groupBy === "assignee" ? (
          /* Grouped by Assignee Swimlane Board (Image 5) */
          <AssigneeSwimlaneBoard
            lanes={visibleLanes}
            groups={assigneeGroups}
            tasks={effectiveTasks}
            members={members}
            allTaskDoneMap={allTaskDoneMap}
            memberMap={memberMap}
            selectedTaskId={selectedTaskId}
            canDeleteLane={sortedLanes.length >= 1}
            hideEmptyLanes={hideEmptyLanes}
            expandedCardSubtasks={expandedCardSubtasks}
            collapsedGroups={collapsedAssigneeGroups}
            isViewTransitioning={isViewTransitioning}
            onToggleGroupCollapsed={onToggleAssigneeGroupCollapsed}
            onSelectTask={onSelectTask}
            onToggleCardSubtasksExpand={onToggleCardSubtasksExpand}
            onToggleSubtask={onToggleSubtask}
            onOpenSubtask={onOpenSubtask}
            onInlineCreateForAssignee={onInlineCreate}
            onAddSectionAt={onAddSectionAt}
            onUpdateLane={onUpdateLane}
            onToggleCollapse={onToggleLaneCollapse}
            onExpandAllColumns={() => onSetAllLanesCollapsed(false)}
            onCollapseAllColumns={() => onSetAllLanesCollapsed(true)}
            onExpandAllSubtasks={() => onSetAllCardSubtasksExpanded(true)}
            onCollapseAllSubtasks={() => onSetAllCardSubtasksExpanded(false)}
            onToggleHideEmptyLanes={onToggleHideEmptyLanes}
            onDeleteLane={onDeleteLane}
          />
        ) : (
          /* Open Dot-Grid Collapsible & Sortable Columns (Images 1, 2, 3, 4) */
          <div className="flex h-full min-w-max items-stretch">
            <SortableContext
              items={visibleLanes.map((l) => `col:${l.id}`)}
              strategy={horizontalListSortingStrategy}
            >
              {visibleLanes.map((lane) => (
                <KanbanLane
                  key={lane.id}
                  lane={lane}
                  tasks={tasksByLane.get(lane.id) ?? []}
                  members={members}
                  allTaskDoneMap={allTaskDoneMap}
                  memberMap={memberMap}
                  selectedTaskId={selectedTaskId}
                  canDeleteLane={sortedLanes.length >= 1}
                  hideEmptyLanes={hideEmptyLanes}
                  expandedCardSubtasks={expandedCardSubtasks}
                  directCreateSignal={directCreateSignal}
                  unfilteredCount={unfilteredLaneCounts.get(lane.id) ?? 0}
                  hasActiveFilter={hasActiveFilter}
                  isViewTransitioning={isViewTransitioning}
                  onClearFilters={onClearFilters}
                  onSelectTask={onSelectTask}
                  onToggleCardSubtasksExpand={onToggleCardSubtasksExpand}
                  onToggleSubtask={onToggleSubtask}
                  onOpenSubtask={onOpenSubtask}
                  onInlineCreate={onInlineCreate}
                  onAddSectionAt={onAddSectionAt}
                  onUpdateLane={onUpdateLane}
                  onToggleCollapse={onToggleLaneCollapse}
                  onExpandAllColumns={() => onSetAllLanesCollapsed(false)}
                  onCollapseAllColumns={() => onSetAllLanesCollapsed(true)}
                  onExpandAllSubtasks={() => onSetAllCardSubtasksExpanded(true)}
                  onCollapseAllSubtasks={() => onSetAllCardSubtasksExpanded(false)}
                  onToggleHideEmptyLanes={onToggleHideEmptyLanes}
                  onDeleteLane={onDeleteLane}
                />
              ))}
            </SortableContext>

            {/* Hidden empty columns reminder + "+ Add section" */}
            {addSectionColumn}
          </div>
        )}
      </div>

      {/* Crisp Drag Overlay for either Task Cards OR Rearranging Section Headers (Image 3) */}
      <DragOverlay zIndex={50} dropAnimation={null}>
        {activeTask ? (
          <div className="w-[272px]">
            <TaskCard
              task={activeTask}
              member={activeTask.assigneeId ? memberMap.get(activeTask.assigneeId) : undefined}
              isSelected={selectedTaskId === activeTask.id}
              isLaneDone={laneDoneMap.get(activeTask.status) ?? false}
              hasActiveBlocker={activeTask.dependsOn.some(
                (depId) => allTaskDoneMap.get(depId) !== true
              )}
              onSelect={() => {}}
              isDragOverlay
            />
          </div>
        ) : activeLane ? (
          <div className="flex h-10 w-[260px] cursor-grabbing items-center justify-between gap-2 rounded-[8px] border border-[var(--accent-cobalt)] bg-[var(--bg-surface)] px-3 shadow-overlay">
            <div className="flex min-w-0 items-center gap-2">
              <GripVertical className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span
                className={cn(
                  "h-[6px] w-[6px] shrink-0 rounded-full",
                  LANE_COLOR_DOT_CLASS[activeLane.color]
                )}
              />
              <span className="truncate text-[14px] font-semibold text-[var(--ink-primary)]">
                {activeLane.label}
              </span>
            </div>
            <span className="tabular-mono text-[12px] font-medium text-[var(--ink-muted)]">
              {tasksByLane.get(activeLane.id)?.length ?? 0}
            </span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
