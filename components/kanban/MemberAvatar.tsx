"use client";

import React from "react";
import { Member } from "@/lib/schemas/board";
import { cn } from "@/lib/utils";

interface MemberAvatarProps {
  member: Member | null | undefined;
  size?: "sm" | "md";
  className?: string;
}

export function MemberAvatar({ member, size = "sm", className }: MemberAvatarProps) {
  const dimensions = size === "sm" ? "h-[22px] w-[22px] text-[10px]" : "h-6 w-6 text-[11px]";

  if (!member) {
    return (
      <span
        aria-label="Unassigned"
        title="Unassigned"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-[var(--border-strong)] bg-transparent font-mono font-medium text-[var(--ink-muted)]",
          dimensions,
          className
        )}
      >
        —
      </span>
    );
  }

  return (
    <span
      aria-label={member.name}
      title={`${member.name} (@${member.handle})`}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono font-medium tracking-tight text-[var(--ink-primary)]",
        dimensions,
        className
      )}
    >
      {member.initials}
    </span>
  );
}
