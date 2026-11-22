import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        default:
          "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-neu-flat-sm dark:shadow-neu-dark-sm hover:bg-slate-50 dark:hover:bg-slate-750 active:scale-[0.98] border border-slate-200/60 dark:border-slate-700/60",
        primary:
          "bg-indigo-600 hover:bg-indigo-700 text-white shadow-neu-primary active:scale-[0.98] border border-indigo-400/30",
        secondary:
          "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-[0.98] border border-slate-200/50 dark:border-slate-700/50",
        danger:
          "bg-rose-500 hover:bg-rose-600 text-white shadow-neu-danger active:scale-[0.98] border border-rose-400/30",
        ghost:
          "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100",
        inset:
          "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-neu-pressed-sm border border-slate-200/40 dark:border-slate-700/40",
      },
      size: {
        default: "h-10 px-4 py-2 text-xs",
        sm: "h-8 rounded-xl px-2.5 text-xs",
        lg: "h-11 rounded-2xl px-6 text-sm",
        icon: "h-9 w-9 rounded-xl p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
