"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Download,
  FilePlus2,
  FolderOpen,
  Menu,
  Moon,
  RotateCcw,
  Sun,
  Terminal,
  UserPlus,
  X,
} from "lucide-react";
import { Lane, Member } from "@/lib/schemas/board";
import { BoardGroupBy, BoardQuickFilter, STORAGE_WARN_BYTES } from "@/store/useKanbanStore";
import { useTheme } from "@/components/providers/AppProviders";
import { cn, formatBytes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface FloatingTopControlsProps {
  boardName: string;
  lanes: Lane[];
  members: Member[];
  storageBytes: number;
  searchQuery: string;
  assigneeFilter: string;
  statusFilter: string;
  quickFilter: BoardQuickFilter;
  groupBy: BoardGroupBy;
  hideEmptyLanes: boolean;
  isInspectorDocked: boolean;
  onRenameBoard: (name: string) => void;
  onOpenFile: () => void;
  onSaveFile: () => void;
  onOpenCommandPalette: () => void;
  onRequestLoadSample: () => void;
  onRequestResetEmpty: () => void;
  onAddMember: (name: string, handle?: string) => Member | null;
  onClearGroupBy: () => void;
  onClearFilters: () => void;
}

export function FloatingTopControls({
  boardName,
  lanes,
  members,
  storageBytes,
  searchQuery,
  assigneeFilter,
  statusFilter,
  quickFilter,
  groupBy,
  hideEmptyLanes,
  isInspectorDocked,
  onRenameBoard,
  onOpenFile,
  onSaveFile,
  onOpenCommandPalette,
  onRequestLoadSample,
  onRequestResetEmpty,
  onAddMember,
  onClearGroupBy,
  onClearFilters,
}: FloatingTopControlsProps) {
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(boardName);
  const [addingMember, setAddingMember] = useState(false);
  const [memberName, setMemberName] = useState("");
  const [memberHandle, setMemberHandle] = useState("");

  useEffect(() => {
    if (!editingName) {
      setNameDraft(boardName);
    }
  }, [boardName, editingName]);

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    assigneeFilter !== "all" ||
    statusFilter !== "all" ||
    quickFilter !== "all" ||
    hideEmptyLanes;
  const storageWarning = storageBytes >= STORAGE_WARN_BYTES;

  const activeFilterSummary = () => {
    const parts: string[] = [];
    if (searchQuery.trim()) parts.push(`"${searchQuery.trim()}"`);
    if (quickFilter !== "all") parts.push(quickFilter.replace("_", " "));
    if (assigneeFilter === "unassigned") {
      parts.push("Unassigned");
    } else if (assigneeFilter !== "all") {
      const m = members.find((item) => item.id === assigneeFilter);
      if (m) parts.push(m.name);
    }
    if (statusFilter !== "all") {
      const lane = lanes.find((l) => l.id === statusFilter);
      parts.push(lane?.label ?? statusFilter);
    }
    if (hideEmptyLanes) parts.push("empty hidden");
    return parts.join(", ");
  };

  const commitBoardName = () => {
    setEditingName(false);
    const trimmed = nameDraft.trim();
    if (trimmed && trimmed !== boardName) {
      onRenameBoard(trimmed);
    } else {
      setNameDraft(boardName);
    }
  };

  const handleCreateMember = (e: React.FormEvent) => {
    e.preventDefault();
    const created = onAddMember(memberName, memberHandle || undefined);
    if (created) {
      setMemberName("");
      setMemberHandle("");
      setAddingMember(false);
    }
  };

  return (
    <div
      className={cn(
        "pointer-events-none fixed left-3 right-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2 transition-[right] duration-200 sm:left-4 sm:right-4 sm:top-3.5",
        isInspectorDocked && "lg:right-[516px]"
      )}
    >
      {/* Top-Left Floating Excalidraw-Style Trigger + Inline Board Title */}
      <div className="pointer-events-auto flex items-center gap-2">
        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Open board menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-overlay transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
            >
              <Menu className="h-4 w-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={8} className="z-30 w-[min(264px,calc(100vw-1.5rem))] p-1.5">
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenFile();
                }}
                className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2">
                  <FolderOpen className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Open file</span>
                </span>
                <span className="tabular-mono hidden text-[12px] text-[var(--ink-muted)] sm:inline">
                  Ctrl+O
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSaveFile();
                }}
                className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2">
                  <Download className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Save board</span>
                </span>
                <span className="tabular-mono hidden text-[12px] text-[var(--ink-muted)] sm:inline">
                  Ctrl+S
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenCommandPalette();
                }}
                className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2">
                  <Terminal className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Command palette</span>
                </span>
                <span className="tabular-mono hidden text-[12px] text-[var(--ink-muted)] sm:inline">
                  Ctrl+/
                </span>
              </button>

              <hr className="my-1 border-[var(--border-hairline)]" />

              <button
                type="button"
                onClick={toggleTheme}
                className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2">
                  {theme === "dark" ? (
                    <Sun className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  )}
                  <span>{theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAddingMember((v) => !v)}
                className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2">
                  <UserPlus className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  <span>Add local member</span>
                </span>
                <span className="tabular-mono text-[12px] text-[var(--ink-muted)]">
                  {members.length}
                </span>
              </button>

              {addingMember && (
                <form
                  onSubmit={handleCreateMember}
                  className="mx-1 mb-1 space-y-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 p-2"
                >
                  <Input
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Full name (e.g. Arya D.)"
                    aria-label="Member name"
                    required
                  />
                  <Input
                    value={memberHandle}
                    onChange={(e) => setMemberHandle(e.target.value)}
                    placeholder="Handle (optional, e.g. Arya)"
                    aria-label="Member handle"
                  />
                  <div className="flex justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setAddingMember(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm">
                      Add member
                    </Button>
                  </div>
                </form>
              )}

              <hr className="my-1 border-[var(--border-hairline)]" />

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onRequestLoadSample();
                }}
                className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <FilePlus2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <span>Load sample tasks</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onRequestResetEmpty();
                }}
                className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--status-crimson)] hover:bg-[var(--bg-elevated)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset board</span>
              </button>
            </div>

            <div className="mt-1.5 flex items-center justify-between border-t border-[var(--border-hairline)] px-2.5 pt-2 text-[11px] text-[var(--ink-muted)]">
              <span>Local storage</span>
              <span className="tabular-mono">{formatBytes(storageBytes)} / 5 MB</span>
            </div>
          </PopoverContent>
        </Popover>

        {/* Inline Board Title Chip */}
        <div className="flex h-9 items-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 shadow-overlay">
          {editingName ? (
            <input
              autoFocus
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={commitBoardName}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitBoardName();
                if (e.key === "Escape") {
                  setNameDraft(boardName);
                  setEditingName(false);
                }
              }}
              aria-label="Board name"
              className="w-32 bg-transparent text-[13px] font-semibold text-[var(--ink-primary)] focus:outline-none focus-visible:outline-none sm:w-40"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setNameDraft(boardName);
                setEditingName(true);
              }}
              title="Click to rename board"
              className="max-w-[160px] truncate text-[13px] font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-cobalt)] sm:max-w-[220px]"
            >
              {boardName}
            </button>
          )}
        </div>
      </div>

      {/* Top-Right Active View/Filter Chips & Storage Warning (wraps cleanly on mobile) */}
      {(hasActiveFilter || groupBy === "assignee" || storageWarning) && (
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          {storageWarning && (
            <button
              type="button"
              onClick={onSaveFile}
              className="inline-flex h-8 items-center gap-1.5 rounded-[12px] border border-[var(--status-amber)]/50 bg-[var(--bg-surface)] px-2.5 text-[12px] font-medium text-[var(--status-amber)] shadow-overlay hover:bg-[var(--bg-elevated)]"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Near limit ({formatBytes(storageBytes)}). Save</span>
            </button>
          )}

          {groupBy === "assignee" && (
            <div className="inline-flex h-8 items-center gap-1.5 rounded-[12px] border border-[var(--accent-cobalt)]/40 bg-[var(--bg-surface)] pl-2.5 pr-1.5 text-[12px] text-[var(--accent-cobalt)] shadow-overlay">
              <span className="whitespace-nowrap">By assignee</span>
              <button
                type="button"
                onClick={onClearGroupBy}
                aria-label="Ungroup board"
                className="inline-flex h-5 w-5 items-center justify-center rounded-[6px] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {hasActiveFilter && (
            <div className="inline-flex h-8 items-center gap-1.5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-2.5 pr-1.5 text-[12px] text-[var(--ink-primary)] shadow-overlay">
              <span className="max-w-[160px] truncate sm:max-w-[240px]">
                {activeFilterSummary()}
              </span>
              <button
                type="button"
                onClick={onClearFilters}
                aria-label="Clear active filters"
                className="inline-flex h-5 w-5 items-center justify-center rounded-[6px] text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
