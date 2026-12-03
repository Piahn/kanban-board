"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
  BoardDocument,
  DEFAULT_LANES,
  EMPTY_TIPTAP_DOC,
  extractMentions,
  Lane,
  LaneColor,
  Member,
  ReorderItem,
  Subtask,
  Task,
  TaskStatus,
  TiptapDoc,
} from "@/lib/schemas/board";
import {
  addSubtaskAtPath,
  deleteSubtaskAtPath,
  findSubtaskByPath,
  updateSubtaskAtPath,
} from "@/lib/schemas/subtask-tree";
import { DEFAULT_MEMBERS } from "@/lib/server/seed";
import { createClientId, deriveInitials, slugify } from "@/lib/utils";

export const STORAGE_KEY = "nocturnal-kanban-v2";
const MAX_VISIBLE_TOASTS = 2;
const toastTimers = new Map<string, number>();

function clearToastTimer(id: string) {
  const handle = toastTimers.get(id);
  if (handle !== undefined && typeof window !== "undefined") {
    window.clearTimeout(handle);
  }
  toastTimers.delete(id);
}

function scheduleToastDismiss(
  id: string,
  tone: ToastItem["tone"],
  dismiss: (toastId: string) => void
) {
  if (typeof window === "undefined") return;
  clearToastTimer(id);
  const handle = window.setTimeout(() => {
    toastTimers.delete(id);
    dismiss(id);
  }, tone === "error" ? 5500 : 2800);
  toastTimers.set(id, handle);
}
export const STORAGE_WARN_BYTES = 3.5 * 1024 * 1024;
export const STORAGE_LIMIT_BYTES = 5 * 1024 * 1024;

export interface ToastItem {
  id: string;
  tone: "info" | "success" | "error";
  message: string;
}

export interface CreateTaskInput {
  title: string;
  status?: TaskStatus;
  assigneeId?: string | null;
  dueDate?: string | null;
  storyPoints?: number | null;
  dependsOn?: string[];
  description?: TiptapDoc;
}

export interface UpdateTaskPatch {
  title?: string;
  status?: TaskStatus;
  order?: number;
  assigneeId?: string | null;
  dueDate?: string | null;
  storyPoints?: number | null;
  dependsOn?: string[];
  description?: TiptapDoc;
  subtasks?: Task["subtasks"];
  comments?: Task["comments"];
}

interface KanbanPersistedState {
  boardId: string;
  name: string;
  prefix: string;
  nextTaskNumber: number;
  activeAuthorId: string;
  lanes: Lane[];
  members: Member[];
  tasks: Task[];
}

export type BoardGroupBy = "none" | "assignee";
export type BoardSortBy = "manual" | "due_date" | "story_points" | "newest";
export type BoardQuickFilter = "all" | "overdue" | "has_subtasks" | "blocked";

interface KanbanStore extends KanbanPersistedState {
  // Ephemeral UI state (excluded from localStorage)
  hasHydrated: boolean;
  isSyncing: boolean;
  selectedTaskId: string | null;
  subtaskPath: string[];
  inspectorMode: "docked" | "focus";
  searchQuery: string;
  assigneeFilter: string; // "all" | "unassigned" | member.id
  statusFilter: string; // "all" | lane.id
  quickFilter: BoardQuickFilter;
  groupBy: BoardGroupBy;
  sortBy: BoardSortBy;
  hideEmptyLanes: boolean;
  expandedCardSubtasks: Record<string, boolean>;
  collapsedAssigneeGroups: Record<string, boolean>;
  isCommandOpen: boolean;
  isCreateDialogOpen: boolean;
  createDefaultStatus: TaskStatus;
  storageBytes: number;
  toasts: ToastItem[];

  // Hydration & storage
  setHasHydrated: (hydrated: boolean) => void;
  refreshStorageUsage: () => void;

  // Selection & UI controls
  selectTask: (taskId: string | null) => void;
  setSubtaskPath: (path: string[]) => void;
  setInspectorMode: (mode: "docked" | "focus") => void;
  toggleInspectorMode: () => void;
  setSearchQuery: (query: string) => void;
  setAssigneeFilter: (assigneeId: string) => void;
  setStatusFilter: (status: string) => void;
  setQuickFilter: (filter: BoardQuickFilter) => void;
  setGroupBy: (groupBy: BoardGroupBy) => void;
  setSortBy: (sortBy: BoardSortBy) => void;
  setHideEmptyLanes: (hide: boolean) => void;
  toggleHideEmptyLanes: () => void;
  toggleCardSubtasksExpanded: (taskId: string) => void;
  setAllCardSubtasksExpanded: (expanded: boolean) => void;
  toggleAssigneeGroupCollapsed: (groupKey: string) => void;
  clearFilters: () => void;
  setCommandOpen: (open: boolean) => void;
  openCreateDialog: (status?: TaskStatus) => void;
  closeCreateDialog: () => void;

  // Notifications
  pushToast: (message: string, tone?: ToastItem["tone"]) => void;
  dismissToast: (id: string) => void;

  // Board metadata, lanes/categories & members
  renameBoard: (name: string) => void;
  setActiveAuthorId: (memberId: string) => void;
  addMember: (name: string, handle?: string) => Member | null;
  addLane: (label: string, color?: LaneColor, isDone?: boolean) => Lane | null;
  addLaneAt: (
    referenceLaneId: string,
    position: "left" | "right",
    label?: string
  ) => Lane | null;
  restoreDefaultLanes: () => void;
  updateLane: (
    laneId: string,
    patch: Partial<Pick<Lane, "label" | "color" | "isDone" | "collapsed">>
  ) => void;
  toggleLaneCollapsed: (laneId: string) => void;
  setAllLanesCollapsed: (collapsed: boolean) => void;
  reorderLanes: (orderedLaneIds: string[]) => void;
  deleteLane: (laneId: string) => void;

  // Task CRUD (optimistic + stateless Hono validation + rollback)
  createTask: (input: CreateTaskInput) => Promise<Task | null>;
  updateTask: (id: string, patch: UpdateTaskPatch) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  reorderTasks: (updates: ReorderItem[]) => Promise<boolean>;

  // Subtasks & Comments helpers (supports recursive deep subtasks)
  addSubtaskAt: (taskId: string, parentPath: string[], title: string) => Promise<boolean>;
  updateSubtaskAt: (taskId: string, path: string[], patch: Partial<Subtask>) => Promise<boolean>;
  toggleSubtaskAt: (taskId: string, path: string[]) => Promise<boolean>;
  deleteSubtaskAt: (taskId: string, path: string[]) => Promise<boolean>;
  addSubtaskCommentAt: (taskId: string, path: string[], content: string) => Promise<boolean>;
  deleteSubtaskCommentAt: (taskId: string, path: string[], commentId: string) => Promise<boolean>;
  addComment: (taskId: string, content: string) => Promise<boolean>;
  deleteComment: (taskId: string, commentId: string) => Promise<boolean>;

  // Portable JSON file operations & workspace resets
  exportBoardJson: () => void;
  importBoardFile: (file: File) => Promise<boolean>;
  loadSampleBoard: () => Promise<void>;
  resetBoard: () => void;
}

async function extractApiError(res: Response, fallback: string): Promise<string> {
  try {
    const json = (await res.json()) as Partial<ApiErrorEnvelope>;
    if (json?.error?.message) return json.error.message;
  } catch {
    // Non-JSON response body
  }
  return fallback;
}

function computeSafeNextTaskNumber(
  prefix: string,
  tasks: Task[],
  candidate: number
): number {
  let maxNumber = Math.max(0, candidate - 1);
  const upperPrefix = `${prefix.toUpperCase()}-`;

  const inspectId = (rawId: string | undefined) => {
    if (!rawId) return;
    const upper = rawId.toUpperCase();
    if (!upper.startsWith(upperPrefix)) return;
    const num = Number.parseInt(upper.slice(upperPrefix.length), 10);
    if (Number.isFinite(num) && num > maxNumber) {
      maxNumber = num;
    }
  };

  const walkSubtasks = (list: Subtask[] | undefined) => {
    if (!list) return;
    for (const sub of list) {
      inspectId(sub.key);
      walkSubtasks(sub.subtasks);
    }
  };

  for (const task of tasks) {
    inspectId(task.id);
    walkSubtasks(task.subtasks);
  }

  return maxNumber + 1;
}

function measureLocalStorageBytes(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

export const useKanbanStore = create<KanbanStore>()(
  persist(
    (set, get) => ({
      boardId: "board-default",
      name: "Kanban board",
      prefix: "KANB",
      nextTaskNumber: 1,
      activeAuthorId: DEFAULT_MEMBERS[1].id,
      lanes: [],
      members: DEFAULT_MEMBERS.map((member) => ({ ...member })),
      tasks: [],

      hasHydrated: false,
      isSyncing: false,
      selectedTaskId: null,
      subtaskPath: [],
      inspectorMode: "docked",
      searchQuery: "",
      assigneeFilter: "all",
      statusFilter: "all",
      quickFilter: "all",
      groupBy: "none",
      sortBy: "manual",
      hideEmptyLanes: false,
      expandedCardSubtasks: {},
      collapsedAssigneeGroups: {},
      isCommandOpen: false,
      isCreateDialogOpen: false,
      createDefaultStatus: DEFAULT_LANES[0].id,
      storageBytes: 0,
      toasts: [],

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      refreshStorageUsage: () => {
        set({ storageBytes: measureLocalStorageBytes() });
      },

      pushToast: (message, tone = "info") => {
        const existing = get().toasts.find(
          (t) => t.message === message && t.tone === tone
        );
        if (existing) {
          scheduleToastDismiss(existing.id, tone, get().dismissToast);
          return;
        }

        const id = createClientId("toast");
        const current = get().toasts;
        const evicted = current.slice(0, Math.max(0, current.length - (MAX_VISIBLE_TOASTS - 1)));
        for (const item of evicted) {
          clearToastTimer(item.id);
        }

        set({
          toasts: [...current.slice(-(MAX_VISIBLE_TOASTS - 1)), { id, tone, message }],
        });
        scheduleToastDismiss(id, tone, get().dismissToast);
      },

      dismissToast: (id) => {
        clearToastTimer(id);
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      },

      selectTask: (taskId) =>
        set((state) => ({
          selectedTaskId: taskId,
          subtaskPath: state.selectedTaskId === taskId ? state.subtaskPath : [],
          inspectorMode: taskId === null ? "docked" : state.inspectorMode,
        })),

      setSubtaskPath: (path) => set({ subtaskPath: path }),

      setInspectorMode: (mode) => set({ inspectorMode: mode }),

      toggleInspectorMode: () =>
        set((state) => ({
          inspectorMode: state.inspectorMode === "docked" ? "focus" : "docked",
        })),

      setSearchQuery: (query) => set({ searchQuery: query }),
      setAssigneeFilter: (assigneeId) => set({ assigneeFilter: assigneeId }),
      setStatusFilter: (status) => set({ statusFilter: status }),
      setQuickFilter: (quickFilter) => set({ quickFilter }),
      setGroupBy: (groupBy) => set({ groupBy }),
      setSortBy: (sortBy) => set({ sortBy }),
      setHideEmptyLanes: (hideEmptyLanes) => set({ hideEmptyLanes }),
      toggleHideEmptyLanes: () =>
        set((state) => ({ hideEmptyLanes: !state.hideEmptyLanes })),

      toggleCardSubtasksExpanded: (taskId) =>
        set((state) => ({
          expandedCardSubtasks: {
            ...state.expandedCardSubtasks,
            [taskId]: !state.expandedCardSubtasks[taskId],
          },
        })),

      setAllCardSubtasksExpanded: (expanded) =>
        set((state) => {
          const next: Record<string, boolean> = {};
          if (expanded) {
            for (const t of state.tasks) {
              if (t.subtasks.length > 0) next[t.id] = true;
            }
          }
          return { expandedCardSubtasks: next };
        }),

      toggleAssigneeGroupCollapsed: (groupKey) =>
        set((state) => ({
          collapsedAssigneeGroups: {
            ...state.collapsedAssigneeGroups,
            [groupKey]: !state.collapsedAssigneeGroups[groupKey],
          },
        })),

      clearFilters: () =>
        set({
          searchQuery: "",
          assigneeFilter: "all",
          statusFilter: "all",
          quickFilter: "all",
          hideEmptyLanes: false,
        }),

      setCommandOpen: (open) => set({ isCommandOpen: open }),

      openCreateDialog: (status) => {
        const fallbackLane = get().lanes[0]?.id ?? "todo";
        set({
          isCreateDialogOpen: true,
          createDefaultStatus: status ?? fallbackLane,
        });
      },

      closeCreateDialog: () => set({ isCreateDialogOpen: false }),

      renameBoard: (name) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        set({ name: trimmed.slice(0, 80) });
      },

      setActiveAuthorId: (memberId) => set({ activeAuthorId: memberId }),

      addMember: (name, handle) => {
        const trimmedName = name.trim();
        if (!trimmedName) return null;
        const cleanHandle = (handle?.trim() || trimmedName.split(/\s+/)[0] || "member").replace(
          /[^A-Za-z0-9_.-]/g,
          ""
        );
        if (!cleanHandle) return null;

        const existing = get().members.find(
          (m) => m.handle.toLowerCase() === cleanHandle.toLowerCase()
        );
        if (existing) {
          get().pushToast(`Handle @${cleanHandle} already exists in this board.`, "error");
          return null;
        }

        const member: Member = {
          id: createClientId("member"),
          name: trimmedName.slice(0, 80),
          handle: cleanHandle.slice(0, 32),
          initials: deriveInitials(trimmedName),
        };
        set((state) => ({
          members: [...state.members, member],
        }));
        return member;
      },

      addLane: (label, color = "cobalt", isDone = false) => {
        const trimmed = label.trim();
        if (!trimmed) {
          get().pushToast("Category name cannot be empty.", "error");
          return null;
        }
        const currentLanes = get().lanes;
        if (currentLanes.length >= 30) {
          get().pushToast("Maximum of 30 categories reached.", "error");
          return null;
        }

        const baseSlug = slugify(trimmed).replace(/-/g, "_").slice(0, 28) || "category";
        let candidateId = baseSlug;
        let suffix = 2;
        while (currentLanes.some((l) => l.id === candidateId)) {
          candidateId = `${baseSlug}_${suffix}`;
          suffix += 1;
        }

        const nextOrder =
          currentLanes.length > 0
            ? Math.max(...currentLanes.map((l) => l.order)) + 1
            : 0;

        const newLane: Lane = {
          id: candidateId,
          label: trimmed.slice(0, 48),
          color,
          isDone,
          collapsed: false,
          order: nextOrder,
        };

        set({ lanes: [...currentLanes, newLane] });
        get().refreshStorageUsage();
        return newLane;
      },

      addLaneAt: (referenceLaneId, position, label = "Untitled section") => {
        const currentLanes = [...get().lanes].sort((a, b) => a.order - b.order);
        if (currentLanes.length >= 30) {
          get().pushToast("Maximum of 30 sections reached.", "error");
          return null;
        }

        const trimmed = label.trim() || "Untitled section";
        const baseSlug = slugify(trimmed).replace(/-/g, "_").slice(0, 28) || "section";
        let candidateId = baseSlug;
        let suffix = 2;
        while (currentLanes.some((l) => l.id === candidateId)) {
          candidateId = `${baseSlug}_${suffix}`;
          suffix += 1;
        }

        const refIndex = currentLanes.findIndex((l) => l.id === referenceLaneId);
        const insertIndex =
          refIndex === -1
            ? currentLanes.length
            : position === "left"
              ? refIndex
              : refIndex + 1;

        const newLane: Lane = {
          id: candidateId,
          label: trimmed.slice(0, 48),
          color: "muted",
          isDone: false,
          collapsed: false,
          order: insertIndex,
        };

        const nextLanes = [...currentLanes];
        nextLanes.splice(insertIndex, 0, newLane);
        const reindexed = nextLanes.map((l, idx) => ({ ...l, order: idx }));

        set({ lanes: reindexed });
        get().refreshStorageUsage();
        return newLane;
      },

      restoreDefaultLanes: () => {
        if (get().lanes.length > 0) return;
        set({
          lanes: DEFAULT_LANES.map((lane) => ({ ...lane })),
        });
        get().refreshStorageUsage();
      },

      updateLane: (laneId, patch) => {
        set((state) => ({
          lanes: state.lanes.map((lane) => {
            if (lane.id !== laneId) return lane;
            return {
              ...lane,
              ...(patch.label !== undefined && patch.label.trim()
                ? { label: patch.label.trim().slice(0, 48) }
                : {}),
              ...(patch.color !== undefined ? { color: patch.color } : {}),
              ...(patch.isDone !== undefined ? { isDone: patch.isDone } : {}),
              ...(patch.collapsed !== undefined ? { collapsed: patch.collapsed } : {}),
            };
          }),
        }));
        get().refreshStorageUsage();
      },

      toggleLaneCollapsed: (laneId) => {
        set((state) => ({
          lanes: state.lanes.map((lane) =>
            lane.id === laneId ? { ...lane, collapsed: !lane.collapsed } : lane
          ),
        }));
        get().refreshStorageUsage();
      },

      setAllLanesCollapsed: (collapsed) => {
        set((state) => ({
          lanes: state.lanes.map((lane) => ({ ...lane, collapsed })),
        }));
        get().refreshStorageUsage();
      },

      reorderLanes: (orderedLaneIds) => {
        const currentLanes = get().lanes;
        const laneMap = new Map(currentLanes.map((l) => [l.id, l]));
        const reordered: Lane[] = [];
        for (const id of orderedLaneIds) {
          const found = laneMap.get(id);
          if (found) reordered.push(found);
        }
        for (const lane of currentLanes) {
          if (!orderedLaneIds.includes(lane.id)) reordered.push(lane);
        }
        set({
          lanes: reordered.map((lane, idx) => ({ ...lane, order: idx })),
        });
        get().refreshStorageUsage();
      },

      deleteLane: (laneId) => {
        const state = get();
        const targetLane = state.lanes.find((l) => l.id === laneId);
        if (!targetLane) return;

        const remainingLanes = state.lanes
          .filter((l) => l.id !== laneId)
          .map((l, idx) => ({ ...l, order: idx }));

        if (remainingLanes.length === 0) {
          const removedIds = new Set(
            state.tasks.filter((t) => t.status === laneId).map((t) => t.id)
          );
          const remainingTasks = state.tasks
            .filter((t) => t.status !== laneId)
            .map((t) => ({
              ...t,
              dependsOn: t.dependsOn.filter((depId) => !removedIds.has(depId)),
            }));
          const clearSelected =
            state.selectedTaskId !== null && removedIds.has(state.selectedTaskId);

          set({
            lanes: [],
            tasks: remainingTasks,
            selectedTaskId: clearSelected ? null : state.selectedTaskId,
            subtaskPath: clearSelected ? [] : state.subtaskPath,
            statusFilter: "all",
          });
          get().refreshStorageUsage();
          return;
        }

        const fallbackLaneId = remainingLanes[0].id;
        const movedCount = state.tasks.filter((t) => t.status === laneId).length;

        const existingInFallback = state.tasks.filter((t) => t.status === fallbackLaneId);
        let nextOrder =
          existingInFallback.length > 0
            ? Math.max(...existingInFallback.map((t) => t.order)) + 1
            : 0;

        const nextTasks = state.tasks.map((t) => {
          if (t.status !== laneId) return t;
          const updated = { ...t, status: fallbackLaneId, order: nextOrder };
          nextOrder += 1;
          return updated;
        });

        set({
          lanes: remainingLanes,
          tasks: nextTasks,
          statusFilter: state.statusFilter === laneId ? "all" : state.statusFilter,
        });
        get().refreshStorageUsage();
        if (movedCount > 0) {
          get().pushToast(
            `Moved ${movedCount} task${movedCount === 1 ? "" : "s"} from "${targetLane.label}" to "${remainingLanes[0].label}"`,
            "info"
          );
        }
      },

      createTask: async (input) => {
        const title = input.title.trim();
        if (!title) {
          get().pushToast("Task title cannot be empty.", "error");
          return null;
        }

        const prevTasks = get().tasks;
        const safeNumber = computeSafeNextTaskNumber(
          get().prefix,
          prevTasks,
          get().nextTaskNumber
        );
        const fallbackLane = get().lanes[0]?.id ?? "todo";
        const status = input.status ?? fallbackLane;
        const laneTasks = prevTasks.filter((t) => t.status === status);
        const nextOrder =
          laneTasks.length > 0 ? Math.max(...laneTasks.map((t) => t.order)) + 1 : 0;

        const taskId = `${get().prefix}-${safeNumber}`;
        const now = new Date().toISOString();

        const optimisticTask: Task = {
          id: taskId,
          title,
          status,
          order: nextOrder,
          assigneeId: input.assigneeId ?? null,
          dueDate: input.dueDate ?? null,
          storyPoints: input.storyPoints ?? null,
          dependsOn: Array.from(new Set(input.dependsOn ?? [])),
          description: input.description ?? EMPTY_TIPTAP_DOC,
          subtasks: [],
          comments: [],
          createdAt: now,
          updatedAt: now,
        };

        set({
          tasks: [...prevTasks, optimisticTask],
          nextTaskNumber: safeNumber + 1,
        });

        try {
          const res = await fetch("/api/tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: taskId,
              prefix: get().prefix,
              nextTaskNumber: safeNumber,
              title,
              status,
              order: nextOrder,
              assigneeId: optimisticTask.assigneeId,
              dueDate: optimisticTask.dueDate,
              storyPoints: optimisticTask.storyPoints,
              dependsOn: optimisticTask.dependsOn,
              description: optimisticTask.description,
              subtasks: [],
              comments: [],
              dependencyGraph: prevTasks.map((t) => ({ id: t.id, dependsOn: t.dependsOn })),
            }),
          });

          if (!res.ok) {
            const msg = await extractApiError(res, "Could not create task.");
            set((state) => ({
              tasks: state.tasks.filter((t) => t.id !== taskId),
            }));
            get().pushToast(msg, "error");
            return null;
          }

          const json = (await res.json()) as ApiSuccessEnvelope<Task>;
          set((state) => ({
            tasks: state.tasks.map((t) => (t.id === taskId ? json.data : t)),
          }));
          get().refreshStorageUsage();
          return json.data;
        } catch {
          set((state) => ({
            tasks: state.tasks.filter((t) => t.id !== taskId),
          }));
          get().pushToast("Network error while validating task. Change reverted.", "error");
          return null;
        }
      },

      updateTask: async (id, patch) => {
        const prevTasks = get().tasks;
        const current = prevTasks.find((t) => t.id === id);
        if (!current) return false;

        const patchedKeys = Object.keys(patch) as Array<keyof UpdateTaskPatch>;
        const now = new Date().toISOString();
        const optimisticTask: Task = {
          ...current,
          ...patch,
          title: patch.title !== undefined ? patch.title.trim() : current.title,
          dependsOn:
            patch.dependsOn !== undefined
              ? Array.from(new Set(patch.dependsOn))
              : current.dependsOn,
          updatedAt: now,
        };

        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === id ? optimisticTask : t)),
        }));

        const rollbackPatchedFields = () => {
          set((state) => ({
            tasks: state.tasks.map((t) => {
              if (t.id !== id) return t;
              const reverted = { ...t };
              for (const key of patchedKeys) {
                (reverted as Record<string, unknown>)[key] = current[key];
              }
              return reverted;
            }),
          }));
        };

        try {
          const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...patch,
              currentTask: current,
              dependencyGraph: prevTasks.map((t) => ({ id: t.id, dependsOn: t.dependsOn })),
            }),
          });

          if (!res.ok) {
            const msg = await extractApiError(res, "Could not update task.");
            rollbackPatchedFields();
            get().pushToast(msg, "error");
            return false;
          }

          const json = (await res.json()) as ApiSuccessEnvelope<Task>;
          // Merge only patched fields + server timestamps onto the latest task state
          // so concurrent edits to other fields are never overwritten by stale responses.
          set((state) => ({
            tasks: state.tasks.map((t) => {
              if (t.id !== id) return t;
              const merged = { ...t, updatedAt: json.data.updatedAt };
              for (const key of patchedKeys) {
                (merged as Record<string, unknown>)[key] = json.data[key];
              }
              return merged;
            }),
          }));
          get().refreshStorageUsage();
          return true;
        } catch {
          rollbackPatchedFields();
          get().pushToast("Network error while saving task. Change reverted.", "error");
          return false;
        }
      },

      deleteTask: async (id) => {
        const prevTasks = get().tasks;
        const prevSelected = get().selectedTaskId;

        set({
          tasks: prevTasks
            .filter((t) => t.id !== id)
            .map((t) =>
              t.dependsOn.includes(id)
                ? { ...t, dependsOn: t.dependsOn.filter((dep) => dep !== id) }
                : t
            ),
          selectedTaskId: prevSelected === id ? null : prevSelected,
        });

        try {
          const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
            method: "DELETE",
          });

          if (!res.ok) {
            const msg = await extractApiError(res, "Could not delete task.");
            set({ tasks: prevTasks, selectedTaskId: prevSelected });
            get().pushToast(msg, "error");
            return false;
          }

          get().refreshStorageUsage();
          return true;
        } catch {
          set({ tasks: prevTasks, selectedTaskId: prevSelected });
          get().pushToast("Network error while deleting task. Change reverted.", "error");
          return false;
        }
      },

      reorderTasks: async (updates) => {
        if (updates.length === 0) return true;
        const prevTasks = get().tasks;
        const updateMap = new Map(updates.map((u) => [u.id, u]));
        const now = new Date().toISOString();

        set({
          tasks: prevTasks.map((t) => {
            const change = updateMap.get(t.id);
            if (!change) return t;
            return {
              ...t,
              status: change.status,
              order: change.order,
              updatedAt: now,
            };
          }),
        });

        try {
          const res = await fetch("/api/tasks/reorder", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ updates }),
          });

          if (!res.ok) {
            const msg = await extractApiError(res, "Could not reorder tasks.");
            set({ tasks: prevTasks });
            get().pushToast(msg, "error");
            return false;
          }

          get().refreshStorageUsage();
          return true;
        } catch {
          set({ tasks: prevTasks });
          get().pushToast("Network error while reordering tasks. Board restored.", "error");
          return false;
        }
      },

      addSubtaskAt: async (taskId, parentPath, title) => {
        const trimmed = title.trim();
        if (!trimmed) return false;
        const state = get();
        const task = state.tasks.find((t) => t.id === taskId);
        if (!task) return false;

        const now = new Date().toISOString();
        const safeNum = computeSafeNextTaskNumber(
          state.prefix,
          state.tasks,
          state.nextTaskNumber
        );
        const newSubtask: Subtask = {
          id: createClientId("sub"),
          key: `${state.prefix}-${safeNum}`,
          title: trimmed,
          completed: false,
          assigneeId: null,
          dueDate: null,
          storyPoints: null,
          dependsOn: [],
          description: EMPTY_TIPTAP_DOC,
          comments: [],
          subtasks: [],
          createdAt: now,
          updatedAt: now,
        };

        set({ nextTaskNumber: safeNum + 1 });
        const nextTree = addSubtaskAtPath(task.subtasks, parentPath, newSubtask);
        const ok = await get().updateTask(taskId, { subtasks: nextTree });
        if (!ok && get().nextTaskNumber === safeNum + 1) {
          set({ nextTaskNumber: safeNum });
        }
        return ok;
      },

      updateSubtaskAt: async (taskId, path, patch) => {
        const task = get().tasks.find((t) => t.id === taskId);
        if (!task || path.length === 0) return false;

        const now = new Date().toISOString();
        const nextTree = updateSubtaskAtPath(task.subtasks, path, (sub) => ({
          ...sub,
          ...patch,
          title: patch.title !== undefined ? patch.title.trim() || sub.title : sub.title,
          updatedAt: now,
        }));

        return get().updateTask(taskId, { subtasks: nextTree });
      },

      toggleSubtaskAt: async (taskId, path) => {
        const task = get().tasks.find((t) => t.id === taskId);
        if (!task || path.length === 0) return false;

        const now = new Date().toISOString();
        const nextTree = updateSubtaskAtPath(task.subtasks, path, (sub) => ({
          ...sub,
          completed: !sub.completed,
          updatedAt: now,
        }));

        return get().updateTask(taskId, { subtasks: nextTree });
      },

      deleteSubtaskAt: async (taskId, path) => {
        const state = get();
        const task = state.tasks.find((t) => t.id === taskId);
        if (!task || path.length === 0) return false;

        const nextTree = deleteSubtaskAtPath(task.subtasks, path);
        const isCurrentlyInsideDeleted =
          state.selectedTaskId === taskId &&
          path.every((seg, idx) => state.subtaskPath[idx] === seg);

        if (isCurrentlyInsideDeleted) {
          set({ subtaskPath: path.slice(0, -1) });
        }

        return get().updateTask(taskId, { subtasks: nextTree });
      },

      addSubtaskCommentAt: async (taskId, path, content) => {
        const trimmed = content.trim();
        if (!trimmed) return false;
        const state = get();
        const task = state.tasks.find((t) => t.id === taskId);
        if (!task || path.length === 0) return false;

        const target = findSubtaskByPath(task.subtasks, path);
        if (!target) return false;

        const mentions = extractMentions(trimmed, state.members);
        const newComment = {
          id: createClientId("cmt"),
          authorId: state.activeAuthorId,
          content: trimmed,
          mentions,
          createdAt: new Date().toISOString(),
        };

        return get().updateSubtaskAt(taskId, path, {
          comments: [...(target.comments ?? []), newComment],
        });
      },

      deleteSubtaskCommentAt: async (taskId, path, commentId) => {
        const task = get().tasks.find((t) => t.id === taskId);
        if (!task || path.length === 0) return false;
        const target = findSubtaskByPath(task.subtasks, path);
        if (!target) return false;

        return get().updateSubtaskAt(taskId, path, {
          comments: (target.comments ?? []).filter((c) => c.id !== commentId),
        });
      },

      addComment: async (taskId, content) => {
        const trimmed = content.trim();
        if (!trimmed) return false;
        const task = get().tasks.find((t) => t.id === taskId);
        if (!task) return false;

        const mentions = extractMentions(trimmed, get().members);
        const newComment = {
          id: createClientId("cmt"),
          authorId: get().activeAuthorId,
          content: trimmed,
          mentions,
          createdAt: new Date().toISOString(),
        };

        return get().updateTask(taskId, {
          comments: [...task.comments, newComment],
        });
      },

      deleteComment: async (taskId, commentId) => {
        const task = get().tasks.find((t) => t.id === taskId);
        if (!task) return false;

        return get().updateTask(taskId, {
          comments: task.comments.filter((c) => c.id !== commentId),
        });
      },

      exportBoardJson: () => {
        const state = get();
        const doc: BoardDocument = {
          schemaVersion: 1,
          boardId: state.boardId,
          name: state.name,
          prefix: state.prefix,
          nextTaskNumber: state.nextTaskNumber,
          activeAuthorId: state.activeAuthorId,
          lanes: state.lanes,
          members: state.members,
          tasks: state.tasks,
          exportedAt: new Date().toISOString(),
        };

        const blob = new Blob([JSON.stringify(doc, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        const dateStamp = new Date().toISOString().slice(0, 10);
        anchor.href = url;
        anchor.download = `${slugify(state.name)}-${dateStamp}.json`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);

        get().pushToast("Saved board to JSON file", "success");
      },

      importBoardFile: async (file) => {
        let rawText: string;
        try {
          rawText = await file.text();
        } catch {
          get().pushToast("Could not read file. Select a readable .json file.", "error");
          return false;
        }

        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(rawText);
        } catch {
          get().pushToast(
            "Could not import file: invalid JSON syntax. Check for trailing commas or truncated text.",
            "error"
          );
          return false;
        }

        set({ isSyncing: true });
        try {
          const res = await fetch("/api/boards/validate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsedJson),
          });

          if (!res.ok) {
            const msg = await extractApiError(
              res,
              "Could not import file: schema validation failed."
            );
            set({ isSyncing: false });
            get().pushToast(msg, "error");
            return false;
          }

          const json = (await res.json()) as ApiSuccessEnvelope<BoardDocument>;
          const board = json.data;
          set({
            boardId: board.boardId,
            name: board.name,
            prefix: board.prefix,
            nextTaskNumber: computeSafeNextTaskNumber(
              board.prefix,
              board.tasks,
              board.nextTaskNumber
            ),
            activeAuthorId: board.activeAuthorId,
            lanes: board.lanes,
            members: board.members,
            tasks: board.tasks,
            selectedTaskId: null,
            subtaskPath: [],
            statusFilter: "all",
            isSyncing: false,
          });
          get().refreshStorageUsage();
          get().pushToast(`Opened "${board.name}" (${board.tasks.length} tasks)`, "success");
          return true;
        } catch {
          set({ isSyncing: false });
          get().pushToast(
            "Could not validate file against API. Ensure the local server is running.",
            "error"
          );
          return false;
        }
      },

      loadSampleBoard: async () => {
        set({ isSyncing: true });
        try {
          const res = await fetch("/api/tasks?seed=sample");
          if (!res.ok) {
            throw new Error(await extractApiError(res, "Could not load sample tasks."));
          }
          const json = (await res.json()) as ApiSuccessEnvelope<BoardDocument>;
          const board = json.data;
          set({
            boardId: board.boardId,
            name: board.name,
            prefix: board.prefix,
            nextTaskNumber: computeSafeNextTaskNumber(
              board.prefix,
              board.tasks,
              board.nextTaskNumber
            ),
            activeAuthorId: board.activeAuthorId,
            lanes: board.lanes,
            members: board.members,
            tasks: board.tasks,
            selectedTaskId: null,
            searchQuery: "",
            assigneeFilter: "all",
            statusFilter: "all",
            isSyncing: false,
          });
          get().refreshStorageUsage();
          get().pushToast(`Loaded sample board (${board.tasks.length} tasks)`, "success");
        } catch (err) {
          set({ isSyncing: false });
          get().pushToast(
            err instanceof Error ? err.message : "Could not load sample tasks.",
            "error"
          );
        }
      },

      resetBoard: () => {
        set({
          boardId: "board-default",
          name: "Kanban board",
          prefix: "KANB",
          nextTaskNumber: 1,
          lanes: [],
          tasks: [],
          selectedTaskId: null,
          subtaskPath: [],
          searchQuery: "",
          assigneeFilter: "all",
          statusFilter: "all",
          quickFilter: "all",
          hideEmptyLanes: false,
        });
        get().refreshStorageUsage();
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): KanbanPersistedState => ({
        boardId: state.boardId,
        name: state.name,
        prefix: state.prefix,
        nextTaskNumber: state.nextTaskNumber,
        activeAuthorId: state.activeAuthorId,
        lanes: state.lanes,
        members: state.members,
        tasks: state.tasks,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
        state?.refreshStorageUsage();
      },
    }
  )
);

export function useHasHydrated(): boolean {
  return useKanbanStore((s) => s.hasHydrated);
}

/**
 * Synchronizes localStorage mutations cleanly across multiple open browser tabs.
 */
export function useCrossTabSync(): void {
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || event.storageArea !== window.localStorage) return;
      void useKanbanStore.persist.rehydrate();
      useKanbanStore.getState().refreshStorageUsage();
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);
}
