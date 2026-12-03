import { DependencyNode } from "@/lib/schemas/board";

/**
 * Checks whether adding/setting `candidateDependsOn` for `taskId` creates
 * a direct self-dependency or a transitive cycle across `graph`.
 * Returns the cycle path (e.g. ["KANB-1", "KANB-2", "KANB-1"]) or null if acyclic.
 */
export function findDependencyCycle(
  taskId: string,
  candidateDependsOn: string[],
  graph: DependencyNode[]
): string[] | null {
  const normalizedDeps = Array.from(new Set(candidateDependsOn));

  if (normalizedDeps.includes(taskId)) {
    return [taskId, taskId];
  }

  const adjacency = new Map<string, string[]>();
  for (const node of graph) {
    adjacency.set(node.id, Array.from(new Set(node.dependsOn)));
  }
  adjacency.set(taskId, normalizedDeps);

  const visited = new Set<string>();
  const stackPath: string[] = [taskId];

  const dfs = (current: string): string[] | null => {
    const deps = adjacency.get(current) ?? [];
    for (const next of deps) {
      if (next === taskId) {
        return [...stackPath, next];
      }
      if (visited.has(next)) continue;
      visited.add(next);
      stackPath.push(next);
      const found = dfs(next);
      if (found) return found;
      stackPath.pop();
    }
    return null;
  };

  return dfs(taskId);
}

/**
 * Validates an entire board's task dependency graph for cycles and dangling links.
 */
export function validateBoardDependencyGraph(
  graph: DependencyNode[]
): { ok: true } | { ok: false; code: "CIRCULAR_DEPENDENCY" | "MISSING_DEPENDENCY"; message: string; details: unknown } {
  const existingIds = new Set(graph.map((n) => n.id));

  for (const node of graph) {
    for (const dep of node.dependsOn) {
      if (!existingIds.has(dep)) {
        return {
          ok: false,
          code: "MISSING_DEPENDENCY",
          message: `Task ${node.id} depends on ${dep}, which does not exist in this board.`,
          details: { taskId: node.id, missingDependencyId: dep },
        };
      }
    }
  }

  for (const node of graph) {
    const cycle = findDependencyCycle(node.id, node.dependsOn, graph);
    if (cycle) {
      return {
        ok: false,
        code: "CIRCULAR_DEPENDENCY",
        message: `Circular dependency detected: ${cycle.join(" -> ")}.`,
        details: { cycle },
      };
    }
  }

  return { ok: true };
}
