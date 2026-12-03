import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[12px] font-medium transition-colors",
  {
    variants: {
      variant: {
        neutral:
          "border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]",
        muted:
          "border-[var(--border-hairline)] bg-transparent text-[var(--ink-muted)]",
        cobalt:
          "border-[var(--accent-cobalt)]/40 bg-[var(--accent-cobalt)]/10 text-[var(--accent-cobalt)]",
        amber:
          "border-[var(--status-amber)]/40 bg-[var(--status-amber)]/10 text-[var(--status-amber)]",
        crimson:
          "border-[var(--status-crimson)]/40 bg-[var(--status-crimson)]/10 text-[var(--status-crimson)]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
