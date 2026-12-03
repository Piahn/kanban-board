"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  Check,
  CheckSquare,
  ChevronRight,
  GitBranch,
  MessageSquare,
} from "lucide-react";
import { Member, Task } from "@/lib/schemas/board";
import { cn, formatDueDate, isTaskOverdue } from "@/lib/utils";
import { MemberAvatar } from "./MemberAvatar";

interface TaskCardProps {
  task: Task;
  member: Member | undefined;
  isSelected: boolean;
  isLaneDone: boolean;
  hasActiveBlocker: boolean;
  subtasksExpanded?: boolean;
  onSelect: (taskId: string) => void;
  onToggleSubtasksExpand?: (taskId: string) => void;
  onToggleSubtask?: (taskId: string, subtaskId: string) => void;
  onOpenSubtask?: (taskId: string, subtaskId: string) => void;
  isDragOverlay?: boolean;
}

export function TaskCard({
  task,
  member,
  isSelected,
  isLaneDone,
  hasActiveBlocker,
  subtasksExpanded = false,
  onSelect,
  onToggleSubtasksExpand,
  onToggleSubtask,
  onOpenSubtask,
  isDragOverlay = false,
}: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: "task",
      task,
    },
    disabled: isDragOverlay,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const totalSubtasks = task.subtasks.length;
  const allSubtasksDone = totalSubtasks > 0 && completedSubtasks === totalSubtasks;
  const overdue = isTaskOverdue(task.dueDate, isLaneDone);

  return (
    <div
      ref={isDragOverlay ? undefined : setNodeRef}
      style={isDragOverlay ? undefined : style}
      {...(isDragOverlay ? {} : attributes)}
      {...(isDragOverlay ? {} : listeners)}
      role="button"
      tabIndex={isDragOverlay ? -1 : 0}
      aria-pressed={isSelected}
      aria-label={`${task.id} ${task.title}`}
      onClick={() => {
        if (!isDragOverlay) onSelect(task.id);
      }}
      onKeyDown={(e) => {
        if (isDragOverlay) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(task.id);
        }
      }}
      className={cn(
        "group relative select-none rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-3 text-left shadow-card-inset transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-cobalt)]",
        isSelected
          ? "border-l-2 border-l-[var(--accent-cobalt)] border-r-[var(--border-strong)] border-y-[var(--border-strong)]"
          : "hover:border-[var(--border-strong)]",
        isDragging && "opacity-35",
        isDragOverlay && "cursor-grabbing border-[var(--border-strong)] shadow-overlay"
      )}
    >
      {/* Top Row: Monospace Task ID & Story Points */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="tabular-mono text-[12px] font-medium leading-[1.2] text-[var(--ink-muted)]">
          {task.id}
        </span>
        {task.storyPoints !== null && (
          <span className="tabular-mono text-[12px] font-medium leading-[1.2] text-[var(--ink-muted)]">
            {task.storyPoints}pt
          </span>
        )}
      </div>

      {/* Card Title (14px / 1.45 / weight 500, max 2 lines) */}
      <h3 className="line-clamp-2 text-[14px] font-medium leading-[1.45] text-[var(--ink-primary)]">
        {task.title}
      </h3>

      {/* Bottom Row: Assignee + compact metadata signals */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <MemberAvatar member={member} size="sm" />
          {task.dueDate && (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[12px] leading-[1.2]",
                overdue ? "font-medium text-[var(--status-crimson)]" : "text-[var(--ink-muted)]"
              )}
              title={
                overdue
                  ? `Overdue (${formatDueDate(task.dueDate)})`
                  : `Due ${formatDueDate(task.dueDate)}`
              }
            >
              <Calendar className="h-3 w-3 shrink-0" />
              <span>{formatDueDate(task.dueDate).replace(/, \d{4}$/, "")}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[12px] text-[var(--ink-muted)]">
          {task.dependsOn.length > 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 tabular-mono",
                hasActiveBlocker ? "text-[var(--status-amber)]" : "text-[var(--ink-muted)]"
              )}
              title={
                hasActiveBlocker
                  ? `Blocked by ${task.dependsOn.join(", ")}`
                  : `Depends on ${task.dependsOn.join(", ")} (completed)`
              }
            >
              <GitBranch className="h-3 w-3" />
              <span>{task.dependsOn.length}</span>
            </span>
          )}

          <span
            className="inline-flex items-center gap-1 tabular-mono"
            title={`${task.comments.length} comments`}
          >
            <MessageSquare className="h-3 w-3" />
            <span>{task.comments.length}</span>
          </span>

          {totalSubtasks > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSubtasksExpand?.(task.id);
              }}
              aria-expanded={subtasksExpanded}
              aria-label={subtasksExpanded ? "Collapse subtasks" : "Expand subtasks"}
              title={`${completedSubtasks}/${totalSubtasks} subtasks`}
              className={cn(
                "inline-flex items-center gap-0.5 rounded-[4px] px-1 py-0.5 tabular-mono transition-colors hover:bg-[var(--bg-elevated)]",
                allSubtasksDone ? "text-[var(--status-sage)]" : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              )}
            >
              <CheckSquare className="h-3 w-3" />
              <span>
                {completedSubtasks}/{totalSubtasks}
              </span>
              <ChevronRight
                className={cn(
                  "h-3 w-3 transition-transform duration-150",
                  subtasksExpanded && "rotate-90"
                )}
              />
            </button>
          )}
        </div>
      </div>

      {/* Expandable Inline Subtasks Drawer on Card (Asana Image 2) */}
      <AnimatePresence initial={false}>
        {subtasksExpanded && totalSubtasks > 0 && !isDragOverlay && (
          <motion.div
            key="card-subtasks"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <ul className="mt-2.5 space-y-1 border-t border-[var(--border-hairline)] pt-2">
              {task.subtasks.map((sub) => (
                <li
                  key={sub.id}
                  className="flex items-center gap-2 rounded-[4px] px-1 py-0.5 text-[12px] hover:bg-[var(--bg-elevated)]/70"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSubtask?.(task.id, sub.id);
                    }}
                    aria-label={sub.completed ? `Mark ${sub.title} incomplete` : `Mark ${sub.title} complete`}
                    className={cn(
                      "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      sub.completed
                        ? "border-[var(--status-sage)] bg-[var(--status-sage)] text-white"
                        : "border-[var(--border-strong)] text-transparent hover:border-[var(--status-sage)]"
                    )}
                  >
                    <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenSubtask?.(task.id, sub.id);
                    }}
                    className={cn(
                      "min-w-0 flex-1 truncate text-left",
                      sub.completed
                        ? "text-[var(--ink-muted)] line-through"
                        : "text-[var(--ink-primary)]"
                    )}
                  >
                    {sub.title}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
