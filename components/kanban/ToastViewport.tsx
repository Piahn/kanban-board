"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { ToastItem, useKanbanStore } from "@/store/useKanbanStore";
import { cn } from "@/lib/utils";

function renderToneIcon(tone: ToastItem["tone"]) {
  if (tone === "error") {
    return <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-crimson)]" />;
  }
  if (tone === "success") {
    return <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-sage)]" />;
  }
  return <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-cobalt)]" />;
}

/**
 * Subscribes only to toast state so toast notifications never re-render the Kanban canvas.
 */
export const ToastViewport = React.memo(function ToastViewport() {
  const toasts = useKanbanStore((s) => s.toasts);
  const dismissToast = useKanbanStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(340px,calc(100vw-2rem))] flex-col gap-2"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            role={toast.tone === "error" ? "alert" : "status"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.14 }}
            className={cn(
              "pointer-events-auto flex items-start gap-2 rounded-[10px] border bg-[var(--bg-surface)] px-3 py-2 text-[12.5px] leading-[1.45] text-[var(--ink-primary)] shadow-overlay",
              toast.tone === "error"
                ? "border-[var(--status-crimson)]/55"
                : toast.tone === "success"
                  ? "border-[var(--status-sage)]/55"
                  : "border-[var(--border-hairline)]"
            )}
          >
            {renderToneIcon(toast.tone)}
            <span className="min-w-0 flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="mt-0.5 shrink-0 text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
});
