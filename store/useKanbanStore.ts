import { create } from "zustand";
import { Task, TaskStatus, CreateTaskInput, UpdateTaskInput } from "@/types/task";

interface KanbanState {
  tasks: Task[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  priorityFilter: string;

  // Actions
  setSearchQuery: (query: string) => void;
  setPriorityFilter: (priority: string) => void;
  fetchTasks: () => Promise<void>;
  addTask: (input: CreateTaskInput) => Promise<boolean>;
  updateTask: (id: string, input: UpdateTaskInput) => Promise<boolean>;
  moveTask: (id: string, newStatus: TaskStatus) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
}

export const useKanbanStore = create<KanbanState>((set, get) => ({
  tasks: [],
  isLoading: false,
  error: null,
  searchQuery: "",
  priorityFilter: "all",

  setSearchQuery: (query: string) => set({ searchQuery: query }),
  setPriorityFilter: (priority: string) => set({ priorityFilter: priority }),

  fetchTasks: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/tasks");
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        set({ tasks: json.data, isLoading: false });
      } else {
        throw new Error(json.message || "Gagal memuat daftar task");
      }
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Terjadi kesalahan koneksi",
        isLoading: false,
      });
    }
  },

  addTask: async (input: CreateTaskInput) => {
    set({ error: null });
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();

      if (json.success && json.data) {
        set((state) => ({
          tasks: [json.data, ...state.tasks],
        }));
        return true;
      }
      return false;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Gagal menambahkan task",
      });
      return false;
    }
  },

  updateTask: async (id: string, input: UpdateTaskInput) => {
    set({ error: null });
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();

      if (json.success && json.data) {
        set((state) => ({
          tasks: state.tasks.map((task) => (task.id === id ? json.data : task)),
        }));
        return true;
      }
      return false;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Gagal mengupdate task",
      });
      return false;
    }
  },

  moveTask: async (id: string, newStatus: TaskStatus) => {
    // Optimistic update for buttery smooth UI feel
    const previousTasks = get().tasks;
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, status: newStatus, updatedAt: new Date().toISOString() } : t
      ),
    }));

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();

      if (json.success && json.data) {
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === id ? json.data : t)),
        }));
        return true;
      } else {
        // Rollback on non-success
        set({ tasks: previousTasks });
        return false;
      }
    } catch (err) {
      set({
        tasks: previousTasks,
        error: err instanceof Error ? err.message : "Gagal memindahkan task",
      });
      return false;
    }
  },

  deleteTask: async (id: string) => {
    set({ error: null });
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();

      if (json.success) {
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        }));
        return true;
      }
      return false;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Gagal menghapus task",
      });
      return false;
    }
  },
}));
