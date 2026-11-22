import { Hono } from "hono";

const app = new Hono().basePath("/api");

let tasks = [
  {
    id: "task-1",
    title: "Riset Desain UI/UX Neumorphism",
    description: "Eksplorasi palet warna soft shadow dan elevation curves.",
    status: "todo",
    priority: "high",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// GET /api/tasks
app.get("/tasks", (c) => {
  return c.json({ success: true, data: tasks }, 200);
});

// POST /api/tasks
app.post("/tasks", async (c) => {
  const body = await c.req.json();
  if (!body.title?.trim()) {
    return c.json({ success: false, message: "Judul task wajib diisi" }, 400);
  }

  const newTask = {
    id: `task-${Date.now()}`,
    title: body.title.trim(),
    description: body.description?.trim() || "",
    status: body.status || "todo",
    priority: body.priority || "medium",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  tasks.unshift(newTask);
  return c.json({ success: true, data: newTask }, 201);
});

// PATCH /api/tasks/:id
app.patch("/tasks/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();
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
});

// DELETE /api/tasks/:id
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

// RUN VERIFICATION TESTS
async function runTests() {
  console.log("=========================================");
  console.log("  VERIFIKASI CRUD HONO ENDPOINT");
  console.log("=========================================\n");

  // 1. GET /api/tasks
  const getRes = await app.request("/api/tasks");
  console.log("1. GET /api/tasks -> Status:", getRes.status, `(Expected: 200)`);
  const getData = await getRes.json();
  console.log("   Data count:", getData.data.length);
  if (getRes.status !== 200) throw new Error("GET failed");

  // 2. POST /api/tasks
  const postRes = await app.request("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: "Task Uji Coba Hono",
      description: "Memastikan POST menghasilkan HTTP 201",
      status: "in_progress",
      priority: "high",
    }),
  });
  console.log("\n2. POST /api/tasks -> Status:", postRes.status, `(Expected: 201)`);
  const postData = await postRes.json();
  const createdId = postData.data.id;
  console.log("   Created Task ID:", createdId);
  if (postRes.status !== 201) throw new Error("POST failed");

  // 3. PATCH /api/tasks/:id
  const patchRes = await app.request(`/api/tasks/${createdId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status: "done",
      title: "Task Uji Coba Selesai",
    }),
  });
  console.log("\n3. PATCH /api/tasks/:id -> Status:", patchRes.status, `(Expected: 200)`);
  const patchData = await patchRes.json();
  console.log("   Updated Status:", patchData.data.status);
  if (patchRes.status !== 200) throw new Error("PATCH failed");

  // 4. DELETE /api/tasks/:id
  const deleteRes = await app.request(`/api/tasks/${createdId}`, {
    method: "DELETE",
  });
  console.log("\n4. DELETE /api/tasks/:id -> Status:", deleteRes.status, `(Expected: 200)`);
  if (deleteRes.status !== 200) throw new Error("DELETE failed");

  console.log("\n=========================================");
  console.log("  SEMUA OPERASI CRUD HONO LOLOS VALIDASI!");
  console.log("  HTTP 200 & 201 TERTAMPIL DENGAN SEMPURNA.");
  console.log("=========================================");
}

runTests();
