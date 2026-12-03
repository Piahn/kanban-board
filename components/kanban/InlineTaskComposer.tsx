"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Bug,
  Calendar as CalendarIcon,
  CheckCircle2,
  FileText,
  Hash,
  User,
  X,
} from "lucide-react";
import {
  EMPTY_TIPTAP_DOC,
  Member,
  STORY_POINT_OPTIONS,
  TiptapDoc,
} from "@/lib/schemas/board";
import { cn, formatDueDate } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MemberAvatar } from "./MemberAvatar";

export type TaskTemplateKind = "task" | "user_story" | "bug";

export const TASK_TEMPLATES: Record<
  TaskTemplateKind,
  { label: string; placeholder: string; description: TiptapDoc }
> = {
  task: {
    label: "Task",
    placeholder: "Task title...",
    description: EMPTY_TIPTAP_DOC,
  },
  user_story: {
    label: "User story",
    placeholder: "User story title...",
    description: {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Acceptance criteria" }],
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "As a user, I want to..." }],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Expected outcome" }] }],
            },
          ],
        },
      ],
    },
  },
  bug: {
    label: "Bug",
    placeholder: "Bug summary...",
    description: {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Steps to reproduce" }],
        },
        {
          type: "orderedList",
          content: [
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Trigger condition" }] }],
            },
          ],
        },
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Expected vs actual behavior" }],
        },
        { type: "paragraph" },
      ],
    },
  },
};

export interface InlineCreatePayload {
  title: string;
  assigneeId: string | null;
  dueDate: string | null;
  storyPoints: number | null;
  description: TiptapDoc;
}

interface InlineTaskComposerProps {
  members: Member[];
  initialTemplate?: TaskTemplateKind;
  defaultAssigneeId?: string | null;
  lockAssignee?: boolean;
  onCreate: (payload: InlineCreatePayload) => Promise<void>;
  onCancel: () => void;
}

export function InlineTaskComposer({
  members,
  initialTemplate = "task",
  defaultAssigneeId = null,
  lockAssignee = false,
  onCreate,
  onCancel,
}: InlineTaskComposerProps) {
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState<TaskTemplateKind>(initialTemplate);
  const [assigneeId, setAssigneeId] = useState<string | null>(defaultAssigneeId);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [storyPoints, setStoryPoints] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [dateOpen, setDateOpen] = useState(false);
  const [assigneeOpen, setAssigneeOpen] = useState(false);
  const [pointsOpen, setPointsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);
  const selectedMember = assigneeId ? memberMap.get(assigneeId) : undefined;
  const activeTemplate = TASK_TEMPLATES[template];

  useEffect(() => {
    setTemplate(initialTemplate);
  }, [initialTemplate]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const commit = async (keepOpen: boolean) => {
    const trimmed = title.trim();
    if (!trimmed || isSubmitting) {
      if (!trimmed) onCancel();
      return;
    }

    setIsSubmitting(true);
    await onCreate({
      title: trimmed,
      assigneeId,
      dueDate,
      storyPoints,
      description: activeTemplate.description,
    });
    setIsSubmitting(false);

    if (keepOpen) {
      setTitle("");
      setDueDate(null);
      setStoryPoints(null);
      if (!lockAssignee) setAssigneeId(defaultAssigneeId);
      window.requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      onCancel();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="overflow-hidden"
    >
      <div className="rounded-[6px] border border-[var(--border-hairline)] border-l-2 border-l-[var(--accent-cobalt)] bg-[var(--bg-card)] p-3 shadow-card-inset transition-colors focus-within:border-[var(--border-strong)] focus-within:border-l-[var(--accent-cobalt)]">
        {/* Template selector strip */}
        <div className="mb-2 flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            {(
              [
                { id: "task", label: "Task", icon: CheckCircle2 },
                { id: "user_story", label: "Story", icon: FileText },
                { id: "bug", label: "Bug", icon: Bug },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = template === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTemplate(item.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium transition-colors",
                    active
                      ? "bg-[var(--accent-cobalt)]/15 text-[var(--accent-cobalt)]"
                      : "text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                  )}
                >
                  <Icon className="h-3 w-3" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close inline card"
            className="rounded-[4px] p-0.5 text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Clean Borderless Title Input (no double focus ring) */}
        <input
          ref={inputRef}
          type="text"
          value={title}
          disabled={isSubmitting}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void commit(true);
            } else if (e.key === "Escape") {
              e.preventDefault();
              onCancel();
            }
          }}
          placeholder={activeTemplate.placeholder}
          aria-label="New task title"
          className="w-full border-0 bg-transparent px-0 py-0.5 text-[14px] font-medium leading-[1.45] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 focus:outline-none focus-visible:outline-none"
        />

        {/* Compact Inline Quick-Meta Strip */}
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)]/70 pt-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {!lockAssignee && (
              <Popover open={assigneeOpen} onOpenChange={setAssigneeOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title={selectedMember ? `Assigned to ${selectedMember.name}` : "Assign member"}
                    aria-label="Assign member"
                    className={cn(
                      "inline-flex h-6 shrink-0 items-center justify-center rounded-full transition-colors",
                      selectedMember
                        ? ""
                        : "w-6 border border-dashed border-[var(--border-strong)] text-[var(--ink-muted)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
                    )}
                  >
                    {selectedMember ? (
                      <MemberAvatar member={selectedMember} size="sm" />
                    ) : (
                      <User className="h-3 w-3" />
                    )}
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-[192px] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAssigneeId(null);
                      setAssigneeOpen(false);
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
                        setAssigneeId(m.id);
                        setAssigneeOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <MemberAvatar member={m} size="sm" />
                      <span className="truncate">{m.name}</span>
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
            )}

            <Popover open={dateOpen} onOpenChange={setDateOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  title={dueDate ? `Due ${formatDueDate(dueDate)}` : "Set due date"}
                  aria-label="Set due date"
                  className={cn(
                    "inline-flex h-6 shrink-0 items-center gap-1 rounded-full transition-colors",
                    dueDate
                      ? "bg-[var(--bg-elevated)] px-2 text-[11px] text-[var(--ink-primary)]"
                      : "w-6 justify-center border border-dashed border-[var(--border-strong)] text-[var(--ink-muted)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
                  )}
                >
                  <CalendarIcon className="h-3 w-3 shrink-0" />
                  {dueDate && <span>{formatDueDate(dueDate).replace(/, \d{4}$/, "")}</span>}
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-auto p-1">
                <Calendar
                  value={dueDate}
                  onSelect={(iso) => {
                    setDueDate(iso);
                    setDateOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>

            <Popover open={pointsOpen} onOpenChange={setPointsOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  title="Story points"
                  aria-label="Set story points"
                  className={cn(
                    "tabular-mono inline-flex h-6 shrink-0 items-center gap-0.5 rounded-[6px] px-1.5 text-[11px] transition-colors",
                    storyPoints !== null
                      ? "bg-[var(--bg-elevated)] font-medium text-[var(--ink-primary)]"
                      : "text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                  )}
                >
                  <Hash className="h-3 w-3" />
                  {storyPoints !== null && <span>{storyPoints}pt</span>}
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-[144px] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setStoryPoints(null);
                    setPointsOpen(false);
                  }}
                  className="flex w-full rounded-[6px] px-2 py-1 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)]"
                >
                  None
                </button>
                <div className="mt-0.5 grid grid-cols-4 gap-1 p-0.5">
                  {STORY_POINT_OPTIONS.map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => {
                        setStoryPoints(pt);
                        setPointsOpen(false);
                      }}
                      className={cn(
                        "tabular-mono h-7 rounded-[4px] text-[12px] font-medium transition-colors",
                        storyPoints === pt
                          ? "bg-[var(--accent-cobalt)] text-white"
                          : "text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                      )}
                    >
                      {pt}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <span className="tabular-mono shrink-0 whitespace-nowrap text-[11px] text-[var(--ink-muted)]">
            Enter
          </span>
        </div>
      </div>
    </motion.div>
  );
}
