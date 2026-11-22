"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Task } from "@/types/task";
import { AlertTriangle, Loader2 } from "lucide-react";

interface DeleteTaskDialogProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<boolean>;
}

export function DeleteTaskDialog({
  task,
  isOpen,
  onClose,
  onConfirm,
}: DeleteTaskDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!task) return;
    setIsDeleting(true);
    const success = await onConfirm(task.id);
    setIsDeleting(false);
    if (success) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 shadow-neu-flat-sm border border-rose-100">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base text-slate-800">Hapus Task?</DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                Tindakan ini permanen dan tidak dapat dipulihkan.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="my-2 rounded-2xl bg-slate-100/70 p-3.5 shadow-neu-pressed-sm border border-slate-200/50">
          <p className="text-[11px] text-slate-400 mb-0.5">Judul yang akan dihapus:</p>
          <p className="text-xs font-bold text-slate-800 line-clamp-2">
            &ldquo;{task?.title}&rdquo;
          </p>
        </div>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isDeleting}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleDelete}
            disabled={isDeleting}
            className="min-w-[110px]"
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                <span>Menghapus...</span>
              </>
            ) : (
              <span>Ya, Hapus</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
