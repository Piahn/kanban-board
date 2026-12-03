"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Calendar as CalendarIcon,
  Check,
  ChevronRight,
  GitBranch,
  MessageSquare,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { Member, Subtask } from "@/lib/schemas/board";
import { cn, formatDueDate, isTaskOverdue } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MemberAvatar } from "./MemberAvatar";

interface SubtaskListProps {
  subtasks: Subtask[];
  members: Member[];
  onAddSubtask: (title: string) => Promise<boolean>;
  onToggleSubtask: (subtaskId: string) => Promise<boolean>;
  onUpdateSubtask: (subtaskId: string, patch: Partial<Subtask>) => Promise<boolean>;
  onDeleteSubtask: (subtaskId: string) => Promise<boolean>;
  onOpenSubtask: (subtaskId: string) => void;
}

export function SubtaskList({
  subtasks,
  members,
  onAddSubtask,
  onToggleSubtask,
  onUpdateSubtask,
  onDeleteSubtask,
  onOpenSubtask,
}: SubtaskListProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [openDateId, setOpenDateId] = useState<string | null>(null);
  const [openAssigneeId, setOpenAssigneeId] = useState<string | null>(null);
  const addInputRef = useRef<HTMLInputElement>(null);

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const completedCount = subtasks.filter((s) => s.completed).length;

  const startAdding = () => {
    setIsAdding(true);
    window.requestAnimationFrame(() => addInputRef.current?.focus());
  };

  const commitAdd = async () => {
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setIsAdding(false);
      return;
    }
    setDraftTitle("");
    await onAddSubtask(trimmed);
    // Keep input open so user can rapidly add multiple subtasks like Asana
    window.requestAnimationFrame(() => addInputRef.current?.focus());
  };

  return (
    <section aria-label="Subtasks" className="space-y-2">
      {/* Header: Subtasks [0 / 2] + */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            Subtasks
          </h3>
          <span className="tabular-mono rounded-[4px] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
            {completedCount} / {subtasks.length}
          </span>
          <button
            type="button"
            onClick={startAdding}
            aria-label="Add subtask"
            title="Add subtask"
            className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Asana-Style Hairline Rows (Images 3 & 4) */}
      <div className="border-t border-[var(--border-hairline)]">
        {subtasks.length > 0 && (
          <ul className="divide-y divide-[var(--border-hairline)] border-b border-[var(--border-hairline)]">
            {subtasks.map((sub) => {
              const assignee = sub.assigneeId ? memberMap.get(sub.assigneeId) : undefined;
              const overdue = isTaskOverdue(sub.dueDate ?? null, sub.completed);
              const childCount = sub.subtasks?.length ?? 0;
              const commentCount = sub.comments?.length ?? 0;

              return (
                <li
                  key={sub.id}
                  className="group flex items-center justify-between gap-2 px-1 py-2 transition-colors hover:bg-[var(--bg-elevated)]/55"
                >
                  {/* Left: Circular Check + Title + subtle depth/comment cues */}
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void onToggleSubtask(sub.id)}
                      aria-label={
                        sub.completed
                          ? `Mark "${sub.title}" incomplete`
                          : `Mark "${sub.title}" complete`
                      }
                      aria-pressed={sub.completed}
                      className={cn(
                        "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
                        sub.completed
                          ? "border-[var(--status-sage)] bg-[var(--status-sage)] text-white"
                          : "border-[var(--border-strong)] text-[var(--ink-muted)] hover:border-[var(--status-sage)] hover:text-[var(--status-sage)]"
                      )}
                    >
                      <Check className="h-3 w-3 stroke-[2.2]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenSubtask(sub.id)}
                      className={cn(
                        "min-w-0 flex-1 truncate text-left text-[13px] leading-[1.4]",
                        sub.completed
                          ? "text-[var(--ink-muted)] line-through"
                          : "text-[var(--ink-primary)]"
                      )}
                    >
                      {sub.title}
                    </button>

                    {(childCount > 0 || commentCount > 0) && (
                      <div className="flex shrink-0 items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                        {childCount > 0 && (
                          <span
                            className="tabular-mono inline-flex items-center gap-0.5"
                            title={`${childCount} nested subtasks`}
                          >
                            <GitBranch className="h-3 w-3" />
                            <span>{childCount}</span>
                          </span>
                        )}
                        {commentCount > 0 && (
                          <span
                            className="tabular-mono inline-flex items-center gap-0.5"
                            title={`${commentCount} comments`}
                          >
                            <MessageSquare className="h-3 w-3" />
                            <span>{commentCount}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right: Quick Due Date, Quick Assignee, Details > Button, Delete (Image 4) */}
                  <div className="flex shrink-0 items-center gap-1">
                    {/* Quick Due Date Popover */}
                    <Popover
                      open={openDateId === sub.id}
                      onOpenChange={(open) => setOpenDateId(open ? sub.id : null)}
                    >
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Set due date for ${sub.title}`}
                          title={
                            sub.dueDate
                              ? `Due ${formatDueDate(sub.dueDate)}`
                              : "Set due date"
                          }
                          className={cn(
                            "inline-flex h-6 items-center gap-1 rounded-full transition-opacity",
                            sub.dueDate
                              ? cn(
                                  "px-1.5 text-[11px]",
                                  overdue
                                    ? "font-medium text-[var(--status-crimson)]"
                                    : "text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
                                )
                              : "w-6 justify-center border border-dashed border-[var(--border-strong)] text-[var(--ink-muted)] opacity-75 hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                          )}
                        >
                          <CalendarIcon className="h-3 w-3 shrink-0" />
                          {sub.dueDate && (
                            <span>{formatDueDate(sub.dueDate).replace(/, \d{4}$/, "")}</span>
                          )}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-auto p-1">
                        <Calendar
                          value={sub.dueDate ?? null}
                          onSelect={(iso) => {
                            void onUpdateSubtask(sub.id, { dueDate: iso });
                            setOpenDateId(null);
                          }}
                        />
                      </PopoverContent>
                    </Popover>

                    {/* Quick Assignee Popover */}
                    <Popover
                      open={openAssigneeId === sub.id}
                      onOpenChange={(open) => setOpenAssigneeId(open ? sub.id : null)}
                    >
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Assign ${sub.title}`}
                          title={assignee ? `Assigned to ${assignee.name}` : "Assign member"}
                          className={cn(
                            "inline-flex h-6 w-6 items-center justify-center rounded-full transition-opacity",
                            assignee
                              ? "opacity-100"
                              : "border border-dashed border-[var(--border-strong)] text-[var(--ink-muted)] opacity-75 hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)] sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                          )}
                        >
                          {assignee ? (
                            <MemberAvatar member={assignee} size="sm" />
                          ) : (
                            <User className="h-3 w-3" />
                          )}
                        </button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-[200px] p-1">
                        <button
                          type="button"
                          onClick={() => {
                            void onUpdateSubtask(sub.id, { assigneeId: null });
                            setOpenAssigneeId(null);
                          }}
                          className="flex w-full items-center rounded-[6px] px-2 py-1.5 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                        >
                          Unassigned
                        </button>
                        {members.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              void onUpdateSubtask(sub.id, { assigneeId: m.id });
                              setOpenAssigneeId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                          >
                            <MemberAvatar member={m} size="sm" />
                            <span className="truncate">{m.name}</span>
                          </button>
                        ))}
                      </PopoverContent>
                    </Popover>

                    {/* Delete subtask */}
                    <button
                      type="button"
                      onClick={() => void onDeleteSubtask(sub.id)}
                      aria-label={`Remove subtask ${sub.title}`}
                      title="Delete subtask"
                      className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--ink-muted)] opacity-75 transition-opacity hover:bg-[var(--bg-surface)] hover:text-[var(--status-crimson)] sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>

                    {/* Open Subtask Details > (Image 4) */}
                    <button
                      type="button"
                      onClick={() => onOpenSubtask(sub.id)}
                      aria-label={`Open subtask details for ${sub.title}`}
                      title="Subtask details"
                      className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)] group-hover:text-[var(--ink-primary)]"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Always-Visible Inline "Add subtask" Row (Images 3 & 4) */}
        <div className="px-1 py-2">
          {isAdding ? (
            <div className="flex items-center gap-2.5">
              <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] text-[var(--ink-muted)]/50">
                <Check className="h-3 w-3" />
              </span>
              <input
                ref={addInputRef}
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void commitAdd();
                  } else if (e.key === "Escape") {
                    setDraftTitle("");
                    setIsAdding(false);
                  }
                }}
                onBlur={() => {
                  if (!draftTitle.trim()) setIsAdding(false);
                }}
                placeholder="Write a subtask and press Enter..."
                aria-label="New subtask title"
                className="flex-1 bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={startAdding}
              className="flex w-full items-center gap-2 text-left text-[13px] text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <span>Add subtask</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
