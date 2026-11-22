import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-200 select-none shadow-neu-flat-sm",
  {
    variants: {
      variant: {
        default: "bg-neu-base text-slate-700",
        primary: "bg-indigo-50 text-indigo-700 border border-indigo-200/50",
        secondary: "bg-neu-base text-slate-600",
        outline: "text-slate-700 shadow-neu-pressed-sm",
        low: "bg-emerald-50/80 text-emerald-700 border border-emerald-200/40",
        medium: "bg-amber-50/80 text-amber-700 border border-amber-200/40",
        high: "bg-rose-50/80 text-rose-700 border border-rose-200/40",
        todo: "bg-blue-50/80 text-blue-700 border border-blue-200/40",
        in_progress: "bg-purple-50/80 text-purple-700 border border-purple-200/40",
        done: "bg-emerald-50/80 text-emerald-700 border border-emerald-200/40",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
