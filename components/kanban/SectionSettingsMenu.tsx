"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowLeftToLine,
  ArrowRightFromLine,
  Check,
  ChevronRight,
  Columns3,
  Eye,
  EyeOff,
  GitBranch,
  MoreHorizontal,
  Palette,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Lane,
  LANE_COLOR_DOT_CLASS,
  LANE_COLOR_LABELS,
  LANE_COLORS,
  LaneColor,
} from "@/lib/schemas/board";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface SectionSettingsMenuProps {
  lane: Lane;
  canDelete: boolean;
  hideEmptyLanes: boolean;
  onStartRename: () => void;
  onAddSectionAt: (position: "left" | "right") => void;
  onUpdateLane: (patch: Partial<Pick<Lane, "label" | "color" | "isDone" | "collapsed">>) => void;
  onToggleCollapse: () => void;
  onExpandAllColumns: () => void;
  onCollapseAllColumns: () => void;
  onExpandAllSubtasks: () => void;
  onCollapseAllSubtasks: () => void;
  onToggleHideEmptyLanes: () => void;
  onDelete: () => void;
}

type SubmenuView = "root" | "add" | "subtasks" | "columns" | "style";

export function SectionSettingsMenu({
  lane,
  canDelete,
  hideEmptyLanes,
  onStartRename,
  onAddSectionAt,
  onUpdateLane,
  onToggleCollapse,
  onExpandAllColumns,
  onCollapseAllColumns,
  onExpandAllSubtasks,
  onCollapseAllSubtasks,
  onToggleHideEmptyLanes,
  onDelete,
}: SectionSettingsMenuProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<SubmenuView>("root");

  const closeMenu = () => {
    setOpen(false);
    setView("root");
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setView("root");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          aria-label={`Section settings for ${lane.label}`}
          title="Section settings"
          className={cn(
            "inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]",
            open && "bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
          )}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} className="w-[252px] p-1.5">
        {view === "root" && (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                closeMenu();
                onStartRename();
              }}
              className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Pencil className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span>Rename section</span>
            </button>

            <button
              type="button"
              onClick={() => setView("add")}
              className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <span className="flex items-center gap-2.5">
                <Plus className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <span>Add section</span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            </button>

            <button
              type="button"
              onClick={() => setView("style")}
              className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <span className="flex items-center gap-2.5">
                <Palette className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <span>Section style</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className={cn("h-2 w-2 rounded-full", LANE_COLOR_DOT_CLASS[lane.color])}
                />
                <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              </span>
            </button>

            <hr className="my-1 border-[var(--border-hairline)]" />

            <button
              type="button"
              onClick={() => setView("subtasks")}
              className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <span className="flex items-center gap-2.5">
                <GitBranch className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <span>Expand or collapse subtasks</span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            </button>

            <button
              type="button"
              onClick={() => setView("columns")}
              className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <span className="flex items-center gap-2.5">
                <Columns3 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <span>Expand or collapse columns</span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleHideEmptyLanes();
                closeMenu();
              }}
              className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <span className="flex items-center gap-2.5">
                {hideEmptyLanes ? (
                  <Eye className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                )}
                <span>{hideEmptyLanes ? "Show empty columns" : "Hide all empty columns"}</span>
              </span>
              {hideEmptyLanes && <Check className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />}
            </button>

            {canDelete && (
              <>
                <hr className="my-1 border-[var(--border-hairline)]" />
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    onDelete();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[var(--status-crimson)] hover:bg-[var(--bg-elevated)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete section</span>
                </button>
              </>
            )}
          </div>
        )}

        {view === "add" && (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => setView("root")}
              className="mb-1 flex w-full items-center gap-1.5 rounded-[6px] px-2 py-1 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Add section</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddSectionAt("left");
                closeMenu();
              }}
              className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <ArrowLeftToLine className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span>Add section to the left</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddSectionAt("right");
                closeMenu();
              }}
              className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <ArrowRightFromLine className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <span>Add section to the right</span>
            </button>
          </div>
        )}

        {view === "subtasks" && (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => setView("root")}
              className="mb-1 flex w-full items-center gap-1.5 rounded-[6px] px-2 py-1 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Subtasks on cards</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onExpandAllSubtasks();
                closeMenu();
              }}
              className="flex w-full items-center rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              Expand all subtasks
            </button>
            <button
              type="button"
              onClick={() => {
                onCollapseAllSubtasks();
                closeMenu();
              }}
              className="flex w-full items-center rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              Collapse all subtasks
            </button>
          </div>
        )}

        {view === "columns" && (
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => setView("root")}
              className="mb-1 flex w-full items-center gap-1.5 rounded-[6px] px-2 py-1 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Columns</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleCollapse();
                closeMenu();
              }}
              className="flex w-full items-center rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              {lane.collapsed ? "Expand this column" : "Collapse this column"}
            </button>
            <button
              type="button"
              onClick={() => {
                onExpandAllColumns();
                closeMenu();
              }}
              className="flex w-full items-center rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              Expand all columns
            </button>
            <button
              type="button"
              onClick={() => {
                onCollapseAllColumns();
                closeMenu();
              }}
              className="flex w-full items-center rounded-[6px] px-2.5 py-1.5 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              Collapse all columns
            </button>
          </div>
        )}

        {view === "style" && (
          <div className="space-y-2.5 p-1">
            <button
              type="button"
              onClick={() => setView("root")}
              className="flex w-full items-center gap-1.5 rounded-[6px] px-1.5 py-1 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Section style</span>
            </button>

            <div className="space-y-1.5 px-1">
              <span className="text-[12px] text-[var(--ink-muted)]">Indicator color</span>
              <div className="flex items-center gap-1.5">
                {LANE_COLORS.map((c: LaneColor) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onUpdateLane({ color: c })}
                    aria-label={`Set color ${LANE_COLOR_LABELS[c]}`}
                    title={LANE_COLOR_LABELS[c]}
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-[6px] border transition-colors",
                      lane.color === c
                        ? "border-[var(--accent-cobalt)] bg-[var(--bg-elevated)]"
                        : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <span className={cn("h-2.5 w-2.5 rounded-full", LANE_COLOR_DOT_CLASS[c])} />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onUpdateLane({ isDone: !lane.isDone })}
              className="flex w-full items-center justify-between rounded-[6px] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <span>Marks tasks as completed</span>
              <span
                className={cn(
                  "flex h-4 w-4 items-center justify-center rounded-[4px] border",
                  lane.isDone
                    ? "border-[var(--status-sage)] bg-[var(--status-sage)] text-white"
                    : "border-[var(--border-strong)]"
                )}
              >
                {lane.isDone && <Check className="h-3 w-3 stroke-[2.5]" />}
              </span>
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
