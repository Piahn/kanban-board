import { Hono } from "hono";
import { handle } from "hono/vercel";
import { Task, CreateTaskInput, UpdateTaskInput } from "@/types/task";

export const runtime = "nodejs";

const app = new Hono().basePath("/api");

// Global in-memory task database
let tasks: Task[] = [
  {
    id: "task-1",
    title: "Riset Desain UI/UX Neumorphism",
    description: "Eksplorasi palet warna soft shadow dan elevation curves untuk komponen antarmuka papan kanban.",
    status: "todo",
    priority: "high",
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    id: "task-2",
    title: "Integrasi API Hono dengan Zustand Store",
    description: "Hubungkan action fetch, create, update, dan delete dari state manager ke endpoint /api/tasks.",
    status: "in_progress",
    priority: "medium",
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: "task-3",
    title: "Implementasi Drag & Drop Kanban Card",
    description: "Tambahkan interaksi perpindahan task antar kolom dengan feedback bayangan neumorphic yang halus.",
    status: "in_progress",
    priority: "high",
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 1).toISOString(),
  },
  {
    id: "task-4",
    title: "Validasi Hydration & TypeScript Build",
    description: "Pastikan tidak ada mismatch SSR/CSR dan semua tipe data terdefinisi secara ketat tanpa peringatan.",
    status: "done",
    priority: "low",
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    id: "task-5",
    title: "Setup Proyek Next.js & Tailwind CSS",
    description: "Inisialisasi App Router, konfigurasi Tailwind tema neumorphic dengan dual light-dark shadow.",
    status: "done",
    priority: "medium",
    createdAt: new Date(Date.now() - 3600000 * 72).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 30).toISOString(),
  },
];

// GET /api/tasks
app.get("/tasks", (c) => {
  return c.json({ success: true, data: tasks }, 200);
});

// POST /api/tasks -> Returns 201 Created
app.post("/tasks", async (c) => {
  try {
    const body = await c.req.json<CreateTaskInput>();
    if (!body.title || !body.title.trim()) {
      return c.json({ success: false, message: "Judul task wajib diisi" }, 400);
    }

    const newTask: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: body.title.trim(),
      description: body.description ? body.description.trim() : "",
      status: body.status || "todo",
      priority: body.priority || "medium",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    tasks.unshift(newTask);
    return c.json({ success: true, data: newTask }, 201);
  } catch {
    return c.json({ success: false, message: "Payload tidak valid" }, 400);
  }
});

// GET /api/tasks/:id
app.get("/tasks/:id", (c) => {
  const id = c.req.param("id");
  const task = tasks.find((t) => t.id === id);
  if (!task) {
    return c.json({ success: false, message: "Task tidak ditemukan" }, 404);
  }
  return c.json({ success: true, data: task }, 200);
});

// PUT /api/tasks/:id -> Returns 200 OK
app.put("/tasks/:id", async (c) => {
  const id = c.req.param("id");
  try {
    const body = await c.req.json<UpdateTaskInput>();
    const index = tasks.findIndex((t) => t.id === id);

    if (index === -1) {
      return c.json({ success: false, message: "Task tidak ditemukan" }, 404);
    }

    tasks[index] = {
      ...tasks[index],
      ...(body.title !== undefined && { title: body.title.trim() }),
      ...(body.description !== undefined && { description: body.description.trim() }),
      ...(body.status !== undefined && { status: body.status }),
      ...(body.priority !== undefined && { priority: body.priority }),
      updatedAt: new Date().toISOString(),
    };

    return c.json({ success: true, data: tasks[index] }, 200);
  } catch {
    return c.json({ success: false, message: "Payload tidak valid" }, 400);
  }
});

// PATCH /api/tasks/:id -> Returns 200 OK
app.patch("/tasks/:id", async (c) => {
  const id = c.req.param("id");
  try {
    const body = await c.req.json<UpdateTaskInput>();
    const index = tasks.findIndex((t) => t.id === id);

    if (index === -1) {
      return c.json({ success: false, message: "Task tidak ditemukan" }, 404);
    }

    tasks[index] = {
      ...tasks[index],
      ...(body.title !== undefined && { title: body.title.trim() }),
      ...(body.description !== undefined && { description: body.description.trim() }),
      ...(body.status !== undefined && { status: body.status }),
      ...(body.priority !== undefined && { priority: body.priority }),
      updatedAt: new Date().toISOString(),
    };

    return c.json({ success: true, data: tasks[index] }, 200);
  } catch {
    return c.json({ success: false, message: "Payload tidak valid" }, 400);
  }
});

// DELETE /api/tasks/:id -> Returns 200 OK
app.delete("/tasks/:id", (c) => {
  const id = c.req.param("id");
  const index = tasks.findIndex((t) => t.id === id);

  if (index === -1) {
    return c.json({ success: false, message: "Task tidak ditemukan" }, 404);
  }

  const deleted = tasks[index];
  tasks = tasks.filter((t) => t.id !== id);

  return c.json({ success: true, data: deleted }, 200);
});

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);
