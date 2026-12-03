import {
  BoardDocument,
  BoardDocumentSchema,
  CreateTaskPayload,
  ReorderItem,
  ReorderTasksPayload,
  Task,
  UpdateTaskPayload,
} from "@/lib/schemas/board";
import { findDependencyCycle, validateBoardDependencyGraph } from "@/lib/server/graph";
import { normalizeSubtaskTree } from "@/lib/schemas/subtask-tree";
import { createEmptyBoard, createSampleBoard } from "@/lib/server/seed";

export class RepositoryValidationError extends Error {
  readonly code: string;
  readonly status: 400 | 422;
  readonly details?: unknown;

  constructor(code: string, message: string, status: 400 | 422 = 422, details?: unknown) {
    super(message);
    this.name = "RepositoryValidationError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/**
 * Fork-ready persistence contract.
 *
 * Default mode uses `StatelessPassthroughRepository` (zero server RAM; browser
 * `localStorage` via Zustand `persist` is the source of truth).
 *
 * To plug in a real database (e.g. `bun:sqlite` or Postgres), implement this
 * interface in a new class and return it from `getTaskRepository()` below.
 */
export interface TaskRepository {
  getSeedBoard(mode?: "empty" | "sample"): Promise<BoardDocument>;
  createTask(input: CreateTaskPayload): Promise<Task>;
  updateTask(id: string, input: UpdateTaskPayload): Promise<Task>;
  deleteTask(id: string): Promise<{ id: string; deletedAt: string }>;
  reorderTasks(input: ReorderTasksPayload): Promise<{ updates: ReorderItem[]; updatedAt: string }>;
  validateBoard(rawPayload: unknown): Promise<BoardDocument>;
}

export class StatelessPassthroughRepository implements TaskRepository {
  async getSeedBoard(mode: "empty" | "sample" = "empty"): Promise<BoardDocument> {
    return mode === "sample" ? createSampleBoard() : createEmptyBoard();
  }

  async createTask(input: CreateTaskPayload): Promise<Task> {
    const now = new Date().toISOString();
    const taskId = input.id ?? `${input.prefix}-${input.nextTaskNumber ?? 1}`;
    const uniqueDeps = Array.from(new Set(input.dependsOn));

    if (uniqueDeps.length > 0) {
      const cycle = findDependencyCycle(taskId, uniqueDeps, input.dependencyGraph ?? []);
      if (cycle) {
        throw new RepositoryValidationError(
          "CIRCULAR_DEPENDENCY",
          `Circular dependency detected: ${cycle.join(" -> ")}. Remove the loop before saving.`,
          422,
          { cycle }
        );
      }
    }

    return {
      id: taskId,
      title: input.title.trim(),
      status: input.status,
      order: input.order,
      assigneeId: input.assigneeId,
      dueDate: input.dueDate,
      storyPoints: input.storyPoints,
      dependsOn: uniqueDeps,
      description: input.description,
      subtasks: normalizeSubtaskTree(input.subtasks),
      comments: input.comments.map((cmt) => ({
        ...cmt,
        content: cmt.content.trim(),
      })),
      createdAt: now,
      updatedAt: now,
    };
  }

  async updateTask(id: string, input: UpdateTaskPayload): Promise<Task> {
    const now = new Date().toISOString();
    const base = input.currentTask;

    const nextDependsOn =
      input.dependsOn !== undefined
        ? Array.from(new Set(input.dependsOn))
        : (base?.dependsOn ?? []);

    if (input.dependsOn !== undefined) {
      const cycle = findDependencyCycle(id, nextDependsOn, input.dependencyGraph ?? []);
      if (cycle) {
        throw new RepositoryValidationError(
          "CIRCULAR_DEPENDENCY",
          `Circular dependency detected: ${cycle.join(" -> ")}. Choose a non-cyclic blocker.`,
          422,
          { cycle }
        );
      }
    }

    return {
      id,
      title: input.title !== undefined ? input.title.trim() : (base?.title ?? "Untitled task"),
      status: input.status ?? base?.status ?? "todo",
      order: input.order ?? base?.order ?? 0,
      assigneeId: input.assigneeId !== undefined ? input.assigneeId : (base?.assigneeId ?? null),
      dueDate: input.dueDate !== undefined ? input.dueDate : (base?.dueDate ?? null),
      storyPoints: input.storyPoints !== undefined ? input.storyPoints : (base?.storyPoints ?? null),
      dependsOn: nextDependsOn,
      description:
        input.description ??
        base?.description ?? { type: "doc", content: [{ type: "paragraph" }] },
      subtasks:
        input.subtasks !== undefined
          ? normalizeSubtaskTree(input.subtasks)
          : (base?.subtasks ?? []),
      comments:
        input.comments !== undefined
          ? input.comments.map((cmt) => ({ ...cmt, content: cmt.content.trim() }))
          : (base?.comments ?? []),
      createdAt: base?.createdAt ?? now,
      updatedAt: now,
    };
  }

  async deleteTask(id: string): Promise<{ id: string; deletedAt: string }> {
    return {
      id,
      deletedAt: new Date().toISOString(),
    };
  }

  async reorderTasks(
    input: ReorderTasksPayload
  ): Promise<{ updates: ReorderItem[]; updatedAt: string }> {
    const seen = new Set<string>();
    for (const item of input.updates) {
      if (seen.has(item.id)) {
        throw new RepositoryValidationError(
          "DUPLICATE_REORDER_ID",
          `Duplicate task ID "${item.id}" in reorder batch.`,
          422,
          { id: item.id }
        );
      }
      seen.add(item.id);
    }

    return {
      updates: input.updates,
      updatedAt: new Date().toISOString(),
    };
  }

  async validateBoard(rawPayload: unknown): Promise<BoardDocument> {
    if (typeof rawPayload !== "object" || rawPayload === null || Array.isArray(rawPayload)) {
      throw new RepositoryValidationError(
        "INVALID_BOARD_FORMAT",
        "Could not import file: root value must be a JSON object. Export a board file to inspect the expected format.",
        422
      );
    }

    const record = rawPayload as Record<string, unknown>;
    if (!Array.isArray(record.tasks)) {
      throw new RepositoryValidationError(
        "MISSING_TASKS_ARRAY",
        'Could not import file: missing "tasks" array in JSON. Export a valid board file to inspect the expected format.',
        422
      );
    }

    const parsed = BoardDocumentSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const pathStr = firstIssue?.path.length ? firstIssue.path.join(".") : "root";
      throw new RepositoryValidationError(
        "SCHEMA_VALIDATION_ERROR",
        `Could not import file: invalid "${pathStr}" (${firstIssue?.message ?? "schema mismatch"}). Export a valid board file to compare.`,
        422,
        parsed.error.flatten()
      );
    }

    const board = parsed.data;

    // Validate unique lane IDs
    const laneIds = new Set<string>();
    for (const lane of board.lanes) {
      if (laneIds.has(lane.id)) {
        throw new RepositoryValidationError(
          "DUPLICATE_LANE_ID",
          `Could not import file: duplicate category ID "${lane.id}".`,
          422,
          { laneId: lane.id }
        );
      }
      laneIds.add(lane.id);
    }

    // Validate unique task IDs and valid lane references
    const taskIdSet = new Set<string>();
    for (const task of board.tasks) {
      if (taskIdSet.has(task.id)) {
        throw new RepositoryValidationError(
          "DUPLICATE_TASK_ID",
          `Could not import file: duplicate task ID "${task.id}". Ensure every task has a unique ID.`,
          422,
          { id: task.id }
        );
      }
      taskIdSet.add(task.id);

      if (!laneIds.has(task.status)) {
        throw new RepositoryValidationError(
          "INVALID_LANE_REFERENCE",
          `Could not import file: task "${task.id}" references missing category "${task.status}".`,
          422,
          { taskId: task.id, status: task.status }
        );
      }
    }

    const graphCheck = validateBoardDependencyGraph(
      board.tasks.map((t) => ({ id: t.id, dependsOn: t.dependsOn }))
    );
    if (!graphCheck.ok) {
      throw new RepositoryValidationError(
        graphCheck.code,
        `Could not import file: ${graphCheck.message}`,
        422,
        graphCheck.details
      );
    }

    return board;
  }
}

const defaultRepository = new StatelessPassthroughRepository();

export function getTaskRepository(): TaskRepository {
  return defaultRepository;
}
