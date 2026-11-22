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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TaskStatus, TaskPriority, CreateTaskInput } from "@/types/task";
import { PlusCircle, Loader2, CheckCircle2, Clock, ListTodo } from "lucide-react";
import { cn } from "@/lib/utils";

interface CreateTaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  defaultStatus?: TaskStatus;
  onSubmit: (input: CreateTaskInput) => Promise<boolean>;
}

export function CreateTaskDialog({
  isOpen,
  onClose,
  defaultStatus = "todo",
  onSubmit,
}: CreateTaskDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync default status when opened
  React.useEffect(() => {
    if (isOpen) {
      setStatus(defaultStatus);
      setTitle("");
      setDescription("");
      setPriority("medium");
      setError(null);
    }
  }, [isOpen, defaultStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Judul task tidak boleh kosong");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const success = await onSubmit({
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
    });

    setIsSubmitting(false);

    if (success) {
      onClose();
    } else {
      setError("Gagal menambahkan task. Silakan coba lagi.");
    }
  };

  const statusOptions: { id: TaskStatus; label: string; icon: React.ReactNode; color: string }[] = [
    {
      id: "todo",
      label: "To Do",
      icon: <ListTodo className="h-3.5 w-3.5 text-blue-500" />,
      color: "border-blue-400/50 text-blue-700 dark:text-blue-300 bg-blue-50/90 dark:bg-blue-950/60 shadow-sm",
    },
    {
      id: "in_progress",
      label: "In Progress",
      icon: <Clock className="h-3.5 w-3.5 text-amber-500" />,
      color: "border-amber-400/50 text-amber-700 dark:text-amber-300 bg-amber-50/90 dark:bg-amber-950/60 shadow-sm",
    },
    {
      id: "done",
      label: "Done",
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
      color: "border-emerald-400/50 text-emerald-700 dark:text-emerald-300 bg-emerald-50/90 dark:bg-emerald-950/60 shadow-sm",
    },
  ];

  const priorityOptions: { id: TaskPriority; label: string; dotColor: string; activeClass: string }[] = [
    {
      id: "low",
      label: "Rendah",
      dotColor: "bg-emerald-500",
      activeClass: "bg-emerald-50/90 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 shadow-sm",
    },
    {
      id: "medium",
      label: "Sedang",
      dotColor: "bg-amber-500",
      activeClass: "bg-amber-50/90 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 shadow-sm",
    },
    {
      id: "high",
      label: "Tinggi",
      dotColor: "bg-rose-500",
      activeClass: "bg-rose-50/90 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700 shadow-sm",
    },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900 shadow-sm">
              <PlusCircle className="h-5 w-5" />
            </div>
            <DialogTitle>Tambah Task Baru</DialogTitle>
          </div>
          <DialogDescription>
            Buat tugas baru untuk tim Anda dengan detail judul, deskripsi, dan prioritas.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {error && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/50 p-3 text-xs font-medium text-rose-600 dark:text-rose-300 border border-rose-200/50 dark:border-rose-800">
              {error}
            </div>
          )}

          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 tracking-wide uppercase">
              Judul Task <span className="text-rose-500">*</span>
            </label>
            <Input
              placeholder="Contoh: Implementasi Otentikasi Hono"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isSubmitting}
              autoFocus
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 tracking-wide uppercase">
              Deskripsi
            </label>
            <Textarea
              placeholder="Berikan ringkasan atau langkah pengerjaan tugas..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              rows={3}
            />
          </div>

          {/* Smooth Status Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 tracking-wide uppercase flex items-center justify-between">
              <span>Kolom Status</span>
              <span className="text-[11px] font-medium text-slate-400 capitalize">
                Dipilih: {status.replace("_", " ")}
              </span>
            </label>
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-1.5 border border-slate-200/60 dark:border-slate-700/60">
              {statusOptions.map((opt) => {
                const isSelected = status === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatus(opt.id)}
                    disabled={isSubmitting}
                    className={cn(
                      "flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-medium transition-all duration-300 ease-out select-none",
                      isSelected
                        ? cn("border font-bold scale-[1.02]", opt.color)
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-700 active:scale-95"
                    )}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Smooth Priority Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 tracking-wide uppercase flex items-center justify-between">
              <span>Tingkat Prioritas</span>
              <span className="text-[11px] font-medium text-slate-400 capitalize">
                Prioritas: {priority}
              </span>
            </label>
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-1.5 border border-slate-200/60 dark:border-slate-700/60">
              {priorityOptions.map((opt) => {
                const isSelected = priority === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPriority(opt.id)}
                    disabled={isSubmitting}
                    className={cn(
                      "flex items-center justify-center gap-2 h-10 rounded-xl text-xs font-medium transition-all duration-300 ease-out select-none",
                      isSelected
                        ? cn("border font-bold scale-[1.02]", opt.activeClass)
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-700 active:scale-95"
                    )}
                  >
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full transition-transform duration-300",
                        opt.dotColor,
                        isSelected ? "scale-125 ring-2 ring-white dark:ring-slate-900" : "opacity-50"
                      )}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || !title.trim()}
              className="min-w-[120px]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>Simpan Task</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
