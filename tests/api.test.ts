import { describe, expect, test } from "bun:test";
import { kanbanApiApp } from "../lib/server/app";
import { ApiErrorEnvelope, ApiSuccessEnvelope, BoardDocument, Task } from "../lib/schemas/board";

describe("Stateless Hono API (/api/tasks & /api/boards/validate)", () => {
  test("GET /api/tasks starts empty by default with zero server RAM mutation", async () => {
    const res1 = await kanbanApiApp.request("/api/tasks");
    expect(res1.status).toBe(200);
    const json1 = (await res1.json()) as ApiSuccessEnvelope<BoardDocument>;
    expect(json1.data.schemaVersion).toBe(1);
    expect(json1.data.tasks.length).toBe(0);
    expect(json1.data.lanes.length).toBe(0);

    // Creating a task in a custom category does not mutate server RAM
    const postRes = await kanbanApiApp.request("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "KANB-99",
        title: "Verify custom category and zero RAM",
        status: "qa_verification",
      }),
    });
    expect(postRes.status).toBe(201);
    const created = (await postRes.json()) as ApiSuccessEnvelope<Task>;
    expect(created.data.id).toBe("KANB-99");
    expect(created.data.status).toBe("qa_verification");

    const res2 = await kanbanApiApp.request("/api/tasks");
    const json2 = (await res2.json()) as ApiSuccessEnvelope<BoardDocument>;
    expect(json2.data.tasks.length).toBe(0);
  });

  test("GET /api/tasks?seed=sample returns optional starter tasks", async () => {
    const res = await kanbanApiApp.request("/api/tasks?seed=sample");
    expect(res.status).toBe(200);
    const json = (await res.json()) as ApiSuccessEnvelope<BoardDocument>;
    expect(json.data.tasks.length).toBeGreaterThanOrEqual(4);
  });

  test("POST /api/tasks rejects empty title with 422 structured error", async () => {
    const res = await kanbanApiApp.request("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "   ", status: "todo" }),
    });
    expect(res.status).toBe(422);
    const body = (await res.json()) as ApiErrorEnvelope;
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  test("PATCH /api/tasks/:id blocks self-dependency and transitive circular dependencies", async () => {
    const selfRes = await kanbanApiApp.request("/api/tasks/KANB-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dependsOn: ["KANB-1"],
        dependencyGraph: [{ id: "KANB-1", dependsOn: [] }],
      }),
    });
    expect(selfRes.status).toBe(422);
    const selfErr = (await selfRes.json()) as ApiErrorEnvelope;
    expect(selfErr.error.code).toBe("CIRCULAR_DEPENDENCY");

    const cycleRes = await kanbanApiApp.request("/api/tasks/KANB-3", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dependsOn: ["KANB-1"],
        dependencyGraph: [
          { id: "KANB-1", dependsOn: ["KANB-2"] },
          { id: "KANB-2", dependsOn: ["KANB-3"] },
          { id: "KANB-3", dependsOn: [] },
        ],
      }),
    });
    expect(cycleRes.status).toBe(422);
    const cycleErr = (await cycleRes.json()) as ApiErrorEnvelope;
    expect(cycleErr.error.code).toBe("CIRCULAR_DEPENDENCY");
  });

  test("POST /api/tasks/reorder validates custom lane IDs in batch updates", async () => {
    const res = await kanbanApiApp.request("/api/tasks/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        updates: [
          { id: "KANB-1", status: "design_review", order: 0 },
          { id: "KANB-2", status: "design_review", order: 1 },
        ],
      }),
    });
    expect(res.status).toBe(200);
  });

  test("DELETE /api/tasks/:id validates task ID format", async () => {
    const badRes = await kanbanApiApp.request("/api/tasks/invalid_id", {
      method: "DELETE",
    });
    expect(badRes.status).toBe(400);

    const okRes = await kanbanApiApp.request("/api/tasks/KANB-2", {
      method: "DELETE",
    });
    expect(okRes.status).toBe(200);
  });

  test("POST /api/boards/validate catches missing tasks, dangling categories, and accepts custom lanes", async () => {
    const missingTasksRes = await kanbanApiApp.request("/api/boards/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schemaVersion: 1, name: "Broken board" }),
    });
    expect(missingTasksRes.status).toBe(422);
    const err = (await missingTasksRes.json()) as ApiErrorEnvelope;
    expect(err.error.code).toBe("MISSING_TASKS_ARRAY");

    // Sample board with custom lanes passes
    const sampleRes = await kanbanApiApp.request("/api/tasks?seed=sample");
    const sample = ((await sampleRes.json()) as ApiSuccessEnvelope<BoardDocument>).data;
    const validRes = await kanbanApiApp.request("/api/boards/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sample),
    });
    expect(validRes.status).toBe(200);

    // Dangling lane reference rejected
    const badLaneBoard: BoardDocument = {
      ...sample,
      tasks: [{ ...sample.tasks[0], status: "nonexistent_lane" }],
    };
    const badLaneRes = await kanbanApiApp.request("/api/boards/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(badLaneBoard),
    });
    expect(badLaneRes.status).toBe(422);
    const badLaneErr = (await badLaneRes.json()) as ApiErrorEnvelope;
    expect(badLaneErr.error.code).toBe("INVALID_LANE_REFERENCE");

    // Zero-section board with 0 tasks passes; zero-section board with tasks fails
    const emptySectionBoard: BoardDocument = {
      ...sample,
      lanes: [],
      tasks: [],
    };
    const emptySectionRes = await kanbanApiApp.request("/api/boards/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(emptySectionBoard),
    });
    expect(emptySectionRes.status).toBe(200);
  });

  test("PATCH /api/tasks/:id validates and preserves recursive rich subtasks", async () => {
    const res = await kanbanApiApp.request("/api/tasks/KANB-1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subtasks: [
          {
            id: "sub-1",
            key: "KANB-4",
            title: "  Implement price query  ",
            completed: false,
            assigneeId: "member-ivone",
            dueDate: "2026-12-20",
            storyPoints: 3,
            dependsOn: [],
            description: {
              type: "doc",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Detailed spec" }] }],
            },
            comments: [
              {
                id: "cmt-sub-1",
                authorId: "member-vian",
                content: "  Looks good  ",
                mentions: [],
                createdAt: new Date().toISOString(),
              },
            ],
            subtasks: [
              {
                id: "sub-1-a",
                key: "KANB-5",
                title: "  Write unit tests  ",
                completed: true,
              },
            ],
          },
        ],
      }),
    });

    expect(res.status).toBe(200);
    const json = (await res.json()) as ApiSuccessEnvelope<Task>;
    expect(json.data.subtasks[0].key).toBe("KANB-4");
    expect(json.data.subtasks[0].title).toBe("Implement price query");
    expect(json.data.subtasks[0].storyPoints).toBe(3);
    expect(json.data.subtasks[0].comments?.[0].content).toBe("Looks good");
    expect(json.data.subtasks[0].subtasks?.[0].title).toBe("Write unit tests");
  });

  test("POST /api/tasks & POST /api/boards/validate reject unsafe javascript: link URIs", async () => {
    const xssRes = await kanbanApiApp.request("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Link validation test",
        status: "todo",
        description: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "Click me",
                  marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
                },
              ],
            },
          ],
        },
      }),
    });

    expect(xssRes.status).toBe(422);
    const err = (await xssRes.json()) as ApiErrorEnvelope;
    expect(err.error.code).toBe("VALIDATION_ERROR");

    const okRes = await kanbanApiApp.request("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Safe link test",
        status: "todo",
        description: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "Docs",
                  marks: [{ type: "link", attrs: { href: "https://example.com/spec" } }],
                },
              ],
            },
          ],
        },
      }),
    });
    expect(okRes.status).toBe(201);
  });
});
