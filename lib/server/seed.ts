import { BoardDocument, DEFAULT_LANES, Member, Task } from "@/lib/schemas/board";

export const DEFAULT_MEMBERS: Member[] = [
  { id: "member-ivone", name: "Ivone C.", handle: "Ivone", initials: "IC" },
  { id: "member-vian", name: "Vian", handle: "Vian", initials: "VI" },
  { id: "member-raka", name: "Raka P.", handle: "Raka", initials: "RP" },
  { id: "member-nadia", name: "Nadia S.", handle: "Nadia", initials: "NS" },
];

/**
 * Default board returned on first boot: starts completely empty so users
 * can craft their own categories and tasks immediately.
 */
export function createEmptyBoard(): BoardDocument {
  return {
    schemaVersion: 1,
    boardId: "board-default",
    name: "Kanban board",
    prefix: "KANB",
    nextTaskNumber: 1,
    activeAuthorId: DEFAULT_MEMBERS[1].id,
    lanes: DEFAULT_LANES.map((lane) => ({ ...lane })),
    members: DEFAULT_MEMBERS.map((member) => ({ ...member })),
    tasks: [],
  };
}

/**
 * Optional sample workspace loaded only when the user explicitly requests
 * sample tasks from the floating menu (GET /api/tasks?seed=sample).
 */
export function createSampleBoard(): BoardDocument {
  const now = new Date();
  const isoOffset = (hoursAgo: number) =>
    new Date(now.getTime() - hoursAgo * 3600_000).toISOString();

  const dateOffset = (daysFromNow: number) => {
    const d = new Date(now.getTime() + daysFromNow * 86_400_000);
    return d.toISOString().slice(0, 10);
  };

  const sampleLanes = [
    { id: "todo", label: "To do", color: "muted" as const, isDone: false, collapsed: false, order: 0 },
    { id: "in_progress", label: "In progress", color: "amber" as const, isDone: false, collapsed: false, order: 1 },
    { id: "in_review", label: "In review", color: "cobalt" as const, isDone: false, collapsed: false, order: 2 },
    { id: "done", label: "Done", color: "sage" as const, isDone: true, collapsed: false, order: 3 },
  ];

  const tasks: Task[] = [
    {
      id: "KANB-3",
      title: "User can filter products by price range",
      status: "todo",
      order: 0,
      assigneeId: "member-ivone",
      dueDate: dateOffset(6),
      storyPoints: 3,
      dependsOn: [],
      description: {
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "Scope" }],
          },
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Expose minimum and maximum price inputs in the catalog toolbar and synchronize active bounds with query parameters.",
              },
            ],
          },
        ],
      },
      subtasks: [
        { id: "sub-3-1", title: "Define URL query contract (minPrice, maxPrice)", completed: true },
        { id: "sub-3-2", title: "Validate numeric input bounds on blur", completed: true },
        { id: "sub-3-3", title: "Add empty-state reset button for zero matches", completed: false },
        { id: "sub-3-4", title: "Verify keyboard focus order on mobile", completed: false },
      ],
      comments: [
        {
          id: "cmt-3-1",
          authorId: "member-vian",
          content: "@Ivone keep currency formatting tied to locale instead of hardcoding symbols.",
          mentions: ["Ivone"],
          createdAt: isoOffset(18),
        },
      ],
      createdAt: isoOffset(48),
      updatedAt: isoOffset(12),
    },
    {
      id: "KANB-2",
      title: "Favorite icon state not persisting across tab reloads",
      status: "todo",
      order: 1,
      assigneeId: null,
      dueDate: dateOffset(-1),
      storyPoints: 3,
      dependsOn: [],
      description: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Toggling the bookmark icon updates local UI state, but refreshing the browser resets the saved set because storage hydration runs after initial mount.",
              },
            ],
          },
        ],
      },
      subtasks: [],
      comments: [],
      createdAt: isoOffset(36),
      updatedAt: isoOffset(30),
    },
    {
      id: "KANB-1",
      title: "Backend product filtering by price range support",
      status: "in_progress",
      order: 0,
      assigneeId: "member-ivone",
      dueDate: dateOffset(9),
      storyPoints: 5,
      dependsOn: ["KANB-3"],
      description: {
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "Acceptance criteria" }],
          },
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "As a system, retrieve only products within the inclusive price range selected by shoppers. Reject inverted ranges where ",
              },
              {
                type: "text",
                marks: [{ type: "code" }],
                text: "minPrice > maxPrice",
              },
              {
                type: "text",
                text: " with HTTP 422.",
              },
            ],
          },
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "How this improves the experience" }],
          },
          {
            type: "bulletList",
            content: [
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "Ensures accurate filtering for the price range feature." }],
                  },
                ],
              },
              {
                type: "listItem",
                content: [
                  {
                    type: "paragraph",
                    content: [{ type: "text", text: "Keeps query latency under 40ms p95 using a composite index." }],
                  },
                ],
              },
            ],
          },
        ],
      },
      subtasks: [
        { id: "sub-1-1", title: "Build parameterized price range query", completed: false },
        { id: "sub-1-2", title: "Add edge-case unit tests for min > max", completed: false },
      ],
      comments: [
        {
          id: "cmt-1-1",
          authorId: "member-ivone",
          content: "@Vian check min > max case and confirm whether zero should count as free items.",
          mentions: ["Vian"],
          createdAt: isoOffset(5),
        },
        {
          id: "cmt-1-2",
          authorId: "member-vian",
          content: "Yes, 0 is valid for free digital templates. Reject negative values only.",
          mentions: [],
          createdAt: isoOffset(3),
        },
      ],
      createdAt: isoOffset(72),
      updatedAt: isoOffset(1),
    },
    {
      id: "KANB-4",
      title: "Export and validate portable JSON workspace snapshots",
      status: "in_review",
      order: 0,
      assigneeId: "member-raka",
      dueDate: dateOffset(3),
      storyPoints: 5,
      dependsOn: [],
      description: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Ensure exported workspace JSON includes custom categories, members, tasks, and passes strict Zod plus cycle validation on re-import.",
              },
            ],
          },
        ],
      },
      subtasks: [
        { id: "sub-4-1", title: "Write Zod schema for BoardDocument v1", completed: true },
        { id: "sub-4-2", title: "Detect cyclic dependencies on import", completed: true },
      ],
      comments: [],
      createdAt: isoOffset(40),
      updatedAt: isoOffset(2),
    },
    {
      id: "KANB-5",
      title: "Migrate local-first build scripts and tests to Bun",
      status: "done",
      order: 0,
      assigneeId: "member-nadia",
      dueDate: dateOffset(-2),
      storyPoints: 2,
      dependsOn: [],
      description: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Switch lockfile, Next.js 16 dev/build commands, and stateless Hono route verification to Bun with zero Node server RAM persistence.",
              },
            ],
          },
        ],
      },
      subtasks: [
        { id: "sub-5-1", title: "Generate bun.lock and update package scripts", completed: true },
        { id: "sub-5-2", title: "Run stateless Hono test suite via bun test", completed: true },
      ],
      comments: [],
      createdAt: isoOffset(96),
      updatedAt: isoOffset(14),
    },
  ];

  return {
    schemaVersion: 1,
    boardId: "board-default",
    name: "Kanban board",
    prefix: "KANB",
    nextTaskNumber: 6,
    activeAuthorId: DEFAULT_MEMBERS[1].id,
    lanes: sampleLanes,
    members: DEFAULT_MEMBERS.map((member) => ({ ...member })),
    tasks,
  };
}
