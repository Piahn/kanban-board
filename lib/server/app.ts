import { Hono } from "hono";
import {
  CreateTaskPayloadSchema,
  ReorderTasksPayloadSchema,
  TaskIdSchema,
  UpdateTaskPayloadSchema,
} from "@/lib/schemas/board";
import { getTaskRepository, RepositoryValidationError } from "@/lib/server/repository";

export function createKanbanApi() {
  const app = new Hono().basePath("/api");
  const repo = getTaskRepository();

  const errorResponse = (code: string, message: string, details?: unknown) => ({
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  });

  // GET /api/tasks -> Returns empty default board (or ?seed=sample for optional demo tasks)
  app.get("/tasks", async (c) => {
    const mode = c.req.query("seed") === "sample" ? "sample" : "empty";
    const board = await repo.getSeedBoard(mode);
    return c.json({ data: board }, 200);
  });

  // POST /api/tasks/reorder -> Validates batch drag-and-drop updates
  app.post("/tasks/reorder", async (c) => {
    let raw: unknown;
    try {
      raw = await c.req.json();
    } catch {
      return c.json(
        errorResponse("INVALID_JSON", "Request body must be valid JSON."),
        400
      );
    }

    const parsed = ReorderTasksPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json(
        errorResponse(
          "VALIDATION_ERROR",
          parsed.error.issues[0]?.message ?? "Invalid reorder payload.",
          parsed.error.flatten()
        ),
        422
      );
    }

    try {
      const result = await repo.reorderTasks(parsed.data);
      return c.json({ data: result }, 200);
    } catch (err) {
      if (err instanceof RepositoryValidationError) {
        return c.json(errorResponse(err.code, err.message, err.details), err.status);
      }
      return c.json(errorResponse("INTERNAL_ERROR", "Unable to process reorder request."), 500);
    }
  });

  // POST /api/tasks -> Validates & normalizes new task (returns 201)
  app.post("/tasks", async (c) => {
    let raw: unknown;
    try {
      raw = await c.req.json();
    } catch {
      return c.json(
        errorResponse("INVALID_JSON", "Request body must be valid JSON."),
        400
      );
    }

    const parsed = CreateTaskPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json(
        errorResponse(
          "VALIDATION_ERROR",
          parsed.error.issues[0]?.message ?? "Invalid task payload.",
          parsed.error.flatten()
        ),
        422
      );
    }

    try {
      const task = await repo.createTask(parsed.data);
      return c.json({ data: task }, 201);
    } catch (err) {
      if (err instanceof RepositoryValidationError) {
        return c.json(errorResponse(err.code, err.message, err.details), err.status);
      }
      return c.json(errorResponse("INTERNAL_ERROR", "Unable to create task."), 500);
    }
  });

  // PATCH /api/tasks/:id -> Validates partial task update + acyclic dependencies
  app.patch("/tasks/:id", async (c) => {
    const idCheck = TaskIdSchema.safeParse(c.req.param("id"));
    if (!idCheck.success) {
      return c.json(
        errorResponse("INVALID_TASK_ID", idCheck.error.issues[0]?.message ?? "Invalid task ID."),
        400
      );
    }

    let raw: unknown;
    try {
      raw = await c.req.json();
    } catch {
      return c.json(
        errorResponse("INVALID_JSON", "Request body must be valid JSON."),
        400
      );
    }

    const parsed = UpdateTaskPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json(
        errorResponse(
          "VALIDATION_ERROR",
          parsed.error.issues[0]?.message ?? "Invalid update payload.",
          parsed.error.flatten()
        ),
        422
      );
    }

    try {
      const updated = await repo.updateTask(idCheck.data, parsed.data);
      return c.json({ data: updated }, 200);
    } catch (err) {
      if (err instanceof RepositoryValidationError) {
        return c.json(errorResponse(err.code, err.message, err.details), err.status);
      }
      return c.json(errorResponse("INTERNAL_ERROR", "Unable to update task."), 500);
    }
  });

  // DELETE /api/tasks/:id -> Validates task ID and returns deletion receipt
  app.delete("/tasks/:id", async (c) => {
    const idCheck = TaskIdSchema.safeParse(c.req.param("id"));
    if (!idCheck.success) {
      return c.json(
        errorResponse("INVALID_TASK_ID", idCheck.error.issues[0]?.message ?? "Invalid task ID."),
        400
      );
    }

    const receipt = await repo.deleteTask(idCheck.data);
    return c.json({ data: receipt }, 200);
  });

  // POST /api/boards/validate -> Strict schema + custom lanes + dependency graph validation
  app.post("/boards/validate", async (c) => {
    let raw: unknown;
    try {
      raw = await c.req.json();
    } catch {
      return c.json(
        errorResponse(
          "INVALID_JSON",
          "Could not import file: JSON syntax is invalid. Check for trailing commas or truncated text."
        ),
        400
      );
    }

    try {
      const validated = await repo.validateBoard(raw);
      return c.json({ data: validated }, 200);
    } catch (err) {
      if (err instanceof RepositoryValidationError) {
        return c.json(errorResponse(err.code, err.message, err.details), err.status);
      }
      return c.json(errorResponse("INTERNAL_ERROR", "Unable to validate board document."), 500);
    }
  });

  return app;
}

export const kanbanApiApp = createKanbanApi();
