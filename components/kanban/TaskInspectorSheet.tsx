"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Fingerprint,
  GitBranch,
  Hash,
  Link2,
  Maximize2,
  Minimize2,
  PanelLeft,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  EMPTY_TIPTAP_DOC,
  Lane,
  LANE_COLOR_DOT_CLASS,
  Member,
  STORY_POINT_OPTIONS,
  Subtask,
  Task,
  TaskStatus,
} from "@/lib/schemas/board";
import {
  findSubtaskByPath,
  getBreadcrumbChain,
} from "@/lib/schemas/subtask-tree";
import { UpdateTaskPatch } from "@/store/useKanbanStore";
import { cn, isTaskOverdue } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MemberAvatar } from "./MemberAvatar";
import { DatePickerField } from "./DatePickerField";
import { SubtaskList } from "./SubtaskList";
import { CommentThread } from "./CommentThread";
import { EditorSkeleton } from "./EditorSkeleton";

const RichTextEditor = dynamic(
  () => import("./RichTextEditor").then((m) => m.RichTextEditor),
  {
    ssr: false,
    loading: () => <EditorSkeleton />,
  }
);

interface TaskInspectorSheetProps {
  boardName: string;
  boardPrefix: string;
  lanes: Lane[];
  task: Task | null;
  subtaskPath: string[];
  allTasks: Task[];
  members: Member[];
  activeAuthorId: string;
  mode: "docked" | "focus";
  onClose: () => void;
  onToggleMode: () => void;
  onSetSubtaskPath: (path: string[]) => void;
  onUpdateTask: (id: string, patch: UpdateTaskPatch) => Promise<boolean>;
  onRequestDelete: (task: Task) => void;
  onAddSubtaskAt: (taskId: string, parentPath: string[], title: string) => Promise<boolean>;
  onUpdateSubtaskAt: (taskId: string, path: string[], patch: Partial<Subtask>) => Promise<boolean>;
  onToggleSubtaskAt: (taskId: string, path: string[]) => Promise<boolean>;
  onDeleteSubtaskAt: (taskId: string, path: string[]) => Promise<boolean>;
  onAddSubtaskCommentAt: (taskId: string, path: string[], content: string) => Promise<boolean>;
  onDeleteSubtaskCommentAt: (taskId: string, path: string[], commentId: string) => Promise<boolean>;
  onAddComment: (taskId: string, content: string) => Promise<boolean>;
  onDeleteComment: (taskId: string, commentId: string) => Promise<boolean>;
  onChangeAuthor: (memberId: string) => void;
  onCopyTaskId: (taskId: string) => void;
}

export function TaskInspectorSheet({
  boardName,
  boardPrefix,
  lanes,
  task,
  subtaskPath,
  allTasks,
  members,
  activeAuthorId,
  mode,
  onClose,
  onToggleMode,
  onSetSubtaskPath,
  onUpdateTask,
  onRequestDelete,
  onAddSubtaskAt,
  onUpdateSubtaskAt,
  onToggleSubtaskAt,
  onDeleteSubtaskAt,
  onAddSubtaskCommentAt,
  onDeleteSubtaskCommentAt,
  onAddComment,
  onDeleteComment,
  onChangeAuthor,
  onCopyTaskId,
}: TaskInspectorSheetProps) {
  const [fullScreenWidth, setFullScreenWidth] = useState<"wide" | "centered">("wide");
  const titleRef = useRef<HTMLTextAreaElement>(null);

  const activeSubtask = useMemo(
    () => (task && subtaskPath.length > 0 ? findSubtaskByPath(task.subtasks, subtaskPath) : null),
    [task, subtaskPath]
  );

  const isSubtaskView = Boolean(task && activeSubtask);
  const breadcrumbs = useMemo(
    () => (task && isSubtaskView ? getBreadcrumbChain(task, subtaskPath) : []),
    [task, isSubtaskView, subtaskPath]
  );

  const activeTitle = activeSubtask ? activeSubtask.title : (task?.title ?? "");
  const activeEntityKey = activeSubtask
    ? `${task?.id}:${activeSubtask.id}`
    : (task?.id ?? "");
  const activeDisplayKey = activeSubtask
    ? (activeSubtask.key ?? activeSubtask.id.toUpperCase())
    : (task?.id ?? "");

  const [titleDraft, setTitleDraft] = useState(activeTitle);

  useEffect(() => {
    setTitleDraft(activeTitle);
  }, [activeEntityKey, activeTitle]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [titleDraft, mode, fullScreenWidth, activeEntityKey]);

  const sortedLanes = useMemo(
    () => [...lanes].sort((a, b) => a.order - b.order),
    [lanes]
  );

  const laneDoneMap = useMemo(
    () => new Map(sortedLanes.map((l) => [l.id, l.isDone])),
    [sortedLanes]
  );

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const otherTasks = useMemo(
    () => (task ? allTasks.filter((t) => t.id !== task.id) : []),
    [allTasks, task]
  );

  const taskDoneMap = useMemo(
    () => new Map(allTasks.map((t) => [t.id, laneDoneMap.get(t.status) ?? false])),
    [allTasks, laneDoneMap]
  );

  const commitTitle = () => {
    if (!task) return;
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      setTitleDraft(activeTitle);
      return;
    }
    if (trimmed === activeTitle) return;

    if (activeSubtask) {
      void onUpdateSubtaskAt(task.id, subtaskPath, { title: trimmed });
    } else {
      void onUpdateTask(task.id, { title: trimmed });
    }
  };

  const activeAssigneeId = activeSubtask
    ? (activeSubtask.assigneeId ?? null)
    : (task?.assigneeId ?? null);
  const activeDueDate = activeSubtask
    ? (activeSubtask.dueDate ?? null)
    : (task?.dueDate ?? null);
  const activeStoryPoints = activeSubtask
    ? (activeSubtask.storyPoints ?? null)
    : (task?.storyPoints ?? null);
  const activeDependsOn = activeSubtask
    ? (activeSubtask.dependsOn ?? [])
    : (task?.dependsOn ?? []);
  const activeDescription = activeSubtask
    ? (activeSubtask.description ?? EMPTY_TIPTAP_DOC)
    : (task?.description ?? EMPTY_TIPTAP_DOC);
  const activeSubtasks = activeSubtask
    ? (activeSubtask.subtasks ?? [])
    : (task?.subtasks ?? []);
  const activeComments = activeSubtask
    ? (activeSubtask.comments ?? [])
    : (task?.comments ?? []);

  const currentLane = task ? sortedLanes.find((l) => l.id === task.status) : undefined;
  const currentAssignee = activeAssigneeId ? memberMap.get(activeAssigneeId) : undefined;
  const isCompletedContext = activeSubtask
    ? activeSubtask.completed
    : (currentLane?.isDone ?? false);

  const handleUpdateAssignee = (assigneeId: string | null) => {
    if (!task) return;
    if (activeSubtask) {
      void onUpdateSubtaskAt(task.id, subtaskPath, { assigneeId });
    } else {
      void onUpdateTask(task.id, { assigneeId });
    }
  };

  const handleUpdateDueDate = (dueDate: string | null) => {
    if (!task) return;
    if (activeSubtask) {
      void onUpdateSubtaskAt(task.id, subtaskPath, { dueDate });
    } else {
      void onUpdateTask(task.id, { dueDate });
    }
  };

  const handleUpdateStoryPoints = (storyPoints: number | null) => {
    if (!task) return;
    if (activeSubtask) {
      void onUpdateSubtaskAt(task.id, subtaskPath, { storyPoints });
    } else {
      void onUpdateTask(task.id, { storyPoints });
    }
  };

  const handleToggleDependency = (depId: string) => {
    if (!task) return;
    const exists = activeDependsOn.includes(depId);
    const nextDeps = exists
      ? activeDependsOn.filter((id) => id !== depId)
      : [...activeDependsOn, depId];
    if (activeSubtask) {
      void onUpdateSubtaskAt(task.id, subtaskPath, { dependsOn: nextDeps });
    } else {
      void onUpdateTask(task.id, { dependsOn: nextDeps });
    }
  };

  const isFocus = mode === "focus";

  return (
    <AnimatePresence>
      {task && (
        <>
          {isFocus && (
            <motion.div
              key="inspector-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={onToggleMode}
              className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px]"
              aria-hidden="true"
            />
          )}

          {/* Full-screen mode uses inset-3/inset-5 (ZERO translate(-50%,-50%) conflict with Framer Motion!) */}
          <motion.aside
            key="inspector-sheet"
            role="region"
            aria-label={`Task inspector for ${activeDisplayKey}`}
            initial={{ opacity: 0, x: isFocus ? 0 : 20, scale: isFocus ? 0.99 : 1 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: isFocus ? 0 : 20, scale: isFocus ? 0.99 : 1 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              "fixed flex flex-col overflow-hidden border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-overlay",
              isFocus
                ? "inset-0 z-40 rounded-none border-0 sm:inset-3 sm:rounded-[12px] sm:border md:inset-5"
                : "inset-0 z-30 rounded-none border-0 sm:inset-3 sm:rounded-[12px] sm:border md:inset-auto md:bottom-3 md:right-3 md:top-3 md:w-[430px] lg:bottom-4 lg:right-4 lg:top-4 lg:w-[496px]"
            )}
          >
            {/* Top Utility Bar (Asana Image 1 & Image 5) */}
            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-2.5">
              {/* Left control: Status pill (root task) OR Mark complete button (subtask) */}
              <div className="flex items-center gap-2">
                {activeSubtask ? (
                  <button
                    type="button"
                    onClick={() => void onToggleSubtaskAt(task.id, subtaskPath)}
                    aria-pressed={activeSubtask.completed}
                    className={cn(
                      "inline-flex h-7 items-center gap-1.5 rounded-[6px] border px-2.5 text-[12px] font-medium transition-colors",
                      activeSubtask.completed
                        ? "border-[var(--status-sage)]/50 bg-[var(--status-sage)]/15 text-[var(--status-sage)]"
                        : "border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 text-[var(--ink-primary)] hover:border-[var(--status-sage)] hover:text-[var(--status-sage)]"
                    )}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{activeSubtask.completed ? "Completed" : "Mark complete"}</span>
                  </button>
                ) : (
                  <Select
                    value={task.status}
                    onValueChange={(value) =>
                      void onUpdateTask(task.id, { status: value as TaskStatus })
                    }
                  >
                    <SelectTrigger
                      aria-label="Category"
                      className="h-7 w-fit min-w-[130px] border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 px-2.5 text-[12px] font-medium"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sortedLanes.map((lane) => (
                        <SelectItem key={lane.id} value={lane.id}>
                          <span className="flex items-center gap-2">
                            <span
                              className={cn(
                                "inline-block h-[6px] w-[6px] rounded-full",
                                LANE_COLOR_DOT_CLASS[lane.color]
                              )}
                            />
                            <span>{lane.label}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <span className="tabular-mono hidden text-[12px] font-medium text-[var(--ink-muted)] sm:inline">
                  {activeDisplayKey}
                </span>
              </div>

              {/* Right utility icons */}
              <div className="flex items-center gap-1">
                {isFocus && (
                  <button
                    type="button"
                    onClick={() =>
                      setFullScreenWidth((w) => (w === "wide" ? "centered" : "wide"))
                    }
                    className="mr-1 inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2 text-[12px] font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                    title="Toggle reading width"
                  >
                    <PanelLeft className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {fullScreenWidth === "wide" ? "Wide view" : "Centered view"}
                    </span>
                  </button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onCopyTaskId(activeDisplayKey)}
                  aria-label={`Copy ID ${activeDisplayKey}`}
                  title={`Copy ${activeDisplayKey}`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onToggleMode}
                  aria-label={isFocus ? "Exit full screen" : "Open full screen"}
                  title={isFocus ? "Dock to side" : "Full screen"}
                >
                  {isFocus ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => {
                    if (activeSubtask) {
                      void onDeleteSubtaskAt(task.id, subtaskPath);
                    } else {
                      onRequestDelete(task);
                    }
                  }}
                  aria-label={
                    activeSubtask
                      ? `Delete subtask ${activeSubtask.title}`
                      : `Delete task ${task.id}`
                  }
                  title={activeSubtask ? "Delete subtask" : "Delete task"}
                  className="hover:text-[var(--status-crimson)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onClose}
                  aria-label="Close inspector"
                  title="Close (Esc)"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </header>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 md:px-7">
              <div
                className={cn(
                  "space-y-4",
                  isFocus && fullScreenWidth === "centered"
                    ? "mx-auto max-w-[820px]"
                    : isFocus
                      ? "mx-auto max-w-[1160px]"
                      : "w-full"
                )}
              >
                {/* Parent Breadcrumb Trail when viewing a Subtask (Image 5) */}
                {isSubtaskView && breadcrumbs.length > 1 && (
                  <nav
                    aria-label="Parent task breadcrumb"
                    className="flex flex-wrap items-center gap-1 text-[12px] text-[var(--ink-muted)]"
                  >
                    {breadcrumbs.slice(0, -1).map((crumb, idx) => (
                      <React.Fragment key={crumb.id}>
                        {idx > 0 && <ChevronRight className="h-3 w-3 shrink-0" />}
                        <button
                          type="button"
                          onClick={() => onSetSubtaskPath(crumb.path)}
                          className="inline-flex max-w-[280px] items-center gap-1 truncate rounded-[4px] px-1 py-0.5 hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                        >
                          {idx === 0 && <ArrowLeft className="h-3 w-3 shrink-0" />}
                          <span className="truncate">{crumb.title}</span>
                        </button>
                      </React.Fragment>
                    ))}
                  </nav>
                )}

                {/* Auto-sizing Editable Title */}
                <div>
                  <textarea
                    ref={titleRef}
                    rows={1}
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={commitTitle}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                    aria-label={isSubtaskView ? "Subtask title" : "Task title"}
                    className="block w-full resize-none overflow-hidden bg-transparent text-[20px] font-semibold leading-[1.3] tracking-[-0.015em] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                  />
                </div>

                {/* Section 1: Core People, Schedule & Dependencies */}
                <div className="grid grid-cols-[94px_1fr] items-center gap-y-1.5 text-[13px] sm:grid-cols-[112px_1fr]">
                  {/* Assignee */}
                  <span className="text-[var(--ink-muted)]">Assignee</span>
                  <div className="group flex items-center gap-1.5">
                    <Select
                      value={activeAssigneeId ?? "__unassigned__"}
                      onValueChange={(val) =>
                        handleUpdateAssignee(val === "__unassigned__" ? null : val)
                      }
                    >
                      <SelectTrigger
                        aria-label="Assignee"
                        className="h-8 w-fit min-w-[180px] border-transparent bg-transparent px-1.5 -ml-1.5 hover:border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)]"
                      >
                        <span className="flex items-center gap-2">
                          <MemberAvatar member={currentAssignee} size="sm" />
                          <span
                            className={cn(
                              currentAssignee
                                ? "font-medium text-[var(--ink-primary)]"
                                : "text-[var(--ink-muted)]"
                            )}
                          >
                            {currentAssignee ? currentAssignee.name : "No assignee"}
                          </span>
                        </span>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__unassigned__">No assignee</SelectItem>
                        {members.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            <span className="flex items-center gap-2">
                              <MemberAvatar member={m} size="sm" />
                              <span>{m.name}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {currentAssignee && (
                      <button
                        type="button"
                        onClick={() => handleUpdateAssignee(null)}
                        aria-label="Clear assignee"
                        className="rounded-[6px] p-1 text-[var(--ink-muted)] opacity-75 transition-opacity hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Due date (Custom Calendar Component) */}
                  <span className="text-[var(--ink-muted)]">Due date</span>
                  <DatePickerField
                    value={activeDueDate}
                    overdue={isTaskOverdue(activeDueDate, isCompletedContext)}
                    onChange={handleUpdateDueDate}
                    variant="inspector"
                  />

                  {/* Dependencies */}
                  <span className="text-[var(--ink-muted)]">Dependencies</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeDependsOn.map((depId) => {
                      const blockerOpen = taskDoneMap.get(depId) !== true;
                      return (
                        <span
                          key={depId}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 tabular-mono text-[12px]",
                            blockerOpen
                              ? "border-[var(--status-amber)]/50 bg-[var(--status-amber)]/10 text-[var(--status-amber)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-muted)]"
                          )}
                        >
                          <GitBranch className="h-3 w-3" />
                          <span>{depId}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleDependency(depId)}
                            aria-label={`Remove dependency ${depId}`}
                            className="ml-0.5 hover:text-[var(--ink-primary)]"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })}

                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex h-7 items-center gap-1.5 rounded-[6px] px-1.5 -ml-1.5 text-[13px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                        >
                          {activeDependsOn.length === 0 ? (
                            <span>Add dependencies</span>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              <span>Add</span>
                            </>
                          )}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[min(288px,calc(100vw-2rem))] p-1.5">
                        <p className="px-2 py-1 text-[12px] font-medium text-[var(--ink-muted)]">
                          Select blocking tasks
                        </p>
                        <div className="max-h-52 space-y-0.5 overflow-y-auto">
                          {otherTasks.length === 0 ? (
                            <p className="px-2 py-3 text-[12px] text-[var(--ink-muted)]">
                              No other tasks on this board.
                            </p>
                          ) : (
                            otherTasks.map((candidate) => {
                              const selected = activeDependsOn.includes(candidate.id);
                              return (
                                <button
                                  key={candidate.id}
                                  type="button"
                                  onClick={() => handleToggleDependency(candidate.id)}
                                  className="flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-left text-[13px] hover:bg-[var(--bg-elevated)]"
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    <span className="tabular-mono shrink-0 text-[12px] text-[var(--ink-muted)]">
                                      {candidate.id}
                                    </span>
                                    <span className="truncate text-[var(--ink-primary)]">
                                      {candidate.title}
                                    </span>
                                  </span>
                                  {selected && (
                                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-cobalt)]" />
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                {/* Section 2: Separated Board / Inherited Board & Field Table (Image 1 & Image 5) */}
                <section aria-label="Board fields" className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                      {isSubtaskView ? "Inherited board" : "Board"}
                    </h3>
                    <span className="tabular-mono rounded-[4px] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                      1
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="flex items-center gap-2 text-[13px] font-medium text-[var(--ink-primary)]">
                      <span className="h-3 w-3 rounded-[3px] bg-[var(--accent-cobalt)]" />
                      <span>{boardName}</span>
                    </span>

                    {!isSubtaskView && (
                      <Select
                        value={task.status}
                        onValueChange={(value) =>
                          void onUpdateTask(task.id, { status: value as TaskStatus })
                        }
                      >
                        <SelectTrigger
                          aria-label="Category"
                          className="h-7 w-fit min-w-[132px] border-[var(--border-strong)] bg-transparent px-2.5 text-[13px] font-medium"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {sortedLanes.map((lane) => (
                            <SelectItem key={lane.id} value={lane.id}>
                              <span className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "inline-block h-[6px] w-[6px] rounded-full",
                                    LANE_COLOR_DOT_CLASS[lane.color]
                                  )}
                                />
                                <span>{lane.label}</span>
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  {/* Hairline 2-column field table for Task/Subtask ID & Story Points */}
                  <div className="overflow-hidden border-y border-[var(--border-hairline)] text-[13px]">
                    <div className="grid grid-cols-[126px_1fr] items-center border-b border-[var(--border-hairline)] sm:grid-cols-[168px_1fr]">
                      <div className="flex items-center gap-2 border-r border-[var(--border-hairline)] px-2.5 py-2.5 text-[var(--ink-muted)]">
                        <Fingerprint className="h-3.5 w-3.5 shrink-0" />
                        <span className="tabular-mono text-[12px]">{boardPrefix}</span>
                      </div>
                      <div className="px-3 py-1.5">
                        <button
                          type="button"
                          onClick={() => onCopyTaskId(activeDisplayKey)}
                          title="Click to copy ID"
                          className="tabular-mono rounded-[6px] px-1.5 py-1 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                        >
                          {activeDisplayKey}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-[126px_1fr] items-center sm:grid-cols-[168px_1fr]">
                      <div className="flex items-center gap-2 border-r border-[var(--border-hairline)] px-2.5 py-2.5 text-[var(--ink-muted)]">
                        <Hash className="h-3.5 w-3.5 shrink-0" />
                        <span>Story points</span>
                      </div>
                      <div className="px-2 py-1">
                        <Select
                          value={
                            activeStoryPoints === null ? "__none__" : String(activeStoryPoints)
                          }
                          onValueChange={(val) =>
                            handleUpdateStoryPoints(val === "__none__" ? null : Number(val))
                          }
                        >
                          <SelectTrigger
                            aria-label="Story points"
                            className="tabular-mono h-8 w-full border-transparent bg-transparent px-2 text-[13px] hover:border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)]"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">—</SelectItem>
                            {STORY_POINT_OPTIONS.map((pt) => (
                              <SelectItem key={pt} value={String(pt)}>
                                {pt}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Section 3: Asana-Style Description Editor */}
                <section aria-label="Description" className="space-y-2 pt-1">
                  <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
                    Description
                  </h3>
                  <RichTextEditor
                    taskId={activeEntityKey}
                    initialContent={activeDescription}
                    members={members}
                    onChange={(doc) => {
                      if (activeSubtask) {
                        void onUpdateSubtaskAt(task.id, subtaskPath, { description: doc });
                      } else {
                        void onUpdateTask(task.id, { description: doc });
                      }
                    }}
                  />
                </section>

                {/* Section 4: Asana-Style Subtasks with Deep Drill-Down (Images 3, 4, 5) */}
                <SubtaskList
                  subtasks={activeSubtasks}
                  members={members}
                  onAddSubtask={(title) => onAddSubtaskAt(task.id, subtaskPath, title)}
                  onToggleSubtask={(subId) =>
                    onToggleSubtaskAt(task.id, [...subtaskPath, subId])
                  }
                  onUpdateSubtask={(subId, patch) =>
                    onUpdateSubtaskAt(task.id, [...subtaskPath, subId], patch)
                  }
                  onDeleteSubtask={(subId) =>
                    onDeleteSubtaskAt(task.id, [...subtaskPath, subId])
                  }
                  onOpenSubtask={(subId) => onSetSubtaskPath([...subtaskPath, subId])}
                />

                <hr className="border-[var(--border-hairline)]" />

                {/* Section 5: Threaded Comments for Current Task or Subtask */}
                <CommentThread
                  comments={activeComments}
                  members={members}
                  activeAuthorId={activeAuthorId}
                  onChangeAuthor={onChangeAuthor}
                  onAddComment={(content) =>
                    activeSubtask
                      ? onAddSubtaskCommentAt(task.id, subtaskPath, content)
                      : onAddComment(task.id, content)
                  }
                  onDeleteComment={(commentId) =>
                    activeSubtask
                      ? onDeleteSubtaskCommentAt(task.id, subtaskPath, commentId)
                      : onDeleteComment(task.id, commentId)
                  }
                />
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
