import "server-only";
import fs from "node:fs";
import path from "node:path";
import { getSiteStore } from "@/lib/blob-store";
import {
  KANBAN_PRIORITIES,
  KANBAN_STATUSES,
  KanbanPriority,
  KanbanStatus,
  KanbanTask,
} from "@/lib/kanban-types";

// Mesmo padrão de lib/content-store.ts: em produção (Netlify) o quadro fica no
// Netlify Blobs; fora dele (dev local) cai no arquivo data/kanban.json.
const KANBAN_PATHNAME = "site/kanban.json";
const SEED_PATH = path.join(process.cwd(), "data", "kanban.json");
const MAX_TASKS = 500;

type KanbanFile = { tasks: KanbanTask[] };

function readSeedFromDisk(): KanbanFile | null {
  try {
    return JSON.parse(fs.readFileSync(SEED_PATH, "utf-8")) as KanbanFile;
  } catch {
    return null;
  }
}

async function readFromBlob(): Promise<KanbanFile | null> {
  try {
    const store = getSiteStore();
    if (!store) return null;
    return (await store.get(KANBAN_PATHNAME, { type: "json" })) as KanbanFile | null;
  } catch {
    return null;
  }
}

export async function getKanbanTasks(): Promise<KanbanTask[]> {
  const data = (await readFromBlob()) ?? readSeedFromDisk();
  return sanitizeTasks(data?.tasks ?? []);
}

export async function saveKanbanTasks(tasks: KanbanTask[]): Promise<KanbanTask[]> {
  const clean = sanitizeTasks(tasks);
  const store = getSiteStore();
  if (store) {
    await store.setJSON(KANBAN_PATHNAME, { tasks: clean });
  } else {
    fs.writeFileSync(SEED_PATH, JSON.stringify({ tasks: clean }, null, 2), "utf-8");
  }
  return clean;
}

export function sanitizeTasks(input: unknown): KanbanTask[] {
  if (!Array.isArray(input)) return [];
  const now = new Date().toISOString();
  const seen = new Set<string>();
  const out: KanbanTask[] = [];
  for (const raw of input.slice(0, MAX_TASKS)) {
    if (!raw || typeof raw !== "object") continue;
    const t = raw as Partial<KanbanTask>;
    const title = String(t.title ?? "").trim().slice(0, 140);
    if (!title) continue;
    let id = String(t.id ?? "").slice(0, 64);
    if (!id || seen.has(id)) id = `t_${Math.random().toString(36).slice(2, 10)}`;
    seen.add(id);
    const status: KanbanStatus = KANBAN_STATUSES.includes(t.status as KanbanStatus)
      ? (t.status as KanbanStatus)
      : "a-realizar";
    const priority: KanbanPriority = KANBAN_PRIORITIES.some((p) => p.key === t.priority)
      ? (t.priority as KanbanPriority)
      : "media";
    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(String(t.dueDate ?? "")) ? String(t.dueDate) : "";
    const createdAt = String(t.createdAt ?? "") || now;
    out.push({
      id,
      title,
      description: String(t.description ?? "").slice(0, 1000),
      status,
      category: String(t.category ?? "Outro").slice(0, 40),
      priority,
      dueDate,
      createdAt,
      completedAt: status === "realizado" ? String(t.completedAt ?? "") || now : "",
    });
  }
  return out;
}
