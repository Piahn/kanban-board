import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function EditorSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading description editor"
      className="overflow-hidden rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/25"
    >
      {/* Toolbar skeleton */}
      <div className="flex items-center gap-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2">
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-6 w-6" />
      </div>

      {/* Prose body skeleton */}
      <div className="min-h-[168px] space-y-2.5 px-4 py-3.5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3.5 w-[92%]" />
        <Skeleton className="h-3.5 w-[78%]" />
        <Skeleton className="h-3.5 w-[64%]" />
      </div>
    </div>
  );
}
