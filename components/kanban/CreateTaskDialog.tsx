"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  createParagraphDoc,
  Lane,
  LANE_COLOR_DOT_CLASS,
  Member,
  STORY_POINT_OPTIONS,
  TaskStatus,
} from "@/lib/schemas/board";
import { CreateTaskInput } from "@/store/useKanbanStore";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DatePickerField } from "./DatePickerField";

interface CreateTaskDialogProps {
  open: boolean;
  defaultStatus: TaskStatus;
  lanes: Lane[];
  members: Member[];
  onOpenChange: (open: boolean) => void;
  onCreate: (input: CreateTaskInput) => Promise<void>;
}

export function CreateTaskDialog({
  open,
  defaultStatus,
  lanes,
  members,
  onOpenChange,
  onCreate,
}: CreateTaskDialogProps) {
  const sortedLanes = useMemo(
    () => [...lanes].sort((a, b) => a.order - b.order),
    [lanes]
  );

  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [assigneeId, setAssigneeId] = useState<string>("__unassigned__");
  const [storyPoints, setStoryPoints] = useState<string>("__none__");
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle("");
      const validDefault = sortedLanes.some((l) => l.id === defaultStatus)
        ? defaultStatus
        : (sortedLanes[0]?.id ?? "todo");
      setStatus(validDefault);
      setAssigneeId("__unassigned__");
      setStoryPoints("__none__");
      setDueDate(null);
      setNotes("");
    }
  }, [open, defaultStatus, sortedLanes]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setIsSubmitting(true);
    await onCreate({
      title: trimmed,
      status,
      assigneeId: assigneeId === "__unassigned__" ? null : assigneeId,
      storyPoints: storyPoints === "__none__" ? null : Number(storyPoints),
      dueDate,
      description: createParagraphDoc(notes),
    });
    setIsSubmitting(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create task</DialogTitle>
          <DialogDescription>
            Add a task to your local drafting board. You can expand full specs and subtasks in the inspector.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <label
              htmlFor="create-task-title"
              className="text-[13px] font-medium text-[var(--ink-primary)]"
            >
              Title
            </label>
            <Input
              id="create-task-title"
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Backend product filtering by price range"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] text-[var(--ink-muted)]">Category</label>
              <Select value={status} onValueChange={(v) => setStatus(v)}>
                <SelectTrigger aria-label="Category">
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
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] text-[var(--ink-muted)]">Assignee</label>
              <Select value={assigneeId} onValueChange={setAssigneeId}>
                <SelectTrigger aria-label="Assignee">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__unassigned__">Unassigned</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] text-[var(--ink-muted)]">Story points</label>
              <Select value={storyPoints} onValueChange={setStoryPoints}>
                <SelectTrigger aria-label="Story points" className="tabular-mono">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None</SelectItem>
                  {STORY_POINT_OPTIONS.map((pt) => (
                    <SelectItem key={pt} value={String(pt)}>
                      {pt} pt
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] text-[var(--ink-muted)]">Due date</label>
              <DatePickerField
                value={dueDate}
                onChange={setDueDate}
                variant="input"
                ariaLabel="Due date"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="create-task-notes" className="text-[13px] text-[var(--ink-muted)]">
              Initial notes (optional)
            </label>
            <textarea
              id="create-task-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Outline acceptance criteria or context..."
              className="w-full resize-none rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[13px] leading-[1.5] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--border-strong)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-cobalt)]"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!title.trim() || isSubmitting}>
              Create task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
