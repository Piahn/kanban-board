"use client";

import React, { useState } from "react";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { cn, formatDueDate } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface DatePickerFieldProps {
  value: string | null;
  onChange: (isoDate: string | null) => void;
  overdue?: boolean;
  variant?: "inspector" | "input";
  ariaLabel?: string;
}

export function DatePickerField({
  value,
  onChange,
  overdue = false,
  variant = "inspector",
  ariaLabel = "Due date",
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);

  const handleSelect = (iso: string | null) => {
    onChange(iso);
    setOpen(false);
  };

  if (variant === "input") {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={ariaLabel}
            className={cn(
              "flex h-8 w-full items-center justify-between gap-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 text-[13px] transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-cobalt)]",
              value ? "text-[var(--ink-primary)]" : "text-[var(--ink-muted)]"
            )}
          >
            <span className="flex items-center gap-2 truncate">
              <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              <span>{value ? formatDueDate(value) : "No due date"}</span>
            </span>
            {value && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear due date"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(null);
                }}
                className="rounded-[4px] p-0.5 text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3 w-3" />
              </span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-1">
          <Calendar value={value} onSelect={handleSelect} />
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className="group flex items-center gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={ariaLabel}
            className="inline-flex h-8 items-center gap-2.5 rounded-[6px] px-1.5 -ml-1.5 text-[13px] transition-colors hover:bg-[var(--bg-elevated)]"
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                value
                  ? overdue
                    ? "border-[var(--status-crimson)]/60 text-[var(--status-crimson)]"
                    : "border-[var(--border-strong)] text-[var(--ink-primary)]"
                  : "border-dashed border-[var(--border-strong)] text-[var(--ink-muted)]"
              )}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
            </span>
            <span
              className={cn(
                value
                  ? overdue
                    ? "font-medium text-[var(--status-crimson)]"
                    : "text-[var(--ink-primary)]"
                  : "text-[var(--ink-muted)]"
              )}
            >
              {value ? formatDueDate(value) : "No due date"}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-1">
          <Calendar value={value} onSelect={handleSelect} />
        </PopoverContent>
      </Popover>

      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Clear due date"
          className="rounded-[6px] p-1 text-[var(--ink-muted)] opacity-0 transition-opacity hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] group-hover:opacity-100 focus-visible:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
