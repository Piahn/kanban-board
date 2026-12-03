"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  Filter,
  Layers,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react";
import { Lane, Member } from "@/lib/schemas/board";
import {
  BoardGroupBy,
  BoardQuickFilter,
  BoardSortBy,
} from "@/store/useKanbanStore";
import { useTheme } from "@/components/providers/AppProviders";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const QUICK_FILTER_OPTIONS: Array<{ id: BoardQuickFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "overdue", label: "Overdue" },
  { id: "has_subtasks", label: "Has subtasks" },
  { id: "blocked", label: "Blocked" },
];

interface BottomActionDockProps {
  lanes: Lane[];
  members: Member[];
  searchQuery: string;
  isSearchOpen: boolean;
  assigneeFilter: string;
  statusFilter: string;
  quickFilter: BoardQuickFilter;
  groupBy: BoardGroupBy;
  sortBy: BoardSortBy;
  hideEmptyLanes: boolean;
  isInspectorDocked?: boolean;
  onQuickCreateDirect: () => void;
  onSearchChange: (q: string) => void;
  onSearchOpenChange: (open: boolean) => void;
  onAssigneeFilterChange: (assigneeId: string) => void;
  onStatusFilterChange: (status: string) => void;
  onQuickFilterChange: (qf: BoardQuickFilter) => void;
  onGroupByChange: (g: BoardGroupBy) => void;
  onSortByChange: (s: BoardSortBy) => void;
  onToggleHideEmptyLanes: () => void;
  onClearFilters: () => void;
  onOpenCommandPalette: () => void;
}

export function BottomActionDock({
  lanes,
  members,
  searchQuery,
  isSearchOpen,
  assigneeFilter,
  statusFilter,
  quickFilter,
  groupBy,
  sortBy,
  hideEmptyLanes,
  isInspectorDocked = false,
  onQuickCreateDirect,
  onSearchChange,
  onSearchOpenChange,
  onAssigneeFilterChange,
  onStatusFilterChange,
  onQuickFilterChange,
  onGroupByChange,
  onSortByChange,
  onToggleHideEmptyLanes,
  onClearFilters,
  onOpenCommandPalette,
}: BottomActionDockProps) {
  const { theme, toggleTheme } = useTheme();
  const [dockExpanded, setDockExpanded] = useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const sortedLanes = useMemo(
    () => [...lanes].sort((a, b) => a.order - b.order),
    [lanes]
  );

  useEffect(() => {
    if (isSearchOpen) {
      setDockExpanded(true);
      window.requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [isSearchOpen]);

  const activeFilterCount =
    (assigneeFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (quickFilter !== "all" ? 1 : 0) +
    (hideEmptyLanes ? 1 : 0);

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-3 z-20 flex justify-center px-3 transition-[padding] duration-200 sm:bottom-4 sm:justify-start sm:px-4",
        isInspectorDocked && "md:pr-[454px] lg:pr-[528px]"
      )}
    >
      <motion.div
        layout
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        role="toolbar"
        aria-label="Board controls"
        className="pointer-events-auto flex max-w-full items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-overlay sm:p-1.5"
      >
        <AnimatePresence mode="wait" initial={false}>
          {!dockExpanded ? (
            /* Collapsed Minimal Pill State */
            <motion.div
              key="dock-collapsed"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-1"
            >
              <button
                type="button"
                onClick={() => setDockExpanded(true)}
                aria-label="Expand board controls"
                title="Expand controls"
                className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <SlidersHorizontal className="h-4 w-4" />
                {(activeFilterCount > 0 || groupBy === "assignee") && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[var(--accent-cobalt)]" />
                )}
              </button>

              <button
                type="button"
                onClick={onQuickCreateDirect}
                aria-label="Add task directly (N)"
                title="Add task (N)"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-cobalt)] text-white transition-colors hover:brightness-110"
              >
                <Plus className="h-4 w-4" />
              </button>
            </motion.div>
          ) : (
            /* Expanded Pill Toolbar — clean single-row on mobile & tablet, zero text wrapping */
            <motion.div
              key="dock-expanded"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-0.5 sm:gap-1"
            >
              {/* Collapse Dock Button (←) */}
              <button
                type="button"
                onClick={() => {
                  setDockExpanded(false);
                  if (isSearchOpen) onSearchOpenChange(false);
                }}
                aria-label="Collapse board controls"
                title="Collapse toolbar"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <span className="mx-0.5 h-4 w-px shrink-0 bg-[var(--border-hairline)]" aria-hidden="true" />

              {/* Direct Inline Task Creation — never wraps to 2 lines */}
              <button
                type="button"
                onClick={onQuickCreateDirect}
                title="Add task inline (N)"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--accent-cobalt)] px-2.5 text-[13px] font-medium text-white transition-colors hover:brightness-110 sm:px-3"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Add</span>
                <span className="hidden sm:inline">Add task</span>
              </button>

              {/* Inline Search Mode replaces middle buttons on small mobile so it fits cleanly */}
              {isSearchOpen ? (
                <div className="flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        onSearchChange("");
                        onSearchOpenChange(false);
                      }
                    }}
                    placeholder="Find task..."
                    aria-label="Search tasks"
                    className="w-[120px] bg-transparent text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus-visible:outline-none sm:w-44"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange("");
                      onSearchOpenChange(false);
                    }}
                    aria-label="Close search"
                    className="shrink-0 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  {/* Filter & Sort Popover */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        aria-label="Filter and sort"
                        title="Filter & sort"
                        className={cn(
                          "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[13px] font-medium transition-colors sm:px-2.5",
                          activeFilterCount > 0 || sortBy !== "manual"
                            ? "bg-[var(--accent-cobalt)]/15 text-[var(--accent-cobalt)]"
                            : "text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                        )}
                      >
                        <Filter className="h-3.5 w-3.5 shrink-0" />
                        <span className={isInspectorDocked ? "hidden xl:inline" : "hidden md:inline"}>
                          Filter
                        </span>
                        {activeFilterCount > 0 && (
                          <span className="tabular-mono inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-cobalt)] px-1 text-[10px] font-semibold text-white">
                            {activeFilterCount}
                          </span>
                        )}
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      side="top"
                      align="start"
                      sideOffset={10}
                      className="w-[min(296px,calc(100vw-1.5rem))] space-y-3.5 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                          Filter & sort
                        </span>
                        {(activeFilterCount > 0 || sortBy !== "manual") && (
                          <button
                            type="button"
                            onClick={() => {
                              onClearFilters();
                              onSortByChange("manual");
                            }}
                            className="text-[12px] text-[var(--accent-cobalt)] hover:underline"
                          >
                            Reset all
                          </button>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[12px] text-[var(--ink-muted)]">Quick filters</span>
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_FILTER_OPTIONS.map((opt) => {
                            const active = quickFilter === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onQuickFilterChange(opt.id)}
                                className={cn(
                                  "rounded-[6px] border px-2 py-1 text-[12px] font-medium transition-colors",
                                  active
                                    ? "border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)]/15 text-[var(--accent-cobalt)]"
                                    : "border-[var(--border-hairline)] bg-[var(--bg-elevated)]/40 text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[12px] text-[var(--ink-muted)]">Assignee</label>
                          <Select value={assigneeFilter} onValueChange={onAssigneeFilterChange}>
                            <SelectTrigger aria-label="Filter by assignee">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All</SelectItem>
                              <SelectItem value="unassigned">Unassigned</SelectItem>
                              {members.map((m) => (
                                <SelectItem key={m.id} value={m.id}>
                                  {m.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[12px] text-[var(--ink-muted)]">Section</label>
                          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
                            <SelectTrigger aria-label="Filter by section">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All</SelectItem>
                              {sortedLanes.map((lane) => (
                                <SelectItem key={lane.id} value={lane.id}>
                                  {lane.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
                          <ArrowUpDown className="h-3 w-3" />
                          <span>Sort cards</span>
                        </label>
                        <Select
                          value={sortBy}
                          onValueChange={(v) => onSortByChange(v as BoardSortBy)}
                        >
                          <SelectTrigger aria-label="Sort tasks">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="manual">Manual order</SelectItem>
                            <SelectItem value="due_date">Due date (soonest)</SelectItem>
                            <SelectItem value="story_points">Story points (highest)</SelectItem>
                            <SelectItem value="newest">Newest created</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <button
                        type="button"
                        onClick={onToggleHideEmptyLanes}
                        className="flex w-full items-center justify-between rounded-[6px] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[12px] text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]"
                      >
                        <span>Hide empty columns</span>
                        <span
                          className={cn(
                            "flex h-4 w-4 items-center justify-center rounded-[4px] border",
                            hideEmptyLanes
                              ? "border-[var(--accent-cobalt)] bg-[var(--accent-cobalt)] text-white"
                              : "border-[var(--border-strong)]"
                          )}
                        >
                          {hideEmptyLanes && <Check className="h-3 w-3 stroke-[2.5]" />}
                        </span>
                      </button>
                    </PopoverContent>
                  </Popover>

                  {/* Group by Assignee Toggle */}
                  <button
                    type="button"
                    onClick={() => onGroupByChange(groupBy === "assignee" ? "none" : "assignee")}
                    aria-pressed={groupBy === "assignee"}
                    aria-label="Group board by assignee"
                    title="Group board by assignee"
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[13px] font-medium transition-colors sm:px-2.5",
                      groupBy === "assignee"
                        ? "bg-[var(--accent-cobalt)]/15 text-[var(--accent-cobalt)]"
                        : "text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                    )}
                  >
                    <Layers className="h-3.5 w-3.5 shrink-0" />
                    <span className={isInspectorDocked ? "hidden xl:inline" : "hidden md:inline"}>
                      {groupBy === "assignee" ? "Assignee" : "Group"}
                    </span>
                  </button>

                  {/* Search trigger */}
                  <button
                    type="button"
                    onClick={() => onSearchOpenChange(true)}
                    aria-label="Search board (Ctrl+F)"
                    title="Search board (Ctrl+F)"
                    className={cn(
                      "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[13px] font-medium transition-colors sm:px-2.5",
                      searchQuery.trim()
                        ? "bg-[var(--accent-cobalt)]/15 text-[var(--accent-cobalt)]"
                        : "text-[var(--ink-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
                    )}
                  >
                    <Search className="h-3.5 w-3.5 shrink-0" />
                    <span className={isInspectorDocked ? "hidden xl:inline" : "hidden md:inline"}>
                      Search
                    </span>
                  </button>

                  {/* Command Palette Trigger — desktop/tablet shortcut badge */}
                  <button
                    type="button"
                    onClick={onOpenCommandPalette}
                    title="Open command palette (Ctrl+/)"
                    className={cn(
                      "h-8 shrink-0 items-center whitespace-nowrap rounded-full px-2.5 tabular-mono text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]",
                      isInspectorDocked ? "hidden xl:inline-flex" : "hidden sm:inline-flex"
                    )}
                  >
                    Ctrl+/
                  </button>
                </>
              )}

              <span className="mx-0.5 h-4 w-px shrink-0 bg-[var(--border-hairline)]" aria-hidden="true" />

              {/* Theme Toggle — always visible even on narrow mobile */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                title={theme === "dark" ? "Light mode" : "Dark mode"}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
