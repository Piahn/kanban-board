"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const GRID_COLS = 8;
const GRID_ROWS = 6;

interface TableSizePickerProps {
  onInsert: (rows: number, cols: number) => void;
}

export function TableSizePicker({ onInsert }: TableSizePickerProps) {
  const [colsInput, setColsInput] = useState(3);
  const [rowsInput, setRowsInput] = useState(3);
  const [hovered, setHovered] = useState<{ cols: number; rows: number } | null>(null);

  const activeCols = hovered ? hovered.cols : colsInput;
  const activeRows = hovered ? hovered.rows : rowsInput;

  const clamp = (val: number, max: number) => Math.max(1, Math.min(max, Math.floor(val || 1)));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onInsert(clamp(rowsInput, 20), clamp(colsInput, 12));
  };

  return (
    <form onSubmit={handleSubmit} className="w-[238px] space-y-2.5 p-2">
      {/* Columns x Rows Numeric Inputs (Image 1) */}
      <div className="flex items-end gap-2">
        <div className="flex-1 space-y-1">
          <label
            htmlFor="table-cols-input"
            className="block text-[12px] text-[var(--ink-muted)]"
          >
            Columns
          </label>
          <input
            id="table-cols-input"
            type="number"
            min={1}
            max={12}
            value={colsInput}
            onChange={(e) => setColsInput(clamp(Number(e.target.value), 12))}
            className="tabular-mono h-8 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2 text-[13px] text-[var(--ink-primary)] focus:border-[var(--accent-cobalt)] focus:outline-none"
          />
        </div>

        <span className="pb-1.5 text-[13px] text-[var(--ink-muted)]" aria-hidden="true">
          ×
        </span>

        <div className="flex-1 space-y-1">
          <label
            htmlFor="table-rows-input"
            className="block text-[12px] text-[var(--ink-muted)]"
          >
            Rows
          </label>
          <input
            id="table-rows-input"
            type="number"
            min={1}
            max={20}
            value={rowsInput}
            onChange={(e) => setRowsInput(clamp(Number(e.target.value), 20))}
            className="tabular-mono h-8 w-full rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 text-[13px] text-[var(--ink-primary)] focus:border-[var(--accent-cobalt)] focus:outline-none"
          />
        </div>
      </div>

      {/* 8 x 6 Interactive Hover Grid */}
      <div
        onMouseLeave={() => setHovered(null)}
        className="grid grid-cols-8 gap-1 pt-0.5"
        role="grid"
        aria-label="Table size grid"
      >
        {Array.from({ length: GRID_ROWS }, (_, rowIdx) =>
          Array.from({ length: GRID_COLS }, (_, colIdx) => {
            const r = rowIdx + 1;
            const c = colIdx + 1;
            const isHighlighted = r <= activeRows && c <= activeCols;

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={`Insert ${c} by ${r} table`}
                onMouseEnter={() => {
                  setHovered({ cols: c, rows: r });
                  setColsInput(c);
                  setRowsInput(r);
                }}
                onClick={() => onInsert(r, c)}
                className={cn(
                  "h-5 w-5 rounded-[4px] border transition-colors",
                  isHighlighted
                    ? "border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/20"
                    : "border-[var(--border-hairline)] bg-[var(--bg-elevated)]/40 hover:border-[var(--border-strong)]"
                )}
              />
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="tabular-mono text-[11px] text-[var(--ink-muted)]">
          {activeCols} × {activeRows}
        </span>
        <Button type="submit" size="sm" className="h-7 px-2.5 text-[12px]">
          Insert table
        </Button>
      </div>
    </form>
  );
}
