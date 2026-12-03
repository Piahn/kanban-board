"use client";

import React, { useEffect, useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftToLine,
  Bug,
  CheckCircle2,
  FileText,
  GripVertical,
  Plus,
} from "lucide-react";
import {
  Lane,
  LANE_COLOR_DOT_CLASS,
  Member,
  Task,
  TaskStatus,
} from "@/lib/schemas/board";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TaskCard } from "./TaskCard";
import { TaskCardSkeleton } from "./BoardSkeleton";
import { SectionSettingsMenu } from "./SectionSettingsMenu";
import {
  InlineCreatePayload,
  InlineTaskComposer,
  TaskTemplateKind,
} from "./InlineTaskComposer";

export interface DirectCreateSignal {
  laneId: string;
  template: TaskTemplateKind;
  nonce: number;
}

interface KanbanLaneProps {
  lane: Lane;
  tasks: Task[];
  members: Member[];
  allTaskDoneMap: Map<string, boolean>;
  memberMap: Map<string, Member>;
  selectedTaskId: string | null;
  canDeleteLane: boolean;
  hideEmptyLanes: boolean;
  expandedCardSubtasks: Record<string, boolean>;
  directCreateSignal: DirectCreateSignal | null;
  unfilteredCount: number;
  hasActiveFilter: boolean;
  isViewTransitioning: boolean;
  onClearFilters: () => void;
  onSelectTask: (taskId: string) => void;
  onToggleCardSubtasksExpand: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onOpenSubtask: (taskId: string, subtaskId: string) => void;
  onInlineCreate: (status: TaskStatus, payload: InlineCreatePayload) => Promise<void>;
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

export function KanbanLane({
  lane,
  tasks,
  members,
  allTaskDoneMap,
  memberMap,
  selectedTaskId,
  canDeleteLane,
  hideEmptyLanes,
  expandedCardSubtasks,
  directCreateSignal,
  unfilteredCount,
  hasActiveFilter,
  isViewTransitioning,
  onClearFilters,
  onSelectTask,
  onToggleCardSubtasksExpand,
  onToggleSubtask,
  onOpenSubtask,
  onInlineCreate,
  onAddSectionAt,
  onUpdateLane,
  onToggleCollapse,
  onExpandAllColumns,
  onCollapseAllColumns,
  onExpandAllSubtasks,
  onCollapseAllSubtasks,
  onToggleHideEmptyLanes,
  onDeleteLane,
}: KanbanLaneProps) {
  const {
    attributes: colAttrs,
    listeners: colListeners,
    setNodeRef: setSortableRef,
    transform: colTransform,
    transition: colTransition,
    isDragging: isColDragging,
  } = useSortable({
    id: `col:${lane.id}`,
    data: {
      type: "lane-sortable",
      lane,
    },
  });

  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `lane:${lane.id}`,
    data: {
      type: "lane",
      status: lane.id,
    },
  });

  const [isAdding, setIsAdding] = useState(false);
  const [composerTemplate, setComposerTemplate] = useState<TaskTemplateKind>("task");
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState(lane.label);
  const renameInputRef = useRef<HTMLInputElement>(null);

  // Respond when user presses N or clicks "+ Add task" in the bottom dock
  useEffect(() => {
    if (directCreateSignal && directCreateSignal.laneId === lane.id) {
      setComposerTemplate(directCreateSignal.template);
      setIsAdding(true);
    }
  }, [directCreateSignal, lane.id]);

  const colStyle: React.CSSProperties = {
    transform: CSS.Translate.toString(colTransform),
    transition: colTransition,
  };

  const openInlineComposer = (template: TaskTemplateKind = "task") => {
    setComposerTemplate(template);
    setTemplateMenuOpen(false);
    setIsAdding(true);
  };

  const startRenaming = () => {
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

  const setCombinedRef = (node: HTMLElement | null) => {
    setSortableRef(node);
    setDropRef(node);
  };

  return (
    <motion.section
      ref={setCombinedRef}
      style={colStyle}
      layout="position"
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      aria-label={lane.label}
      className={cn(
        "flex h-full shrink-0 snap-start flex-col border-r border-[var(--border-hairline)] transition-[width,background-color] duration-200",
        lane.collapsed
          ? "w-[54px] items-center px-1.5 pt-1 sm:w-[58px]"
          : "w-[calc(100vw-3rem)] max-w-[336px] px-3 sm:w-[304px] sm:max-w-none sm:px-4",
        isOver && "bg-[var(--accent-cobalt)]/[0.05]",
        isColDragging && "opacity-40"
      )}
    >
      {lane.collapsed ? (
        /* Collapsed Vertical Pill State */
        <button
          type="button"
          {...colAttrs}
          {...colListeners}
          onClick={() => onToggleCollapse(lane.id)}
          title={`Expand ${lane.label} (${tasks.length})`}
          aria-label={`Expand section ${lane.label}, ${tasks.length} tasks`}
          className={cn(
            "flex w-10 flex-col items-center gap-3 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3 text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]",
            isOver && "border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/10"
          )}
        >
          <span
            className={cn(
              "h-[6px] w-[6px] shrink-0 rounded-full",
              LANE_COLOR_DOT_CLASS[lane.color]
            )}
          />
          <span
            style={{ writingMode: "vertical-rl" }}
            className="max-h-[220px] truncate text-[13px] font-semibold tracking-tight text-[var(--ink-primary)]"
          >
            {lane.label}
          </span>
          <span
            style={{ writingMode: "vertical-rl" }}
            className="tabular-mono text-[12px] font-medium text-[var(--ink-muted)]"
          >
            {tasks.length}
          </span>
        </button>
      ) : (
        <>
          {/* Expanded Section Header with + Template Picker (Image 3) & Settings Menu */}
          <header className="group/header mb-3 flex items-center justify-between gap-1.5 rounded-[8px] border border-transparent px-1 py-1 transition-colors hover:border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]/75">
            <div
              {...(isRenaming ? {} : colAttrs)}
              {...(isRenaming ? {} : colListeners)}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-2",
                !isRenaming && "cursor-grab active:cursor-grabbing"
              )}
            >
              <GripVertical className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]/40 transition-colors group-hover/header:text-[var(--ink-muted)]" />
              <span
                className={cn(
                  "h-[6px] w-[6px] shrink-0 rounded-full",
                  LANE_COLOR_DOT_CLASS[lane.color]
                )}
                aria-hidden="true"
              />
              {isRenaming ? (
                <input
                  ref={renameInputRef}
                  type="text"
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitRename();
                    } else if (e.key === "Escape") {
                      setRenameDraft(lane.label);
                      setIsRenaming(false);
                    }
                  }}
                  aria-label="Rename section"
                  className="min-w-0 flex-1 rounded-[4px] border border-[var(--accent-cobalt)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[14px] font-semibold text-[var(--ink-primary)] focus:outline-none"
                />
              ) : (
                <h2
                  onDoubleClick={startRenaming}
                  title="Drag to reorder or double-click to rename"
                  className="truncate text-[14px] font-semibold leading-[1.4] text-[var(--ink-primary)]"
                >
                  {lane.label}
                </h2>
              )}
              {!isRenaming && (
                <span className="tabular-mono shrink-0 text-[12px] font-medium text-[var(--ink-muted)]">
                  {tasks.length}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onToggleCollapse(lane.id)}
                aria-label={`Collapse ${lane.label}`}
                title="Collapse column"
                className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--ink-muted)] opacity-75 transition-opacity hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] sm:opacity-0 sm:group-hover/header:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
              >
                <ArrowLeftToLine className="h-3.5 w-3.5" />
              </button>

              {/* + Template Menu (Image 3: Task, User story, Bug) */}
              <Popover open={templateMenuOpen} onOpenChange={setTemplateMenuOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    aria-label={`Add task to ${lane.label}`}
                    title={`Add to ${lane.label}`}
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]",
                      templateMenuOpen && "bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
                    )}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" sideOffset={6} className="w-[208px] p-1.5">
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => openInlineComposer("task")}
                      className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                        <span>Task</span>
                      </span>
                      <span className="rounded-[4px] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] text-[var(--ink-muted)]">
                        Default
                      </span>
                    </button>

                    <hr className="my-1 border-[var(--border-hairline)]" />

                    <p className="px-2.5 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
                      Task templates
                    </p>

                    <button
                      type="button"
                      onClick={() => openInlineComposer("user_story")}
                      className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
                      <span>User story</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openInlineComposer("bug")}
                      className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <Bug className="h-3.5 w-3.5 text-[var(--status-crimson)]" />
                      <span>Bug</span>
                    </button>
                  </div>
                </PopoverContent>
              </Popover>

              <SectionSettingsMenu
                lane={lane}
                canDelete={canDeleteLane}
                hideEmptyLanes={hideEmptyLanes}
                onStartRename={startRenaming}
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
          </header>

          {/* Independently scrolling task stack */}
          <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto pb-8 pr-0.5">
            {isViewTransitioning ? (
              <motion.div
                key="lane-skeleton-transition"
                initial={{ opacity: 0.4 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="flex flex-col gap-2.5"
                aria-busy="true"
              >
                {Array.from(
                  { length: Math.max(1, Math.min(3, unfilteredCount || 1)) },
                  (_, idx) => (
                    <TaskCardSkeleton key={idx} />
                  )
                )}
              </motion.div>
            ) : (
              <>
                <SortableContext
                  items={tasks.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <AnimatePresence initial={false}>
                    {tasks.map((task) => {
                      const hasActiveBlocker = task.dependsOn.some(
                        (depId) => allTaskDoneMap.get(depId) !== true
                      );
                      return (
                        <motion.div
                          key={task.id}
                          layout="position"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        >
                          <TaskCard
                            task={task}
                            member={task.assigneeId ? memberMap.get(task.assigneeId) : undefined}
                            isSelected={selectedTaskId === task.id}
                            isLaneDone={lane.isDone}
                            hasActiveBlocker={hasActiveBlocker}
                            subtasksExpanded={Boolean(expandedCardSubtasks[task.id])}
                            onSelect={onSelectTask}
                            onToggleSubtasksExpand={onToggleCardSubtasksExpand}
                            onToggleSubtask={onToggleSubtask}
                            onOpenSubtask={onOpenSubtask}
                          />
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </SortableContext>

                {tasks.length === 0 && !isAdding && (
                  hasActiveFilter ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-2.5"
                    >
                      {/* Ghost Skeleton Card so filtered-out lanes retain calm structure */}
                      <div className="rounded-[6px] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-card)]/35 p-3 opacity-70">
                        <div className="mb-2 flex items-center justify-between">
                          <div className="h-2.5 w-12 rounded-[4px] bg-[var(--bg-elevated)]" />
                          <div className="h-2.5 w-6 rounded-[4px] bg-[var(--bg-elevated)]" />
                        </div>
                        <div className="space-y-1.5">
                          <div className="h-3 w-[82%] rounded-[4px] bg-[var(--bg-elevated)]" />
                          <div className="h-3 w-[54%] rounded-[4px] bg-[var(--bg-elevated)]" />
                        </div>
                        <div className="mt-3 flex items-center justify-between pt-1">
                          <span className="text-[12px] text-[var(--ink-muted)]">
                            {unfilteredCount > 0
                              ? `${unfilteredCount} hidden by filter`
                              : "No matching tasks"}
                          </span>
                          {unfilteredCount > 0 && (
                            <button
                              type="button"
                              onClick={onClearFilters}
                              className="text-[12px] font-medium text-[var(--accent-cobalt)] hover:underline"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                    ) : (
                    <p className="px-1 py-2 text-[13px] leading-[1.5] text-[var(--ink-muted)]">
                      No tasks in {lane.label} yet. Press N or add one below.
                    </p>
                  )
                )}
              </>
            )}

            {/* Direct Inline Drafting Card — mode="wait" prevents vertical jump on close */}
            <AnimatePresence mode="wait" initial={false}>
              {isAdding ? (
                <InlineTaskComposer
                  key="lane-inline-composer"
                  members={members}
                  initialTemplate={composerTemplate}
                  onCreate={(payload) => onInlineCreate(lane.id, payload)}
                  onCancel={() => setIsAdding(false)}
                />
              ) : (
                <motion.button
                  key="lane-add-trigger"
                  type="button"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                  onClick={() => openInlineComposer("task")}
                  className="flex w-full items-center gap-1.5 rounded-[6px] px-2 py-1.5 text-[13px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--ink-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add task</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </>
      )}
    </motion.section>
  );
}
