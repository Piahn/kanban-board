# Nocturnal Drafting Desk — Local-First Kanban Board

A 100% free, zero-login, zero-RAM, open-source Kanban workspace built with **Bun**, **Next.js App Router**, **Stateless Hono API**, **Zustand**, **Tiptap**, **@dnd-kit**, and **Framer Motion**.

## Quick Start (Bun)

```bash
bun install
bun run dev
```

Open `http://localhost:3000`.

### Scripts

- `bun run dev` — Start Next.js dev server on Bun
- `bun run build` — Production build on Bun
- `bun run start` — Serve production build on Bun
- `bun run typecheck` — Strict TypeScript verification (`tsc --noEmit`)
- `bun test` — Run stateless Hono API & circular dependency test suite

## Architecture

### Zero-RAM Local-First Persistence
- Browser `localStorage` (`nocturnal-kanban-v1` via Zustand `persist`) is the single source of truth.
- Mutations apply optimistically in Zustand and validate against stateless Hono endpoints (`/api/tasks`, `/api/tasks/:id`, `/api/tasks/reorder`, `/api/boards/validate`).
- Hono keeps **zero mutable state in server RAM**—it enforces Zod schemas, normalizes IDs and ISO timestamps, and detects circular task dependencies via DFS (`422 CIRCULAR_DEPENDENCY`). If validation fails, Zustand rolls back cleanly.
- Cross-tab synchronization listens to `window.storage` events; storage usage warns at 3.5 MB / 5 MB with one-click `.json` export.

### Plugging In a Database (One-File Swap)
Server persistence is isolated behind `TaskRepository` in [`lib/server/repository.ts`](lib/server/repository.ts). Replace `StatelessPassthroughRepository` with a `bun:sqlite` or Postgres adapter inside `getTaskRepository()` without changing Zustand or any React component.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+/` or `Ctrl+K` | Open command palette |
| `Ctrl+F` | Focus board search |
| `Ctrl+O` | Open `.json` board file |
| `Ctrl+S` | Save board to `.json` |
| `N` | Create new task |
| `Escape` | Close command palette or inspector sheet |
