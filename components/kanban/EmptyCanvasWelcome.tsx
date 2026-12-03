"use client";

import React from "react";
import { Columns3, FolderOpen, Plus, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyCanvasWelcomeProps {
  boardName: string;
  isAddingSection: boolean;
  addSectionSlot: React.ReactNode;
  onStartAddSection: () => void;
  onRestoreDefaultLanes: () => void;
  onOpenFile: () => void;
  onOpenCommandPalette: () => void;
}

/**
 * Minimal architectural 3-column drafting mark — distinct from Excalidraw's
 * crossed pencil logo while staying grounded in the nocturnal drafting aesthetic.
 */
function DraftingBoardMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="h-7 w-7 shrink-0 text-[var(--ink-primary)]"
    >
      {/* Subtle architectural baseline */}
      <path
        d="M 4 27 H 28"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Staggered Kanban column bars */}
      <rect
        x="5"
        y="6"
        width="5.5"
        height="17"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <rect
        x="13.25"
        y="6"
        width="5.5"
        height="12"
        rx="1.5"
        stroke="var(--accent-cobalt)"
        strokeWidth="1.75"
      />
      <rect
        x="21.5"
        y="6"
        width="5.5"
        height="15"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

/**
 * Hand-drawn curved arrow pointing up-left toward "+ Add section" on tablet/desktop.
 * Double-pass organic shaft + open triangular hand-sketched tip.
 */
function SketchArrowUpLeft() {
  return (
    <svg
      viewBox="0 0 116 74"
      fill="none"
      aria-hidden="true"
      className="h-[64px] w-[104px] shrink-0 text-[var(--ink-muted)]/60"
    >
      <path
        d="M 108 58 C 70 63, 36 45, 16 14"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M 106 59 C 72 61, 38 43, 17 16"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M 11 26 L 15 11 L 27 19 C 21 20, 16 22, 11 26 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Hand-drawn curved arrow pointing up toward "+ Add section" on compact mobile viewports.
 */
function SketchArrowUpMobile() {
  return (
    <svg
      viewBox="0 0 68 54"
      fill="none"
      aria-hidden="true"
      className="h-12 w-16 shrink-0 text-[var(--ink-muted)]/60"
    >
      <path
        d="M 56 46 C 32 45, 20 29, 23 10"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M 54 47 C 33 44, 22 29, 24 12"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M 15 20 L 23 8 L 31 19 C 25 18, 20 18, 15 20 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Subtle downward curved sketch arrow hinting at the bottom floating dock on desktop.
 */
function SketchArrowDownDock() {
  return (
    <svg
      viewBox="0 0 64 46"
      fill="none"
      aria-hidden="true"
      className="h-10 w-14 shrink-0 text-[var(--ink-muted)]/50"
    >
      <path
        d="M 48 6 C 30 10, 20 22, 22 38"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M 15 30 L 22 40 L 29 30 C 24 31, 19 31, 15 30 Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EmptyCanvasWelcome({
  boardName,
  isAddingSection,
  addSectionSlot,
  onStartAddSection,
  onRestoreDefaultLanes,
  onOpenFile,
  onOpenCommandPalette,
}: EmptyCanvasWelcomeProps) {
  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto overflow-x-hidden sm:overflow-hidden">
      {/* Top-Left Anchor: floating overlay on sm+ so opening "New section" never shifts center welcome */}
      <div className="flex flex-col items-start sm:absolute sm:left-0 sm:top-0 sm:z-10 sm:flex-row sm:items-start">
        <div className="shrink-0">{addSectionSlot}</div>

        {!isAddingSection && (
          <>
            {/* Tablet & Desktop: organic curved sketch arrow pointing up-left to "+ Add section" */}
            <div className="pointer-events-none hidden select-none items-end gap-1.5 pl-1 pt-2 sm:flex">
              <SketchArrowUpLeft />
              <p className="font-sketch -rotate-2 pb-1 text-[19px] leading-[1.15] text-[var(--ink-muted)]/90">
                Start here — add
                <br />
                your first section
              </p>
            </div>

            {/* Mobile: organic curved sketch arrow pointing up to "+ Add section" */}
            <div className="pointer-events-none flex select-none items-end gap-1.5 pl-4 pt-1 sm:hidden">
              <SketchArrowUpMobile />
              <p className="font-sketch -rotate-1 pb-0.5 text-[18px] leading-[1.15] text-[var(--ink-muted)]/90">
                Add your first section
              </p>
            </div>
          </>
        )}
      </div>

      {/* Center Directly-on-Canvas Editorial Welcome (dead-center, zero scroll jump) */}
      <div
        className={cn(
          "flex flex-1 flex-col items-center justify-center px-4 py-8 text-center transition-opacity duration-200 sm:py-0",
          isAddingSection && "pointer-events-none opacity-45"
        )}
      >
        <div className="flex items-center justify-center gap-3">
          <span
            aria-hidden="true"
            className="hidden h-px w-6 bg-[var(--border-strong)]/70 sm:block"
          />
          <DraftingBoardMark />
          <h2 className="text-[19px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-primary)] sm:text-[22px]">
            {boardName}
          </h2>
          <span
            aria-hidden="true"
            className="hidden h-px w-6 bg-[var(--border-strong)]/70 sm:block"
          />
        </div>

        <p className="font-sketch mt-3.5 max-w-[400px] text-[19px] leading-[1.35] text-[var(--ink-muted)] sm:text-[21px]">
          Your board is saved in this browser&apos;s storage.
          <br />
          Create a section to begin, or export JSON anytime
          <br className="hidden sm:inline" /> to keep a backup.
        </p>

        {/* Quiet Borderless Shortcut Rows (Excalidraw-inspired restraint) */}
        <nav
          aria-label="Quick start actions"
          className="mt-6 w-full max-w-[300px] space-y-0.5 text-left"
        >
          <button
            type="button"
            onClick={onStartAddSection}
            className="group flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-[13px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface)]/80 hover:text-[var(--ink-primary)]"
          >
            <span className="flex items-center gap-2.5">
              <Plus className="h-4 w-4 text-[var(--ink-muted)] transition-colors group-hover:text-[var(--accent-cobalt)]" />
              <span>Create first section</span>
            </span>
            <kbd className="tabular-mono text-[11px] text-[var(--ink-muted)]/75">N</kbd>
          </button>

          <button
            type="button"
            onClick={onRestoreDefaultLanes}
            className="group flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-[13px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface)]/80 hover:text-[var(--ink-primary)]"
          >
            <span className="flex items-center gap-2.5">
              <Columns3 className="h-4 w-4 text-[var(--ink-muted)] transition-colors group-hover:text-[var(--ink-primary)]" />
              <span>Use starter sections</span>
            </span>
            <span className="tabular-mono text-[11px] text-[var(--ink-muted)]/75">3 cols</span>
          </button>

          <button
            type="button"
            onClick={onOpenFile}
            className="group flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-[13px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface)]/80 hover:text-[var(--ink-primary)]"
          >
            <span className="flex items-center gap-2.5">
              <FolderOpen className="h-4 w-4 text-[var(--ink-muted)] transition-colors group-hover:text-[var(--ink-primary)]" />
              <span>Open board file</span>
            </span>
            <kbd className="tabular-mono text-[11px] text-[var(--ink-muted)]/75">Ctrl+O</kbd>
          </button>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="group flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-[13px] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface)]/80 hover:text-[var(--ink-primary)]"
          >
            <span className="flex items-center gap-2.5">
              <Terminal className="h-4 w-4 text-[var(--ink-muted)] transition-colors group-hover:text-[var(--ink-primary)]" />
              <span>Command palette</span>
            </span>
            <kbd className="tabular-mono text-[11px] text-[var(--ink-muted)]/75">Ctrl+/</kbd>
          </button>
        </nav>
      </div>

      {/* Subtle Bottom-Left Sketch Note Pointing Toward the Floating Dock (md+) */}
      {!isAddingSection && (
        <div className="pointer-events-none hidden select-none items-start gap-1 md:absolute md:bottom-0 md:left-4 md:flex">
          <SketchArrowDownDock />
          <p className="font-sketch rotate-1 pt-0.5 text-[18px] leading-[1.15] text-[var(--ink-muted)]/75">
            Quick create, filter &amp; theme
          </p>
        </div>
      )}
    </div>
  );
}
