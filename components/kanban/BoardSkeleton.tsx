"use client";

import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_LANES = [
  { id: "lane-1", cards: 2 },
  { id: "lane-2", cards: 2 },
  { id: "lane-3", cards: 1 },
] as const;

export function TaskCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={
        className ??
        "rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-3 shadow-card-inset"
      }
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <Skeleton className="h-3 w-14" />
        <Skeleton className="h-3 w-8" />
      </div>
      <div className="space-y-1.5">
        <Skeleton className="h-3.5 w-[88%]" />
        <Skeleton className="h-3.5 w-[62%]" />
      </div>
      <div className="mt-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="h-[22px] w-[22px] rounded-full" />
          <Skeleton className="h-3 w-12" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-6" />
        </div>
      </div>
    </div>
  );
}

export function BoardSkeleton({ label = "Loading workspace..." }: { label?: string }) {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label={label}
      className="drafting-canvas relative h-screen w-screen overflow-hidden"
    >
      <span className="sr-only">{label}</span>

      {/* Top-Left Floating Menu & Board Title Skeleton */}
      <div className="fixed left-3 top-3 z-20 flex items-center gap-2 sm:left-4 sm:top-3.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-overlay">
          <Skeleton className="h-4 w-4 rounded-[4px]" />
        </div>
        <div className="flex h-9 items-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 shadow-overlay">
          <Skeleton className="h-3.5 w-24" />
        </div>
      </div>

      {/* Open Dot-Grid Kanban Lanes Skeleton */}
      <div className="flex h-full w-full overflow-hidden px-3 pb-[74px] pt-[62px] sm:px-6 sm:pb-[76px] sm:pt-[68px]">
        <div className="flex h-full min-w-max items-stretch">
          {SKELETON_LANES.map((lane) => (
            <div
              key={lane.id}
              className="flex h-full w-[calc(100vw-3rem)] max-w-[336px] shrink-0 flex-col border-r border-[var(--border-hairline)] px-3 sm:w-[304px] sm:max-w-none sm:px-4"
            >
              {/* Lane Header */}
              <div className="mb-3 flex items-center justify-between px-0.5 pt-1">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-[6px] w-[6px] rounded-full" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-4" />
                </div>
                <Skeleton className="h-5 w-5" />
              </div>

              {/* Card Stack Skeletons */}
              <div className="flex flex-col gap-2.5">
                {Array.from({ length: lane.cards }, (_, idx) => (
                  <TaskCardSkeleton key={idx} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom-Left Floating Action Dock Skeleton */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex justify-center px-3 sm:bottom-4 sm:justify-start sm:px-4">
        <div className="flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-overlay">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-8 w-16 rounded-full sm:w-24" />
          <Skeleton className="h-8 w-8 rounded-full sm:w-16" />
          <Skeleton className="h-8 w-8 rounded-full sm:w-16" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>
    </main>
  );
}
