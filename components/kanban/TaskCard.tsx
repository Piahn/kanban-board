"use client";

import React, { useState } from "react";
import { Task, TaskStatus } from "@/types/task";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onMove: (taskId: string, newStatus: TaskStatus) => void;
  onDragStart: (e: React.DragEvent, taskId: string) => void;
}

export function TaskCard({
  task,
  onEdit,
  onDelete,
  onMove,
  onDragStart,
}: TaskCardProps) {
  const [isDragging, setIsDragging] = useState(false);

  // Status transitions
  const canMoveLeft = task.status === "in_progress" || task.status === "done";
  const canMoveRight = task.status === "todo" || task.status === "in_progress";

  const getPrevStatus = (current: TaskStatus): TaskStatus => {
    if (current === "done") return "in_progress";
    return "todo";
  };

  const getNextStatus = (current: TaskStatus): TaskStatus => {
    if (current === "todo") return "in_progress";
    return "done";
  };

  const priorityConfig = {
    low: {
      label: "Rendah",
      dot: "bg-emerald-500",
      badge: "bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/40",
    },
    medium: {
      label: "Sedang",
      dot: "bg-amber-500",
      badge: "bg-amber-50/80 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/60 dark:border-amber-800/40",
    },
    high: {
      label: "Tinggi",
      dot: "bg-rose-500",
      badge: "bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/60 dark:border-rose-800/40",
    },
  };

  // Deterministic assignee avatar initial based on task ID
  const assignees = [
    { name: "Hosea R.", initials: "HR", bg: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300" },
    { name: "Sarah K.", initials: "SK", bg: "bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300" },
    { name: "David L.", initials: "DL", bg: "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300" },
  ];
  const charCode = task.title.charCodeAt(0) || 0;
  const assignee = assignees[charCode % assignees.length];

  const formattedDate = new Date(task.createdAt).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });

  const handleDragStart = (e: React.DragEvent) => {
    setIsDragging(true);
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
    onDragStart(e, task.id);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={cn(
        "group relative rounded-2xl p-4 select-none cursor-grab active:cursor-grabbing",
        "transition-all duration-200 ease-out",
        "bg-white dark:bg-slate-900/90",
        "border border-slate-200/70 dark:border-slate-800/80",
        "shadow-neu-flat-sm dark:shadow-neu-dark-sm",
        "hover:-translate-y-1 hover:shadow-neu-flat dark:hover:shadow-neu-dark-flat hover:border-slate-300 dark:hover:border-slate-700",
        isDragging && "opacity-35 scale-[0.98] rotate-1 border-dashed border-2 border-indigo-500 shadow-none"
      )}
    >
      {/* Top Bar: Priority Badge & Actions */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase border",
            priorityConfig[task.priority].badge
          )}
        >
          <span className={cn("h-1.5 w-1.5 rounded-full", priorityConfig[task.priority].dot)} />
          {priorityConfig[task.priority].label}
        </span>

        {/* Dropdown Actions */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MoreVertical className="h-3.5 w-3.5" />
              <span className="sr-only">Menu Opsi</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-44 rounded-2xl bg-white dark:bg-slate-900 p-1.5 shadow-neu-flat dark:shadow-neu-dark-flat border border-slate-100 dark:border-slate-800"
          >
            <DropdownMenuItem
              onClick={() => onEdit(task)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 text-indigo-500" />
              <span>Edit Task</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1 h-px bg-slate-100 dark:bg-slate-800" />

            {canMoveLeft && (
              <DropdownMenuItem
                onClick={() => onMove(task.id, getPrevStatus(task.status))}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5 text-slate-400" />
                <span>Pindah ke {getPrevStatus(task.status) === "todo" ? "To Do" : "In Progress"}</span>
              </DropdownMenuItem>
            )}

            {canMoveRight && (
              <DropdownMenuItem
                onClick={() => onMove(task.id, getNextStatus(task.status))}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span>Pindah ke {getNextStatus(task.status) === "in_progress" ? "In Progress" : "Done"}</span>
              </DropdownMenuItem>
            )}

            <DropdownMenuSeparator className="my-1 h-px bg-slate-100 dark:bg-slate-800" />

            <DropdownMenuItem
              onClick={() => onDelete(task)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus Task</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Title */}
      <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug tracking-tight mb-1.5 line-clamp-2">
        {task.title}
      </h4>

      {/* Description */}
      {task.description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 mb-3">
          {task.description}
        </p>
      )}

      {/* Footer: Date, Assignee Avatar & Quick Shift Buttons */}
      <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          {/* Mini Assignee Pill */}
          <div
            title={`Ditugaskan: ${assignee.name}`}
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold select-none",
              assignee.bg
            )}
          >
            {assignee.initials}
          </div>
          <div className="flex items-center gap-1 font-medium text-slate-400 dark:text-slate-500">
            <Calendar className="h-3 w-3" />
            <span>{formattedDate}</span>
          </div>
        </div>

        {/* Quick Shift buttons */}
        <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
          {canMoveLeft && (
            <Button
              variant="secondary"
              size="icon"
              title={`Pindah ke ${getPrevStatus(task.status)}`}
              onClick={(e) => {
                e.stopPropagation();
                onMove(task.id, getPrevStatus(task.status));
              }}
              className="h-6 w-6 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-0 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 hover:bg-slate-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
          )}

          {canMoveRight && (
            <Button
              variant="secondary"
              size="icon"
              title={`Pindah ke ${getNextStatus(task.status)}`}
              onClick={(e) => {
                e.stopPropagation();
                onMove(task.id, getNextStatus(task.status));
              }}
              className="h-6 w-6 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-0 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 hover:bg-slate-50"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
