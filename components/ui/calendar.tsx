"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, getTodayIsoDate } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

interface CalendarProps {
  value: string | null; // YYYY-MM-DD
  onSelect: (isoDate: string | null) => void;
  className?: string;
}

function parseIsoDate(iso: string | null): { year: number; month: number; day: number } | null {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return { year: y, month: m - 1, day: d };
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const dt = new Date(year, monthIndex, day);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function Calendar({ value, onSelect, className }: CalendarProps) {
  const todayIso = getTodayIsoDate();
  const initial = parseIsoDate(value) ?? parseIsoDate(todayIso)!;

  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const cells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const grid: Array<{ iso: string; day: number; inCurrentMonth: boolean }> = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      grid.push({
        iso: toIsoDate(viewYear, viewMonth - 1, day),
        day,
        inCurrentMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      grid.push({
        iso: toIsoDate(viewYear, viewMonth, day),
        day,
        inCurrentMonth: true,
      });
    }

    let trailingDay = 1;
    while (grid.length < 42) {
      grid.push({
        iso: toIsoDate(viewYear, viewMonth + 1, trailingDay),
        day: trailingDay,
        inCurrentMonth: false,
      });
      trailingDay += 1;
    }

    return grid;
  }, [viewYear, viewMonth]);

  return (
    <div
      role="application"
      aria-label="Date picker calendar"
      className={cn("w-[264px] select-none p-2", className)}
    >
      {/* Month / Year Navigation Header */}
      <div className="mb-2.5 flex items-center justify-between px-1">
        <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Row */}
      <div className="mb-1 grid grid-cols-7 text-center">
        {WEEKDAYS.map((wd) => (
          <span
            key={wd}
            className="py-1 text-[11px] font-medium text-[var(--ink-muted)]"
          >
            {wd}
          </span>
        ))}
      </div>

      {/* 6x7 Day Grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((cell) => {
          const isSelected = value === cell.iso;
          const isToday = todayIso === cell.iso;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelect(cell.iso)}
              aria-label={cell.iso}
              aria-pressed={isSelected}
              className={cn(
                "tabular-mono flex h-8 w-8 items-center justify-center rounded-[6px] text-[12px] transition-colors",
                isSelected
                  ? "bg-[var(--accent-cobalt)] font-medium text-white"
                  : isToday
                    ? "border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-medium text-[var(--ink-primary)] hover:border-[var(--accent-cobalt)]"
                    : cell.inCurrentMonth
                      ? "text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                      : "text-[var(--ink-muted)]/45 hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--ink-muted)]"
              )}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      {/* Footer Actions: Clear & Today */}
      <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2 px-1">
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="rounded-[6px] px-2 py-1 text-[12px] font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={() => {
            const t = parseIsoDate(todayIso)!;
            setViewYear(t.year);
            setViewMonth(t.month);
            onSelect(todayIso);
          }}
          className="rounded-[6px] px-2 py-1 text-[12px] font-medium text-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt)]/10"
        >
          Today
        </button>
      </div>
    </div>
  );
}
