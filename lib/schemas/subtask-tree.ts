import {
  extractPlainTextFromTiptap,
  Subtask,
  Task,
} from "@/lib/schemas/board";

export interface BreadcrumbNode {
  id: string;
  key?: string;
  title: string;
  path: string[];
}

export function findSubtaskByPath(
  subtasks: Subtask[],
  path: string[]
): Subtask | null {
  if (path.length === 0) return null;
  let currentList = subtasks;
  let found: Subtask | null = null;

  for (const id of path) {
    const match = currentList.find((item) => item.id === id) ?? null;
    if (!match) return null;
    found = match;
    currentList = match.subtasks ?? [];
  }

  return found;
}

export function getBreadcrumbChain(task: Task, path: string[]): BreadcrumbNode[] {
  const chain: BreadcrumbNode[] = [
    { id: task.id, key: task.id, title: task.title, path: [] },
  ];

  let currentList = task.subtasks;
  const runningPath: string[] = [];

  for (const id of path) {
    const match = currentList.find((item) => item.id === id);
    if (!match) break;
    runningPath.push(match.id);
    chain.push({
      id: match.id,
      key: match.key,
      title: match.title,
      path: [...runningPath],
    });
    currentList = match.subtasks ?? [];
  }

  return chain;
}

export function updateSubtaskAtPath(
  subtasks: Subtask[],
  path: string[],
  updater: (sub: Subtask) => Subtask
): Subtask[] {
  if (path.length === 0) return subtasks;
  const [head, ...rest] = path;

  return subtasks.map((item) => {
    if (item.id !== head) return item;
    if (rest.length === 0) {
      return updater(item);
    }
    return {
      ...item,
      subtasks: updateSubtaskAtPath(item.subtasks ?? [], rest, updater),
    };
  });
}

export function addSubtaskAtPath(
  subtasks: Subtask[],
  parentPath: string[],
  newSubtask: Subtask
): Subtask[] {
  if (parentPath.length === 0) {
    return [...subtasks, newSubtask];
  }
  const [head, ...rest] = parentPath;
  return subtasks.map((item) => {
    if (item.id !== head) return item;
    return {
      ...item,
      subtasks: addSubtaskAtPath(item.subtasks ?? [], rest, newSubtask),
    };
  });
}

export function deleteSubtaskAtPath(
  subtasks: Subtask[],
  path: string[]
): Subtask[] {
  if (path.length === 0) return subtasks;
  const [head, ...rest] = path;
  if (rest.length === 0) {
    return subtasks.filter((item) => item.id !== head);
  }
  return subtasks.map((item) => {
    if (item.id !== head) return item;
    return {
      ...item,
      subtasks: deleteSubtaskAtPath(item.subtasks ?? [], rest),
    };
  });
}

export function normalizeSubtaskTree(subtasks: Subtask[]): Subtask[] {
  return subtasks.map((sub) => ({
    ...sub,
    title: sub.title.trim(),
    ...(sub.comments
      ? {
          comments: sub.comments.map((cmt) => ({
            ...cmt,
            content: cmt.content.trim(),
          })),
        }
      : {}),
    ...(sub.subtasks ? { subtasks: normalizeSubtaskTree(sub.subtasks) } : {}),
  }));
}

export function subtaskTreeMatchesQuery(subtasks: Subtask[], lowerQuery: string): boolean {
  for (const sub of subtasks) {
    if (sub.title.toLowerCase().includes(lowerQuery)) return true;
    if (sub.key && sub.key.toLowerCase().includes(lowerQuery)) return true;
    if (
      sub.description &&
      extractPlainTextFromTiptap(sub.description).toLowerCase().includes(lowerQuery)
    ) {
      return true;
    }
    if (sub.comments?.some((c) => c.content.toLowerCase().includes(lowerQuery))) {
      return true;
    }
    if (sub.subtasks && subtaskTreeMatchesQuery(sub.subtasks, lowerQuery)) {
      return true;
    }
  }
  return false;
}
