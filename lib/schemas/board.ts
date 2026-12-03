import { z } from "zod";

export const LANE_COLORS = ["muted", "amber", "cobalt", "sage", "crimson"] as const;
export const LaneColorSchema = z.enum(LANE_COLORS);
export type LaneColor = z.infer<typeof LaneColorSchema>;

export const LANE_COLOR_DOT_CLASS: Record<LaneColor, string> = {
  muted: "bg-[var(--ink-muted)]",
  amber: "bg-[var(--status-amber)]",
  cobalt: "bg-[var(--accent-cobalt)]",
  sage: "bg-[var(--status-sage)]",
  crimson: "bg-[var(--status-crimson)]",
};

export const LANE_COLOR_LABELS: Record<LaneColor, string> = {
  muted: "Graphite",
  amber: "Amber",
  cobalt: "Cobalt",
  sage: "Sage",
  crimson: "Crimson",
};

export const LaneIdSchema = z
  .string()
  .trim()
  .min(1, "Category ID is required")
  .max(64, "Category ID is too long")
  .regex(/^[a-zA-Z0-9_-]+$/, "Category ID may only contain letters, numbers, dashes, or underscores");

export type TaskStatus = string;

export const LaneSchema = z.object({
  id: LaneIdSchema,
  label: z.string().trim().min(1, "Category name is required").max(48),
  color: LaneColorSchema.default("muted"),
  isDone: z.boolean().default(false),
  collapsed: z.boolean().default(false),
  order: z.number().int().min(0),
});
export type Lane = z.infer<typeof LaneSchema>;

export const DEFAULT_LANES: Lane[] = [
  { id: "todo", label: "To do", color: "muted", isDone: false, collapsed: false, order: 0 },
  { id: "in_progress", label: "In progress", color: "amber", isDone: false, collapsed: false, order: 1 },
  { id: "done", label: "Done", color: "sage", isDone: true, collapsed: false, order: 2 },
];

export const STORY_POINT_OPTIONS = [1, 2, 3, 5, 8, 13, 21] as const;

export const TaskIdSchema = z
  .string()
  .trim()
  .min(2, "Task ID must be at least 2 characters")
  .max(24, "Task ID must be at most 24 characters")
  .regex(/^[A-Z][A-Z0-9]{1,9}-\d+$/, "Task ID must follow PREFIX-NUMBER format (e.g. KANB-1)");

export const MemberSchema = z.object({
  id: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1, "Member name is required").max(80),
  handle: z
    .string()
    .trim()
    .min(1)
    .max(32)
    .regex(/^[A-Za-z0-9_.-]+$/, "Handle may only contain letters, numbers, dots, dashes, or underscores"),
  initials: z.string().trim().min(1).max(3),
});
export type Member = z.infer<typeof MemberSchema>;

export const CommentSchema = z.object({
  id: z.string().trim().min(1).max(64),
  authorId: z.string().trim().min(1).max(64),
  content: z.string().trim().min(1, "Comment cannot be empty").max(4000),
  mentions: z.array(z.string().trim().min(1).max(64)).default([]),
  createdAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
});
export type Comment = z.infer<typeof CommentSchema>;

export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  text?: string;
}

export function isSafeLinkHref(rawHref: unknown): boolean {
  if (typeof rawHref !== "string") return false;
  const trimmed = rawHref.trim();
  if (!trimmed) return false;
  // Reject ASCII control characters/whitespace used in scheme obfuscation (e.g. "java\tscript:")
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  if (trimmed.startsWith("#")) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;

  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

export const TiptapNodeSchema: z.ZodType<TiptapNode> = z.lazy(() =>
  z.object({
    type: z.string().min(1),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(TiptapNodeSchema).optional(),
    marks: z
      .array(
        z
          .object({
            type: z.string().min(1),
            attrs: z.record(z.string(), z.unknown()).optional(),
          })
          .superRefine((mark, ctx) => {
            if (mark.type === "link" && mark.attrs && "href" in mark.attrs) {
              if (!isSafeLinkHref(mark.attrs.href)) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  path: ["attrs", "href"],
                  message: "Unsafe link URL protocol (only http, https, mailto, or relative paths are allowed).",
                });
              }
            }
          })
      )
      .optional(),
    text: z.string().optional(),
  })
);

export const TiptapDocSchema = z.object({
  type: z.literal("doc"),
  content: z.array(TiptapNodeSchema).optional(),
});
export type TiptapDoc = z.infer<typeof TiptapDocSchema>;

export const EMPTY_TIPTAP_DOC: TiptapDoc = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export const IsoDateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Due date must use YYYY-MM-DD format");

export interface Subtask {
  id: string;
  key?: string;
  title: string;
  completed: boolean;
  assigneeId?: string | null;
  dueDate?: string | null;
  storyPoints?: number | null;
  dependsOn?: string[];
  description?: TiptapDoc;
  comments?: Comment[];
  subtasks?: Subtask[];
  createdAt?: string;
  updatedAt?: string;
}

export const SubtaskSchema: z.ZodType<Subtask> = z.lazy(() =>
  z.object({
    id: z.string().trim().min(1).max(64),
    key: TaskIdSchema.optional(),
    title: z.string().trim().min(1, "Subtask title is required").max(200),
    completed: z.boolean().default(false),
    assigneeId: z.string().trim().min(1).nullable().optional(),
    dueDate: IsoDateOnlySchema.nullable().optional(),
    storyPoints: z.number().int().min(0).max(100).nullable().optional(),
    dependsOn: z.array(TaskIdSchema).max(30).optional(),
    description: TiptapDocSchema.optional(),
    comments: z.array(CommentSchema).max(200).optional(),
    subtasks: z.array(SubtaskSchema).max(100).optional(),
    createdAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
    updatedAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
  })
);

export const TaskSchema = z.object({
  id: TaskIdSchema,
  title: z.string().trim().min(1, "Task title is required").max(200),
  status: LaneIdSchema,
  order: z.number().int().min(0),
  assigneeId: z.string().trim().min(1).nullable(),
  dueDate: IsoDateOnlySchema.nullable(),
  storyPoints: z.number().int().min(0).max(100).nullable(),
  dependsOn: z.array(TaskIdSchema).max(30),
  description: TiptapDocSchema,
  subtasks: z.array(SubtaskSchema).max(100),
  comments: z.array(CommentSchema).max(200),
  createdAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
  updatedAt: z.string().datetime({ offset: true }).or(z.string().datetime()),
});
export type Task = z.infer<typeof TaskSchema>;

export const DependencyNodeSchema = z.object({
  id: TaskIdSchema,
  dependsOn: z.array(TaskIdSchema),
});
export type DependencyNode = z.infer<typeof DependencyNodeSchema>;

export const CreateTaskPayloadSchema = z.object({
  id: TaskIdSchema.optional(),
  prefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9]{1,9}$/)
    .default("KANB"),
  nextTaskNumber: z.number().int().min(1).optional(),
  title: z.string().trim().min(1, "Task title is required").max(200),
  status: LaneIdSchema.default("todo"),
  order: z.number().int().min(0).default(0),
  assigneeId: z.string().trim().min(1).nullable().default(null),
  dueDate: IsoDateOnlySchema.nullable().default(null),
  storyPoints: z.number().int().min(0).max(100).nullable().default(null),
  dependsOn: z.array(TaskIdSchema).max(30).default([]),
  description: TiptapDocSchema.default(EMPTY_TIPTAP_DOC),
  subtasks: z.array(SubtaskSchema).max(100).default([]),
  comments: z.array(CommentSchema).max(200).default([]),
  dependencyGraph: z.array(DependencyNodeSchema).optional(),
});
export type CreateTaskPayload = z.infer<typeof CreateTaskPayloadSchema>;

export const UpdateTaskPayloadSchema = z.object({
  title: z.string().trim().min(1, "Task title cannot be empty").max(200).optional(),
  status: LaneIdSchema.optional(),
  order: z.number().int().min(0).optional(),
  assigneeId: z.string().trim().min(1).nullable().optional(),
  dueDate: IsoDateOnlySchema.nullable().optional(),
  storyPoints: z.number().int().min(0).max(100).nullable().optional(),
  dependsOn: z.array(TaskIdSchema).max(30).optional(),
  description: TiptapDocSchema.optional(),
  subtasks: z.array(SubtaskSchema).max(100).optional(),
  comments: z.array(CommentSchema).max(200).optional(),
  currentTask: TaskSchema.optional(),
  dependencyGraph: z.array(DependencyNodeSchema).optional(),
});
export type UpdateTaskPayload = z.infer<typeof UpdateTaskPayloadSchema>;

export const ReorderItemSchema = z.object({
  id: TaskIdSchema,
  status: LaneIdSchema,
  order: z.number().int().min(0),
});
export type ReorderItem = z.infer<typeof ReorderItemSchema>;

export const ReorderTasksPayloadSchema = z.object({
  updates: z.array(ReorderItemSchema).min(1, "At least one reorder item is required").max(500),
});
export type ReorderTasksPayload = z.infer<typeof ReorderTasksPayloadSchema>;

export const BoardDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  boardId: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1, "Board name is required").max(80),
  prefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9]{1,9}$/, "Board prefix must be 2-10 uppercase alphanumeric characters"),
  nextTaskNumber: z.number().int().min(1),
  activeAuthorId: z.string().trim().min(1).max(64),
  lanes: z.array(LaneSchema).min(0).max(30).default(DEFAULT_LANES),
  members: z.array(MemberSchema).min(1).max(50),
  tasks: z.array(TaskSchema).max(1000),
  exportedAt: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
});
export type BoardDocument = z.infer<typeof BoardDocumentSchema>;

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface ApiSuccessEnvelope<T> {
  data: T;
}

export function extractPlainTextFromTiptap(doc: TiptapDoc | undefined | null): string {
  if (!doc || !Array.isArray(doc.content)) return "";
  const chunks: string[] = [];

  const walk = (nodes: TiptapNode[]) => {
    for (const node of nodes) {
      if (node.type === "mention" && node.attrs) {
        const handle = node.attrs.handle ?? node.attrs.label;
        if (typeof handle === "string" && handle) {
          chunks.push(`@${handle} `);
        }
      }
      if (typeof node.text === "string") {
        chunks.push(node.text);
      }
      if (Array.isArray(node.content)) {
        walk(node.content);
        if (node.type === "paragraph" || node.type === "heading" || node.type === "listItem") {
          chunks.push(" ");
        }
      }
    }
  };

  walk(doc.content);
  return chunks.join("").replace(/\s+/g, " ").trim();
}

export function createParagraphDoc(text: string): TiptapDoc {
  const trimmed = text.trim();
  if (!trimmed) return EMPTY_TIPTAP_DOC;
  return {
    type: "doc",
    content: trimmed.split(/\n+/).map((line) => ({
      type: "paragraph",
      content: [{ type: "text", text: line }],
    })),
  };
}

export function extractMentions(content: string, members: Member[]): string[] {
  const handles = new Set(members.map((m) => m.handle.toLowerCase()));
  const found = new Set<string>();
  const regex = /@([A-Za-z0-9_.-]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    const candidate = match[1].toLowerCase();
    if (handles.has(candidate)) {
      const matched = members.find((m) => m.handle.toLowerCase() === candidate);
      if (matched) found.add(matched.handle);
    }
  }
  return Array.from(found);
}
