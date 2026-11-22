"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "./ThemeToggle";
import {
  Plus,
  Search,
  RotateCw,
  Kanban,
  CheckCircle2,
  Clock,
  ListTodo,
  Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface KanbanHeaderProps {
  totalTasks: number;
  todoCount: number;
  inProgressCount: number;
  doneCount: number;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  priorityFilter: string;
  onPriorityFilterChange: (priority: string) => void;
  onOpenCreateDialog: () => void;
  onRefresh: () => void;
  isLoading: boolean;
}

export function KanbanHeader({
  totalTasks,
  todoCount,
  inProgressCount,
  doneCount,
  searchQuery,
  onSearchChange,
  priorityFilter,
  onPriorityFilterChange,
  onOpenCreateDialog,
  onRefresh,
  isLoading,
}: KanbanHeaderProps) {
  const completionRate =
    totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;

  const filterTabs = [
    { id: "all", label: "Semua", dot: null },
    { id: "high", label: "Tinggi", dot: "bg-rose-500" },
    { id: "medium", label: "Sedang", dot: "bg-amber-500" },
    { id: "low", label: "Rendah", dot: "bg-emerald-500" },
  ];

  const teamMembers = [
    { name: "Hosea R.", initials: "HR", bg: "bg-indigo-600 text-white" },
    { name: "Sarah K.", initials: "SK", bg: "bg-purple-600 text-white" },
    { name: "David L.", initials: "DL", bg: "bg-blue-600 text-white" },
    { name: "Jessica T.", initials: "JT", bg: "bg-emerald-600 text-white" },
  ];

  return (
    <header className="space-y-4">
      {/* Top Navbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl bg-white/80 dark:bg-slate-900/80 p-5 shadow-neu-flat-sm dark:shadow-neu-dark-sm border border-slate-200/60 dark:border-slate-800/80 backdrop-blur-md">
        {/* Brand & Workspace Info */}
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-neu-primary">
            <Kanban className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                Kanban Workspace
              </h1>
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Hono API Online
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
              <span>Sprint 4 • Mobile & Web Development</span>
            </p>
          </div>
        </div>

        {/* Right Section: Team Avatars, Theme Toggle & Actions */}
        <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
          {/* Overlapping Team Avatars */}
          <div className="hidden sm:flex items-center -space-x-2 mr-1">
            {teamMembers.map((member, i) => (
              <div
                key={i}
                title={member.name}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ring-2 ring-white dark:ring-slate-900 shadow-sm cursor-default",
                  member.bg
                )}
              >
                {member.initials}
              </div>
            ))}
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-500 dark:text-slate-400 ring-2 ring-white dark:ring-slate-900">
              +2
            </div>
          </div>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          {/* Sunrise / Dawn Dark & Light Theme Toggle Button */}
          <ThemeToggle />

          {/* Sync Button */}
          <Button
            variant="default"
            size="icon"
            onClick={onRefresh}
            disabled={isLoading}
            title="Sinkronkan data dari Hono API"
            className="h-10 w-10 rounded-2xl bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200/60 dark:border-slate-800 shadow-neu-flat-sm dark:shadow-neu-dark-sm"
          >
            <RotateCw className={`h-4 w-4 ${isLoading ? "animate-spin text-indigo-600" : ""}`} />
            <span className="sr-only">Refresh Data</span>
          </Button>

          {/* New Task Button */}
          <Button
            variant="primary"
            onClick={onOpenCreateDialog}
            className="flex items-center gap-2 h-10 px-4 rounded-2xl font-semibold shadow-neu-primary text-xs"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Task Baru</span>
          </Button>
        </div>
      </div>

      {/* Stats Quick Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total Tasks */}
        <div className="flex items-center gap-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 p-3 shadow-neu-flat-sm dark:shadow-neu-dark-sm border border-slate-200/60 dark:border-slate-800/80">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Tugas</p>
            <p className="text-base font-bold text-slate-800 dark:text-slate-100">{totalTasks}</p>
          </div>
        </div>

        {/* To Do */}
        <div className="flex items-center gap-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 p-3 shadow-neu-flat-sm dark:shadow-neu-dark-sm border border-slate-200/60 dark:border-slate-800/80">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <ListTodo className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">To Do</p>
            <p className="text-base font-bold text-slate-800 dark:text-slate-100">{todoCount}</p>
          </div>
        </div>

        {/* In Progress */}
        <div className="flex items-center gap-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 p-3 shadow-neu-flat-sm dark:shadow-neu-dark-sm border border-slate-200/60 dark:border-slate-800/80">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">In Progress</p>
            <p className="text-base font-bold text-slate-800 dark:text-slate-100">{inProgressCount}</p>
          </div>
        </div>

        {/* Done */}
        <div className="flex items-center gap-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 p-3 shadow-neu-flat-sm dark:shadow-neu-dark-sm border border-slate-200/60 dark:border-slate-800/80">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Selesai</p>
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">{completionRate}%</span>
            </div>
            <p className="text-base font-bold text-slate-800 dark:text-slate-100">{doneCount}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar with Smooth Priority Pills */}
      <div className="flex flex-col sm:flex-row items-center gap-3 rounded-2xl bg-white/70 dark:bg-slate-900/70 p-2 shadow-neu-flat-sm dark:shadow-neu-dark-sm border border-slate-200/60 dark:border-slate-800/80">
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            placeholder="Cari tugas berdasarkan judul atau deskripsi..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-9 bg-slate-100/60 dark:bg-slate-800/60 border border-slate-200/50 dark:border-slate-700/60 rounded-xl text-xs text-slate-800 dark:text-slate-200"
          />
        </div>

        {/* Smooth Priority Pills */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/50 dark:border-slate-700/60 w-full sm:w-auto">
          {filterTabs.map((tab) => {
            const isActive = priorityFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onPriorityFilterChange(tab.id)}
                className={cn(
                  "flex items-center justify-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all duration-200 ease-out flex-1 sm:flex-initial select-none",
                  isActive
                    ? "bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-sm font-semibold scale-[1.02]"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/40 active:scale-95"
                )}
              >
                {tab.dot && (
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full transition-opacity duration-200",
                      tab.dot,
                      isActive ? "opacity-100" : "opacity-40"
                    )}
                  />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
