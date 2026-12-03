"use client";

import React, { useMemo, useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  horizontalListSortingStrategy,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftToLine,
  ChevronDown,
  Columns3,
  GripVertical,
  Plus,
  Users,
} from "lucide-react";
import {
  Lane,
  LANE_COLOR_DOT_CLASS,
  Member,
  Task,
  TaskStatus,
} from "@/lib/schemas/board";
import { cn } from "@/lib/utils";
import { MemberAvatar } from "./MemberAvatar";
import { TaskCard } from "./TaskCard";
import { TaskCardSkeleton } from "./BoardSkeleton";
import { SectionSettingsMenu } from "./SectionSettingsMenu";
import { InlineCreatePayload, InlineTaskComposer } from "./InlineTaskComposer";

export interface AssigneeSwimlaneGroup {
  key: string; // member.id or "__unassigned__"
  memberId: string | null;
  member: Member | null;
  label: string;
}

interface SwimlaneColumnHeaderProps {
  lane: Lane;
  totalCount: number;
  canDeleteLane: boolean;
  hideEmptyLanes: boolean;
  onAddSectionAt: (referenceLaneId: string, position: "left" | "right") => void;
  onUpdateLane: (
    laneId: string,
    patch: Partial<Pick<Lane, "label" | "color" | "isDone" | "collapsed">>
  ) => void;
  onToggleCollapse: (laneId: string) => void;
  onExpandAllColumns: () => void;
  onCollapseAllColumns: () => void;
  onExpandAllSubtasks: () => void;
  onCollapseAllSubtasks: () => void;
  onToggleHideEmptyLanes: () => void;
  onDeleteLane: (laneId: string) => void;
}

function SwimlaneColumnHeader({
  lane,
  totalCount,
  canDeleteLane,
  hideEmptyLanes,
  onAddSectionAt,
  onUpdateLane,
  onToggleCollapse,
  onExpandAllColumns,
  onCollapseAllColumns,
  onExpandAllSubtasks,
  onCollapseAllSubtasks,
  onToggleHideEmptyLanes,
  onDeleteLane,
}: SwimlaneColumnHeaderProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `col:${lane.id}`,
    data: { type: "lane-sortable", lane },
  });

  const [isRenaming, setIsRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState(lane.label);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const startRename = () => {
    setRenameDraft(lane.label);
    setIsRenaming(true);
    window.requestAnimationFrame(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    });
  };

  const commitRename = () => {
    setIsRenaming(false);
    const trimmed = renameDraft.trim();
    if (trimmed && trimmed !== lane.label) {
      onUpdateLane(lane.id, { label: trimmed });
    } else {
      setRenameDraft(lane.label);
    }
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout="position"
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "shrink-0 border-r border-[var(--border-hairline)] transition-[width] duration-200 last:border-r-0",
        lane.collapsed ? "flex w-[52px] items-center justify-center px-1 sm:w-[56px]" : "w-[252px] px-2.5 sm:w-[304px] sm:px-3",
        isDragging && "opacity-40"
      )}
    >
      {lane.collapsed ? (
        <button
          type="button"
          {...attributes}
          {...listeners}
          onClick={() => onToggleCollapse(lane.id)}
          title={`Expand ${lane.label} (${totalCount})`}
          className="flex h-8 w-10 items-center justify-center gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
        >
          <span className={cn("h-[6px] w-[6px] rounded-full", LANE_COLOR_DOT_CLASS[lane.color])} />
          <span className="tabular-mono text-[var(--ink-muted)]">{totalCount}</span>
        </button>
      ) : (
        <div className="group/header flex h-8 items-center justify-between gap-1 rounded-[6px] px-1 transition-colors hover:bg-[var(--bg-surface)]/80">
          <div
            {...(isRenaming ? {} : attributes)}
            {...(isRenaming ? {} : listeners)}
            className={cn(
              "flex min-w-0 flex-1 items-center gap-2",
              !isRenaming && "cursor-grab active:cursor-grabbing"
            )}
          >
            <GripVertical className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]/40 group-hover/header:text-[var(--ink-muted)]" />
            <span
              className={cn("h-[6px] w-[6px] shrink-0 rounded-full", LANE_COLOR_DOT_CLASS[lane.color])}
            />
            {isRenaming ? (
              <input
                ref={renameInputRef}
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitRename();
                  if (e.key === "Escape") {
                    setRenameDraft(lane.label);
                    setIsRenaming(false);
                  }
                }}
                className="min-w-0 flex-1 rounded-[4px] border border-[var(--accent-cobalt)] bg-[var(--bg-elevated)] px-1 text-[13px] font-semibold text-[var(--ink-primary)] focus:outline-none"
              />
            ) : (
              <span
                onDoubleClick={startRename}
                className="truncate text-[13px] font-semibold text-[var(--ink-primary)]"
              >
                {lane.label}
              </span>
            )}
            <span className="tabular-mono shrink-0 text-[12px] text-[var(--ink-muted)]">
              {totalCount}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onToggleCollapse(lane.id)}
              title="Collapse column"
              aria-label={`Collapse ${lane.label}`}
              className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--ink-muted)] opacity-0 transition-opacity hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] group-hover/header:opacity-100 focus-visible:opacity-100"
            >
              <ArrowLeftToLine className="h-3.5 w-3.5" />
            </button>

            <SectionSettingsMenu
              lane={lane}
              canDelete={canDeleteLane}
              hideEmptyLanes={hideEmptyLanes}
              onStartRename={startRename}
              onAddSectionAt={(pos) => onAddSectionAt(lane.id, pos)}
              onUpdateLane={(patch) => onUpdateLane(lane.id, patch)}
              onToggleCollapse={() => onToggleCollapse(lane.id)}
              onExpandAllColumns={onExpandAllColumns}
              onCollapseAllColumns={onCollapseAllColumns}
              onExpandAllSubtasks={onExpandAllSubtasks}
              onCollapseAllSubtasks={onCollapseAllSubtasks}
              onToggleHideEmptyLanes={onToggleHideEmptyLanes}
              onDelete={() => onDeleteLane(lane.id)}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}

interface SwimlaneCellProps {
  group: AssigneeSwimlaneGroup;
  lane: Lane;
  tasks: Task[];
  members: Member[];
  allTaskDoneMap: Map<string, boolean>;
  memberMap: Map<string, Member>;
  selectedTaskId: string | null;
  expandedCardSubtasks: Record<string, boolean>;
  isViewTransitioning: boolean;
  onSelectTask: (taskId: string) => void;
  onToggleCardSubtasksExpand: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onOpenSubtask: (taskId: string, subtaskId: string) => void;
  onToggleCollapse: (laneId: string) => void;
  onInlineCreateForAssignee: (
    status: TaskStatus,
    payload: InlineCreatePayload
  ) => Promise<void>;
}

function SwimlaneCell({
  group,
  lane,
  tasks,
  members,
  allTaskDoneMap,
  memberMap,
  selectedTaskId,
  expandedCardSubtasks,
  isViewTransitioning,
  onSelectTask,
  onToggleCardSubtasksExpand,
  onToggleSubtask,
  onOpenSubtask,
  onToggleCollapse,
  onInlineCreateForAssignee,
}: SwimlaneCellProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `cell:${group.key}:${lane.id}`,
    data: {
      type: "swimlane-cell",
      status: lane.id,
      assigneeId: group.memberId,
    },
  });

  const [isAdding, setIsAdding] = useState(false);

  return (
    <motion.div
      ref={setNodeRef}
      layout="position"
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "shrink-0 border-r border-[var(--border-hairline)] py-2 transition-[width,background-color] duration-200 last:border-r-0",
        lane.collapsed ? "flex w-[52px] items-start justify-center px-1 sm:w-[56px] sm:px-1.5" : "w-[252px] px-2.5 sm:w-[304px] sm:px-3",
        isOver && "bg-[var(--accent-cobalt)]/[0.06]"
      )}
    >
      {lane.collapsed ? (
        <button
          type="button"
          onClick={() => onToggleCollapse(lane.id)}
          title={`Expand ${lane.label} (${tasks.length} in ${group.label})`}
          className={cn(
            "flex min-h-[60px] w-10 flex-col items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 py-2 text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]",
            isOver && "border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/10"
          )}
        >
          <span className="tabular-mono text-[12px] font-medium">{tasks.length}</span>
        </button>
      ) : (
        <div className="flex min-h-[60px] flex-col gap-2">
          {isViewTransitioning ? (
            <TaskCardSkeleton />
          ) : (
            <SortableContext
              items={tasks.map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <AnimatePresence initial={false}>
                {tasks.map((task) => (
                  <motion.div
                    key={task.id}
                    layout="position"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                  >
                    <TaskCard
                      task={task}
                      member={task.assigneeId ? memberMap.get(task.assigneeId) : undefined}
                      isSelected={selectedTaskId === task.id}
                      isLaneDone={lane.isDone}
                      hasActiveBlocker={task.dependsOn.some(
                        (depId) => allTaskDoneMap.get(depId) !== true
                      )}
                      subtasksExpanded={Boolean(expandedCardSubtasks[task.id])}
                      onSelect={onSelectTask}
                      onToggleSubtasksExpand={onToggleCardSubtasksExpand}
                      onToggleSubtask={onToggleSubtask}
                      onOpenSubtask={onOpenSubtask}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </SortableContext>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {isAdding ? (
              <InlineTaskComposer
                key="swimlane-composer"
                members={members}
                defaultAssigneeId={group.memberId}
                lockAssignee
                onCreate={(payload) => onInlineCreateForAssignee(lane.id, payload)}
                onCancel={() => setIsAdding(false)}
              />
            ) : (
              <motion.button
                key="swimlane-add-trigger"
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
                onClick={() => setIsAdding(true)}
                className="flex w-full items-center gap-1.5 rounded-[6px] px-2 py-1 text-[12px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--ink-primary)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add task</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

interface AssigneeSwimlaneBoardProps {
  lanes: Lane[];
  groups: AssigneeSwimlaneGroup[];
  tasks: Task[];
  members: Member[];
  allTaskDoneMap: Map<string, boolean>;
  memberMap: Map<string, Member>;
  selectedTaskId: string | null;
  canDeleteLane: boolean;
  hideEmptyLanes: boolean;
  expandedCardSubtasks: Record<string, boolean>;
  collapsedGroups: Record<string, boolean>;
  isViewTransitioning: boolean;
  onToggleGroupCollapsed: (groupKey: string) => void;
  onSelectTask: (taskId: string) => void;
  onToggleCardSubtasksExpand: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onOpenSubtask: (taskId: string, subtaskId: string) => void;
  onInlineCreateForAssignee: (
    status: TaskStatus,
    payload: InlineCreatePayload
  ) => Promise<void>;
  onAddSectionAt: (referenceLaneId: string, position: "left" | "right") => void;
  onUpdateLane: (
    laneId: string,
    patch: Partial<Pick<Lane, "label" | "color" | "isDone" | "collapsed">>
  ) => void;
  onToggleCollapse: (laneId: string) => void;
  onExpandAllColumns: () => void;
  onCollapseAllColumns: () => void;
  onExpandAllSubtasks: () => void;
  onCollapseAllSubtasks: () => void;
  onToggleHideEmptyLanes: () => void;
  onDeleteLane: (laneId: string) => void;
}

export function AssigneeSwimlaneBoard({
  lanes,
  groups,
  tasks,
  members,
  allTaskDoneMap,
  memberMap,
  selectedTaskId,
  canDeleteLane,
  hideEmptyLanes,
  expandedCardSubtasks,
  collapsedGroups,
  isViewTransitioning,
  onToggleGroupCollapsed,
  onSelectTask,
  onToggleCardSubtasksExpand,
  onToggleSubtask,
  onOpenSubtask,
  onInlineCreateForAssignee,
  onAddSectionAt,
  onUpdateLane,
  onToggleCollapse,
  onExpandAllColumns,
  onCollapseAllColumns,
  onExpandAllSubtasks,
  onCollapseAllSubtasks,
  onToggleHideEmptyLanes,
  onDeleteLane,
}: AssigneeSwimlaneBoardProps) {
  const [showEmptyAssignees, setShowEmptyAssignees] = useState(false);

  const allColumnsCollapsed = lanes.length > 0 && lanes.every((l) => l.collapsed);

  const { visibleGroups, hiddenEmptyGroupCount } = useMemo(() => {
    const withTasks = groups.filter((g) =>
      tasks.some((t) => (t.assigneeId ?? "__unassigned__") === g.key)
    );
    if (showEmptyAssignees) {
      return { visibleGroups: groups, hiddenEmptyGroupCount: 0 };
    }
    // If board has 0 tasks total, keep Unassigned visible so user can add directly
    if (withTasks.length === 0) {
      const unassigned = groups.find((g) => g.key === "__unassigned__");
      const fallback = unassigned ? [unassigned] : groups.slice(0, 1);
      return {
        visibleGroups: fallback,
        hiddenEmptyGroupCount: Math.max(0, groups.length - fallback.length),
      };
    }
    return {
      visibleGroups: withTasks,
      hiddenEmptyGroupCount: Math.max(0, groups.length - withTasks.length),
    };
  }, [groups, tasks, showEmptyAssignees]);

  return (
    <div className="flex h-full w-full min-w-max flex-col overflow-y-auto pb-14">
      {/* Sticky Top Section Header Bar */}
      <div className="sticky top-0 z-10 flex items-center border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 py-2 backdrop-blur-[2px]">
        <SortableContext
          items={lanes.map((l) => `col:${l.id}`)}
          strategy={horizontalListSortingStrategy}
        >
          {lanes.map((lane) => (
            <SwimlaneColumnHeader
              key={lane.id}
              lane={lane}
              totalCount={tasks.filter((t) => t.status === lane.id).length}
              canDeleteLane={canDeleteLane}
              hideEmptyLanes={hideEmptyLanes}
              onAddSectionAt={onAddSectionAt}
              onUpdateLane={onUpdateLane}
              onToggleCollapse={onToggleCollapse}
              onExpandAllColumns={onExpandAllColumns}
              onCollapseAllColumns={onCollapseAllColumns}
              onExpandAllSubtasks={onExpandAllSubtasks}
              onCollapseAllSubtasks={onCollapseAllSubtasks}
              onToggleHideEmptyLanes={onToggleHideEmptyLanes}
              onDeleteLane={onDeleteLane}
            />
          ))}
        </SortableContext>

        {allColumnsCollapsed && (
          <button
            type="button"
            onClick={onExpandAllColumns}
            className="ml-3 inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-[12px] font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
          >
            <Columns3 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <span>Expand all columns</span>
          </button>
        )}
      </div>

      {/* Compact Collapsible Assignee Swimlane Rows */}
      <div className="divide-y divide-[var(--border-hairline)]">
        {visibleGroups.map((group) => {
          const groupTasks = tasks.filter(
            (t) => (t.assigneeId ?? "__unassigned__") === group.key
          );
          const isGroupCollapsed = Boolean(collapsedGroups[group.key]);

          return (
            <div key={group.key} className="py-1.5">
              {/* Compact Assignee Swimlane Header */}
              <button
                type="button"
                onClick={() => onToggleGroupCollapsed(group.key)}
                aria-expanded={!isGroupCollapsed}
                className="mb-1 flex items-center gap-2 rounded-[6px] px-2 py-1 text-left transition-colors hover:bg-[var(--bg-surface)]/80"
              >
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform duration-150",
                    isGroupCollapsed && "-rotate-90"
                  )}
                />
                {group.member && <MemberAvatar member={group.member} size="sm" />}
                <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                  {group.label}
                </span>
                <span className="tabular-mono text-[12px] font-medium text-[var(--ink-muted)]">
                  {groupTasks.length}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {!isGroupCollapsed && (
                  <motion.div
                    key={`swimlane-${group.key}`}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-stretch">
                      {lanes.map((lane) => (
                        <SwimlaneCell
                          key={`${group.key}-${lane.id}`}
                          group={group}
                          lane={lane}
                          tasks={groupTasks.filter((t) => t.status === lane.id)}
                          members={members}
                          allTaskDoneMap={allTaskDoneMap}
                          memberMap={memberMap}
                          selectedTaskId={selectedTaskId}
                          expandedCardSubtasks={expandedCardSubtasks}
                          isViewTransitioning={isViewTransitioning}
                          onSelectTask={onSelectTask}
                          onToggleCardSubtasksExpand={onToggleCardSubtasksExpand}
                          onToggleSubtask={onToggleSubtask}
                          onOpenSubtask={onOpenSubtask}
                          onToggleCollapse={onToggleCollapse}
                          onInlineCreateForAssignee={onInlineCreateForAssignee}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Subtle Toggle for Empty Assignees (prevents empty-row sprawl) */}
      {(hiddenEmptyGroupCount > 0 || showEmptyAssignees) && (
        <div className="px-2 pt-3">
          <button
            type="button"
            onClick={() => setShowEmptyAssignees((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-dashed border-[var(--border-hairline)] px-2.5 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--ink-primary)]"
          >
            <Users className="h-3.5 w-3.5" />
            <span>
              {showEmptyAssignees
                ? "Hide empty assignees"
                : `Show ${hiddenEmptyGroupCount} empty ${hiddenEmptyGroupCount === 1 ? "assignee" : "assignees"}`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
