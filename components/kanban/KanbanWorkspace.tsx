"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  extractPlainTextFromTiptap,
  Task,
  TaskStatus,
} from "@/lib/schemas/board";
import { subtaskTreeMatchesQuery } from "@/lib/schemas/subtask-tree";
import {
  useCrossTabSync,
  useHasHydrated,
  useKanbanStore,
} from "@/store/useKanbanStore";
import { isTaskOverdue } from "@/lib/utils";
import { BoardSkeleton } from "./BoardSkeleton";
import { FloatingTopControls } from "./FloatingTopControls";
import { KanbanCanvas } from "./KanbanCanvas";
import { DirectCreateSignal } from "./KanbanLane";
import { InlineCreatePayload } from "./InlineTaskComposer";
import { BottomActionDock } from "./BottomActionDock";
import { TaskInspectorSheet } from "./TaskInspectorSheet";
import { CommandPalette } from "./CommandPalette";
import { CreateTaskDialog } from "./CreateTaskDialog";
import { ConfirmDialog } from "./ConfirmDialog";
import { ToastViewport } from "./ToastViewport";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("[contenteditable='true']"));
}

export function KanbanWorkspace() {
  const hasHydrated = useHasHydrated();
  useCrossTabSync();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasMountedFilterRef = useRef(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isViewTransitioning, setIsViewTransitioning] = useState(false);
  const [directCreateSignal, setDirectCreateSignal] = useState<DirectCreateSignal | null>(null);
  const [focusAddSectionSignal, setFocusAddSectionSignal] = useState(0);
  const [pendingDeleteTask, setPendingDeleteTask] = useState<Task | null>(null);
  const [pendingConfirmAction, setPendingConfirmAction] = useState<"sample" | "reset" | null>(null);

  const {
    isSyncing,
    name,
    prefix,
    lanes,
    members,
    tasks,
    activeAuthorId,
    selectedTaskId,
    subtaskPath,
    inspectorMode,
    searchQuery,
    assigneeFilter,
    statusFilter,
    quickFilter,
    groupBy,
    sortBy,
    hideEmptyLanes,
    expandedCardSubtasks,
    collapsedAssigneeGroups,
    isCommandOpen,
    isCreateDialogOpen,
    createDefaultStatus,
    storageBytes,
    selectTask,
    setSubtaskPath,
    toggleInspectorMode,
    setSearchQuery,
    setAssigneeFilter,
    setStatusFilter,
    setQuickFilter,
    setGroupBy,
    setSortBy,
    toggleHideEmptyLanes,
    toggleCardSubtasksExpanded,
    setAllCardSubtasksExpanded,
    toggleAssigneeGroupCollapsed,
    clearFilters,
    setCommandOpen,
    openCreateDialog,
    closeCreateDialog,
    renameBoard,
    setActiveAuthorId,
    addMember,
    addLane,
    addLaneAt,
    restoreDefaultLanes,
    updateLane,
    toggleLaneCollapsed,
    setAllLanesCollapsed,
    reorderLanes,
    deleteLane,
    createTask,
    updateTask,
    deleteTask,
    reorderTasks,
    addSubtaskAt,
    updateSubtaskAt,
    toggleSubtaskAt,
    deleteSubtaskAt,
    addSubtaskCommentAt,
    deleteSubtaskCommentAt,
    addComment,
    deleteComment,
    exportBoardJson,
    importBoardFile,
    loadSampleBoard,
    resetBoard,
    pushToast,
  } = useKanbanStore(
    useShallow((s) => ({
      isSyncing: s.isSyncing,
      name: s.name,
      prefix: s.prefix,
      lanes: s.lanes,
      members: s.members,
      tasks: s.tasks,
      activeAuthorId: s.activeAuthorId,
      selectedTaskId: s.selectedTaskId,
      subtaskPath: s.subtaskPath,
      inspectorMode: s.inspectorMode,
      searchQuery: s.searchQuery,
      assigneeFilter: s.assigneeFilter,
      statusFilter: s.statusFilter,
      quickFilter: s.quickFilter,
      groupBy: s.groupBy,
      sortBy: s.sortBy,
      hideEmptyLanes: s.hideEmptyLanes,
      expandedCardSubtasks: s.expandedCardSubtasks,
      collapsedAssigneeGroups: s.collapsedAssigneeGroups,
      isCommandOpen: s.isCommandOpen,
      isCreateDialogOpen: s.isCreateDialogOpen,
      createDefaultStatus: s.createDefaultStatus,
      storageBytes: s.storageBytes,
      selectTask: s.selectTask,
      setSubtaskPath: s.setSubtaskPath,
      toggleInspectorMode: s.toggleInspectorMode,
      setSearchQuery: s.setSearchQuery,
      setAssigneeFilter: s.setAssigneeFilter,
      setStatusFilter: s.setStatusFilter,
      setQuickFilter: s.setQuickFilter,
      setGroupBy: s.setGroupBy,
      setSortBy: s.setSortBy,
      toggleHideEmptyLanes: s.toggleHideEmptyLanes,
      toggleCardSubtasksExpanded: s.toggleCardSubtasksExpanded,
      setAllCardSubtasksExpanded: s.setAllCardSubtasksExpanded,
      toggleAssigneeGroupCollapsed: s.toggleAssigneeGroupCollapsed,
      clearFilters: s.clearFilters,
      setCommandOpen: s.setCommandOpen,
      openCreateDialog: s.openCreateDialog,
      closeCreateDialog: s.closeCreateDialog,
      renameBoard: s.renameBoard,
      setActiveAuthorId: s.setActiveAuthorId,
      addMember: s.addMember,
      addLane: s.addLane,
      addLaneAt: s.addLaneAt,
      restoreDefaultLanes: s.restoreDefaultLanes,
      updateLane: s.updateLane,
      toggleLaneCollapsed: s.toggleLaneCollapsed,
      setAllLanesCollapsed: s.setAllLanesCollapsed,
      reorderLanes: s.reorderLanes,
      deleteLane: s.deleteLane,
      createTask: s.createTask,
      updateTask: s.updateTask,
      deleteTask: s.deleteTask,
      reorderTasks: s.reorderTasks,
      addSubtaskAt: s.addSubtaskAt,
      updateSubtaskAt: s.updateSubtaskAt,
      toggleSubtaskAt: s.toggleSubtaskAt,
      deleteSubtaskAt: s.deleteSubtaskAt,
      addSubtaskCommentAt: s.addSubtaskCommentAt,
      deleteSubtaskCommentAt: s.deleteSubtaskCommentAt,
      addComment: s.addComment,
      deleteComment: s.deleteComment,
      exportBoardJson: s.exportBoardJson,
      importBoardFile: s.importBoardFile,
      loadSampleBoard: s.loadSampleBoard,
      resetBoard: s.resetBoard,
      pushToast: s.pushToast,
    }))
  );

  const triggerDirectInlineCreate = useCallback(() => {
    const state = useKanbanStore.getState();
    const firstLane = [...state.lanes].sort((a, b) => a.order - b.order)[0];
    if (!firstLane) {
      state.pushToast("Create a section first (+ Add section) before adding tasks.", "info");
      setFocusAddSectionSignal(Date.now());
      return;
    }
    if (state.groupBy === "assignee") {
      openCreateDialog(firstLane.id);
      return;
    }
    if (firstLane.collapsed) {
      state.updateLane(firstLane.id, { collapsed: false });
    }
    setDirectCreateSignal({
      laneId: firstLane.id,
      template: "task",
      nonce: Date.now(),
    });
  }, [openCreateDialog]);

  // Global Excalidraw-grade keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (typeof e.key !== "string") return;
      const lowerKey = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && (e.key === "/" || lowerKey === "k")) {
        e.preventDefault();
        setCommandOpen(!useKanbanStore.getState().isCommandOpen);
        return;
      }

      if (mod && lowerKey === "s") {
        e.preventDefault();
        useKanbanStore.getState().exportBoardJson();
        return;
      }

      if (mod && lowerKey === "o") {
        e.preventDefault();
        fileInputRef.current?.click();
        return;
      }

      if (mod && lowerKey === "f") {
        e.preventDefault();
        setIsSearchOpen(true);
        return;
      }

      if (e.key === "Escape") {
        const state = useKanbanStore.getState();
        if (state.isCommandOpen) {
          setCommandOpen(false);
        } else if (state.subtaskPath.length > 0) {
          setSubtaskPath(state.subtaskPath.slice(0, -1));
        } else if (state.selectedTaskId) {
          selectTask(null);
        }
        return;
      }

      if (!mod && !e.altKey && !e.repeat && lowerKey === "n" && !isEditableElement(e.target)) {
        e.preventDefault();
        triggerDirectInlineCreate();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setCommandOpen, setSubtaskPath, selectTask, triggerDirectInlineCreate]);

  const laneDoneMap = useMemo(
    () => new Map(lanes.map((l) => [l.id, l.isDone])),
    [lanes]
  );

  const taskDoneMap = useMemo(
    () => new Map(tasks.map((t) => [t.id, laneDoneMap.get(t.status) ?? false])),
    [tasks, laneDoneMap]
  );

  useEffect(() => {
    if (!hasMountedFilterRef.current) {
      hasMountedFilterRef.current = true;
      return;
    }
    setIsViewTransitioning(true);
    const timer = window.setTimeout(() => setIsViewTransitioning(false), 180);
    return () => window.clearTimeout(timer);
  }, [quickFilter, assigneeFilter, statusFilter, sortBy, groupBy, hideEmptyLanes]);

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    assigneeFilter !== "all" ||
    statusFilter !== "all" ||
    quickFilter !== "all";

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== "all" && task.status !== statusFilter) return false;
      if (assigneeFilter === "unassigned" && task.assigneeId !== null) return false;
      if (
        assigneeFilter !== "all" &&
        assigneeFilter !== "unassigned" &&
        task.assigneeId !== assigneeFilter
      ) {
        return false;
      }

      if (quickFilter === "overdue") {
        if (!isTaskOverdue(task.dueDate, laneDoneMap.get(task.status) ?? false)) return false;
      } else if (quickFilter === "has_subtasks") {
        if (task.subtasks.length === 0) return false;
      } else if (quickFilter === "blocked") {
        const hasOpenBlocker = task.dependsOn.some((depId) => taskDoneMap.get(depId) !== true);
        if (!hasOpenBlocker) return false;
      }

      if (!q) return true;

      if (task.id.toLowerCase().includes(q)) return true;
      if (task.title.toLowerCase().includes(q)) return true;
      if (extractPlainTextFromTiptap(task.description).toLowerCase().includes(q)) return true;
      if (subtaskTreeMatchesQuery(task.subtasks, q)) return true;
      if (task.comments.some((c) => c.content.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [
    tasks,
    searchQuery,
    assigneeFilter,
    statusFilter,
    quickFilter,
    laneDoneMap,
    taskDoneMap,
  ]);

  const selectedTask = useMemo(
    () => (selectedTaskId ? tasks.find((t) => t.id === selectedTaskId) ?? null : null),
    [tasks, selectedTaskId]
  );

  const handleCopyTaskId = (taskId: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(taskId);
      pushToast(`Copied ${taskId}`, "info");
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await importBoardFile(file);
  };

  const handleInlineCreate = async (
    status: TaskStatus,
    payload: InlineCreatePayload
  ) => {
    await createTask({
      title: payload.title,
      status,
      assigneeId: payload.assigneeId,
      dueDate: payload.dueDate,
      storyPoints: payload.storyPoints,
      description: payload.description,
    });
  };

  const handleMoveTaskToAssigneeCell = async (
    taskId: string,
    targetLaneId: string,
    targetAssigneeId: string | null
  ) => {
    await updateTask(taskId, {
      status: targetLaneId,
      assigneeId: targetAssigneeId,
    });
  };

  if (!hasHydrated || isSyncing) {
    return (
      <BoardSkeleton
        label={!hasHydrated ? "Hydrating local board..." : "Loading board data..."}
      />
    );
  }

  const isInspectorDocked = Boolean(selectedTask && inspectorMode === "docked");

  return (
    <main className="drafting-canvas relative h-screen w-screen overflow-hidden">
      <h1 className="sr-only">{name} — Local-first Kanban workspace</h1>

      {/* Hidden portable JSON file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={(e) => void handleFileInputChange(e)}
        className="hidden"
        aria-hidden="true"
      />

      {/* Top-Left Floating Excalidraw Menu + Active Filter / Quota Indicators */}
      <FloatingTopControls
        boardName={name}
        lanes={lanes}
        members={members}
        storageBytes={storageBytes}
        searchQuery={searchQuery}
        assigneeFilter={assigneeFilter}
        statusFilter={statusFilter}
        quickFilter={quickFilter}
        groupBy={groupBy}
        hideEmptyLanes={hideEmptyLanes}
        isInspectorDocked={isInspectorDocked}
        onRenameBoard={renameBoard}
        onOpenFile={() => fileInputRef.current?.click()}
        onSaveFile={exportBoardJson}
        onOpenCommandPalette={() => setCommandOpen(true)}
        onRequestLoadSample={() => {
          if (tasks.length === 0) {
            void loadSampleBoard();
          } else {
            setPendingConfirmAction("sample");
          }
        }}
        onRequestResetEmpty={() => setPendingConfirmAction("reset")}
        onAddMember={addMember}
        onClearGroupBy={() => setGroupBy("none")}
        onClearFilters={() => {
          clearFilters();
          setIsSearchOpen(false);
        }}
      />

      {/* Open Dot-Grid Collapsible/Sortable Lanes OR Assignee Swimlanes */}
      <KanbanCanvas
        boardName={name}
        lanes={lanes}
        tasks={filteredTasks}
        allTasks={tasks}
        members={members}
        selectedTaskId={selectedTaskId}
        isInspectorDocked={isInspectorDocked}
        groupBy={groupBy}
        sortBy={sortBy}
        hideEmptyLanes={hideEmptyLanes}
        expandedCardSubtasks={expandedCardSubtasks}
        collapsedAssigneeGroups={collapsedAssigneeGroups}
        directCreateSignal={directCreateSignal}
        focusAddSectionSignal={focusAddSectionSignal}
        hasActiveFilter={hasActiveFilter}
        isViewTransitioning={isViewTransitioning}
        onClearFilters={() => {
          clearFilters();
          setIsSearchOpen(false);
        }}
        onSelectTask={(id) => selectTask(id)}
        onToggleCardSubtasksExpand={toggleCardSubtasksExpanded}
        onToggleSubtask={(taskId, subId) => void toggleSubtaskAt(taskId, [subId])}
        onOpenSubtask={(taskId, subId) => {
          selectTask(taskId);
          setSubtaskPath([subId]);
        }}
        onInlineCreate={handleInlineCreate}
        onReorderTasks={reorderTasks}
        onMoveTaskToAssigneeCell={handleMoveTaskToAssigneeCell}
        onAddLane={addLane}
        onRestoreDefaultLanes={restoreDefaultLanes}
        onOpenFile={() => fileInputRef.current?.click()}
        onOpenCommandPalette={() => setCommandOpen(true)}
        onAddSectionAt={(refId, pos) => addLaneAt(refId, pos)}
        onUpdateLane={updateLane}
        onToggleLaneCollapse={toggleLaneCollapsed}
        onSetAllLanesCollapsed={setAllLanesCollapsed}
        onReorderLanes={reorderLanes}
        onDeleteLane={deleteLane}
        onSetAllCardSubtasksExpanded={setAllCardSubtasksExpanded}
        onToggleHideEmptyLanes={toggleHideEmptyLanes}
        onToggleAssigneeGroupCollapsed={toggleAssigneeGroupCollapsed}
      />

      {/* Detached Floating Inspector Sheet */}
      <TaskInspectorSheet
        boardName={name}
        boardPrefix={prefix}
        lanes={lanes}
        task={selectedTask}
        subtaskPath={subtaskPath}
        allTasks={tasks}
        members={members}
        activeAuthorId={activeAuthorId}
        mode={inspectorMode}
        onClose={() => selectTask(null)}
        onToggleMode={toggleInspectorMode}
        onSetSubtaskPath={setSubtaskPath}
        onUpdateTask={updateTask}
        onRequestDelete={(task) => setPendingDeleteTask(task)}
        onAddSubtaskAt={addSubtaskAt}
        onUpdateSubtaskAt={updateSubtaskAt}
        onToggleSubtaskAt={toggleSubtaskAt}
        onDeleteSubtaskAt={deleteSubtaskAt}
        onAddSubtaskCommentAt={addSubtaskCommentAt}
        onDeleteSubtaskCommentAt={deleteSubtaskCommentAt}
        onAddComment={addComment}
        onDeleteComment={deleteComment}
        onChangeAuthor={setActiveAuthorId}
        onCopyTaskId={handleCopyTaskId}
      />

      {/* Bottom-Left Floating Action Dock (stays clear of right-docked Inspector) */}
      <BottomActionDock
        lanes={lanes}
        members={members}
        searchQuery={searchQuery}
        isSearchOpen={isSearchOpen}
        assigneeFilter={assigneeFilter}
        statusFilter={statusFilter}
        quickFilter={quickFilter}
        groupBy={groupBy}
        sortBy={sortBy}
        hideEmptyLanes={hideEmptyLanes}
        isInspectorDocked={isInspectorDocked}
        onQuickCreateDirect={triggerDirectInlineCreate}
        onSearchChange={setSearchQuery}
        onSearchOpenChange={setIsSearchOpen}
        onAssigneeFilterChange={setAssigneeFilter}
        onStatusFilterChange={setStatusFilter}
        onQuickFilterChange={setQuickFilter}
        onGroupByChange={setGroupBy}
        onSortByChange={setSortBy}
        onToggleHideEmptyLanes={toggleHideEmptyLanes}
        onClearFilters={clearFilters}
        onOpenCommandPalette={() => setCommandOpen(true)}
      />

      {/* Ctrl+/ Command Palette */}
      <CommandPalette
        open={isCommandOpen}
        onOpenChange={setCommandOpen}
        lanes={lanes}
        tasks={tasks}
        onSelectTask={(id) => selectTask(id)}
        onCreateTask={triggerDirectInlineCreate}
        onFocusSearch={() => setIsSearchOpen(true)}
        onOpenFile={() => fileInputRef.current?.click()}
        onSaveFile={exportBoardJson}
        onLoadSample={() => {
          if (tasks.length === 0) {
            void loadSampleBoard();
          } else {
            setPendingConfirmAction("sample");
          }
        }}
        onResetBoard={() => setPendingConfirmAction("reset")}
      />

      {/* Create Task Dialog */}
      <CreateTaskDialog
        open={isCreateDialogOpen}
        defaultStatus={createDefaultStatus}
        lanes={lanes}
        members={members}
        onOpenChange={(open) => {
          if (!open) closeCreateDialog();
        }}
        onCreate={async (input) => {
          const created = await createTask(input);
          if (created) {
            selectTask(created.id);
          }
        }}
      />

      {/* Destructive Confirmations */}
      <ConfirmDialog
        open={Boolean(pendingDeleteTask)}
        title={`Delete ${pendingDeleteTask?.id ?? "task"}`}
        description={`This removes "${pendingDeleteTask?.title ?? ""}" and strips any dependency links pointing to it.`}
        confirmLabel="Delete task"
        destructive
        onOpenChange={(open) => {
          if (!open) setPendingDeleteTask(null);
        }}
        onConfirm={() => {
          if (pendingDeleteTask) {
            void deleteTask(pendingDeleteTask.id);
            setPendingDeleteTask(null);
          }
        }}
      />

      <ConfirmDialog
        open={pendingConfirmAction !== null}
        title={pendingConfirmAction === "sample" ? "Load sample tasks" : "Reset board"}
        description={
          pendingConfirmAction === "sample"
            ? "Replaces your current local tasks with a sample workspace. Save your board as JSON first if you want a backup."
            : "Clears all sections and tasks, returning to a blank canvas. Save your board as JSON first if you want a backup."
        }
        confirmLabel={pendingConfirmAction === "sample" ? "Load sample tasks" : "Reset board"}
        destructive
        onOpenChange={(open) => {
          if (!open) setPendingConfirmAction(null);
        }}
        onConfirm={() => {
          if (pendingConfirmAction === "sample") {
            void loadSampleBoard();
          } else if (pendingConfirmAction === "reset") {
            resetBoard();
          }
          setPendingConfirmAction(null);
        }}
      />

      {/* Actionable Toast Viewport (z-50, isolated subscriptions) */}
      <ToastViewport />
    </main>
  );
}
