"use client";

import React, { useState } from "react";
import { Task, TaskStatus } from "@/types/task";
import { TaskCard } from "./TaskCard";
import { Button } from "@/components/ui/button";
import { Plus, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

interface KanbanColumnProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  colorDot: string;
  badgeBg: string;
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onMoveTask: (taskId: string, newStatus: TaskStatus) => void;
  onDropTask: (taskId: string, targetStatus: TaskStatus) => void;
}

export function KanbanColumn({
  id,
  title,
  tasks,
  colorDot,
  badgeBg,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onMoveTask,
  onDropTask,
}: KanbanColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    // Only reset if actually leaving the column element
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const taskId = e.dataTransfer.getData("text/plain");
    if (taskId) {
      onDropTask(taskId, id);
    }
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col rounded-3xl p-4 min-h-[580px]",
        "transition-all duration-300 ease-out",
        "bg-slate-100/60 dark:bg-slate-900/50",
        "border border-slate-200/70 dark:border-slate-800/80",
        "shadow-neu-flat-sm dark:shadow-neu-dark-sm",
        isDragOver &&
          "ring-2 ring-indigo-500/40 bg-indigo-50/30 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-700/60 scale-[0.995]"
      )}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/60 dark:border-slate-800/80 px-1">
        <div className="flex items-center gap-2.5">
          <span className={cn("h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-800 shadow-sm", colorDot)} />
          <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm tracking-tight">{title}</h3>
          <span
            className={cn(
              "flex h-5 min-w-[20px] items-center justify-center rounded-full px-2 text-[11px] font-semibold",
              "text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 shadow-sm",
              badgeBg
            )}
          >
            {tasks.length}
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => onAddTask(id)}
          title={`Tambah task ke ${title}`}
          className="h-7 w-7 rounded-xl text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* Task List / Drop Zone */}
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-1 py-1 transition-all duration-200">
        {/* Animated Drop Indicator placeholder when dragging over column */}
        {isDragOver && (
          <div className="flex items-center justify-center h-20 rounded-2xl border-2 border-dashed border-indigo-400/70 dark:border-indigo-500/60 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-xs font-semibold animate-pulse transition-all">
            <Plus className="h-4 w-4 mr-1.5" />
            <span>Lepas kartu di sini</span>
          </div>
        )}

        {tasks.length === 0 && !isDragOver ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200/80 dark:border-slate-800 p-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white dark:bg-slate-800 text-slate-300 dark:text-slate-600 shadow-sm mb-2.5">
              <Inbox className="h-5 w-5 stroke-[1.5]" />
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Belum ada tugas</p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 max-w-[170px]">
              Tarik kartu ke kolom ini atau tekan tombol + di atas
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onMove={onMoveTask}
              onDragStart={handleDragStart}
            />
          ))
        )}
      </div>

      {/* Column Footer Quick Add */}
      <div className="pt-3 mt-2 border-t border-slate-200/50 dark:border-slate-800/80">
        <Button
          variant="default"
          onClick={() => onAddTask(id)}
          className="w-full text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1.5 h-9 rounded-xl hover:text-indigo-600 dark:hover:text-indigo-400 shadow-none border border-slate-200/70 dark:border-slate-800 bg-white/70 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>Tambah Task</span>
        </Button>
      </div>
    </div>
  );
}
