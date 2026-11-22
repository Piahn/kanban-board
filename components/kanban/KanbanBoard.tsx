"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useKanbanStore } from "@/store/useKanbanStore";
import { Task, TaskStatus } from "@/types/task";
import { KanbanHeader } from "./KanbanHeader";
import { KanbanColumn } from "./KanbanColumn";
import { CreateTaskDialog } from "./CreateTaskDialog";
import { EditTaskDialog } from "./EditTaskDialog";
import { DeleteTaskDialog } from "./DeleteTaskDialog";

export function KanbanBoard() {
  const [isMounted, setIsMounted] = useState(false);

  // Zustand Store
  const {
    tasks,
    isLoading,
    searchQuery,
    priorityFilter,
    setSearchQuery,
    setPriorityFilter,
    fetchTasks,
    addTask,
    updateTask,
    moveTask,
    deleteTask,
  } = useKanbanStore();

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<TaskStatus>("todo");

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Initial load
  useEffect(() => {
    setIsMounted(true);
    fetchTasks();
  }, [fetchTasks]);

  // Open Create Dialog
  const handleOpenCreate = (status: TaskStatus = "todo") => {
    setCreateDefaultStatus(status);
    setIsCreateOpen(true);
  };

  // Open Edit Dialog
  const handleOpenEdit = (task: Task) => {
    setEditingTask(task);
    setIsEditOpen(true);
  };

  // Open Delete Dialog
  const handleOpenDelete = (task: Task) => {
    setDeletingTask(task);
    setIsDeleteOpen(true);
  };

  // Filtered tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchSearch =
        searchQuery.trim() === "" ||
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchPriority =
        priorityFilter === "all" || task.priority === priorityFilter;

      return matchSearch && matchPriority;
    });
  }, [tasks, searchQuery, priorityFilter]);

  // Group by status
  const todoTasks = useMemo(
    () => filteredTasks.filter((t) => t.status === "todo"),
    [filteredTasks]
  );
  const inProgressTasks = useMemo(
    () => filteredTasks.filter((t) => t.status === "in_progress"),
    [filteredTasks]
  );
  const doneTasks = useMemo(
    () => filteredTasks.filter((t) => t.status === "done"),
    [filteredTasks]
  );

  // Avoid hydration mismatch on initial render
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 md:p-10 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent shadow-sm" />
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Memuat Kanban Board...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8 md:px-8 lg:px-12 text-slate-800 dark:text-slate-100 transition-colors duration-300">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header with Search, Filter, Stats & Actions */}
        <KanbanHeader
          totalTasks={tasks.length}
          todoCount={tasks.filter((t) => t.status === "todo").length}
          inProgressCount={tasks.filter((t) => t.status === "in_progress").length}
          doneCount={tasks.filter((t) => t.status === "done").length}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          priorityFilter={priorityFilter}
          onPriorityFilterChange={setPriorityFilter}
          onOpenCreateDialog={() => handleOpenCreate("todo")}
          onRefresh={fetchTasks}
          isLoading={isLoading}
        />

        {/* 3 Kanban Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Column 1: To Do */}
          <KanbanColumn
            id="todo"
            title="To Do"
            tasks={todoTasks}
            colorDot="bg-blue-500"
            badgeBg="bg-blue-50"
            onAddTask={(status) => handleOpenCreate(status)}
            onEditTask={handleOpenEdit}
            onDeleteTask={handleOpenDelete}
            onMoveTask={moveTask}
            onDropTask={(taskId, targetStatus) => moveTask(taskId, targetStatus)}
          />

          {/* Column 2: In Progress */}
          <KanbanColumn
            id="in_progress"
            title="In Progress"
            tasks={inProgressTasks}
            colorDot="bg-amber-500"
            badgeBg="bg-amber-50"
            onAddTask={(status) => handleOpenCreate(status)}
            onEditTask={handleOpenEdit}
            onDeleteTask={handleOpenDelete}
            onMoveTask={moveTask}
            onDropTask={(taskId, targetStatus) => moveTask(taskId, targetStatus)}
          />

          {/* Column 3: Done */}
          <KanbanColumn
            id="done"
            title="Done"
            tasks={doneTasks}
            colorDot="bg-emerald-500"
            badgeBg="bg-emerald-50"
            onAddTask={(status) => handleOpenCreate(status)}
            onEditTask={handleOpenEdit}
            onDeleteTask={handleOpenDelete}
            onMoveTask={moveTask}
            onDropTask={(taskId, targetStatus) => moveTask(taskId, targetStatus)}
          />
        </div>
      </div>

      {/* Dialogs */}
      <CreateTaskDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        defaultStatus={createDefaultStatus}
        onSubmit={addTask}
      />

      <EditTaskDialog
        task={editingTask}
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setEditingTask(null);
        }}
        onSubmit={updateTask}
      />

      <DeleteTaskDialog
        task={deletingTask}
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false);
          setDeletingTask(null);
        }}
        onConfirm={deleteTask}
      />
    </div>
  );
}
