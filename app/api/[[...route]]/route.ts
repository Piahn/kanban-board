import { handle } from "hono/vercel";
import { kanbanApiApp } from "@/lib/server/app";

export const runtime = "nodejs";

export const GET = handle(kanbanApiApp);
export const POST = handle(kanbanApiApp);
export const PATCH = handle(kanbanApiApp);
export const DELETE = handle(kanbanApiApp);
