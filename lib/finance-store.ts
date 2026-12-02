import "server-only";
import fs from "node:fs";
import path from "node:path";
import { getSiteStore } from "@/lib/blob-store";
import { FinanceEntry, FinanceType } from "@/lib/finance-types";

// Mesmo padrão do Kanban: Netlify Blobs em produção; arquivo data/finance.json em dev.
const PATHNAME = "site/finance.json";
const SEED_PATH = path.join(process.cwd(), "data", "finance.json");
const MAX = 2000;

type FinanceFile = { entries: FinanceEntry[] };

export async function getFinanceEntries(): Promise<FinanceEntry[]> {
  let data: FinanceFile | null = null;
  try {
    const store = getSiteStore();
    if (store) data = (await store.get(PATHNAME, { type: "json" })) as FinanceFile | null;
  } catch {}
  if (!data) {
    try {
      data = JSON.parse(fs.readFileSync(SEED_PATH, "utf-8")) as FinanceFile;
    } catch {}
  }
  return sanitizeEntries(data?.entries ?? []);
}

export async function saveFinanceEntries(entries: unknown): Promise<FinanceEntry[]> {
  const clean = sanitizeEntries(entries);
  const store = getSiteStore();
  if (store) await store.setJSON(PATHNAME, { entries: clean });
  else fs.writeFileSync(SEED_PATH, JSON.stringify({ entries: clean }, null, 2), "utf-8");
  return clean;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function sanitizeEntries(input: unknown): FinanceEntry[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: FinanceEntry[] = [];
  for (const raw of input.slice(0, MAX)) {
    if (!raw || typeof raw !== "object") continue;
    const e = raw as Partial<FinanceEntry>;
    const description = String(e.description ?? "").trim().slice(0, 140);
    const amount = Math.round(Number(e.amount) * 100) / 100;
    if (!description || !Number.isFinite(amount) || amount < 0) continue;
    let id = String(e.id ?? "").slice(0, 64);
    if (!id || seen.has(id)) id = `f_${Math.random().toString(36).slice(2, 10)}`;
    seen.add(id);
    const type: FinanceType = e.type === "despesa" ? "despesa" : "receita";
    out.push({
      id,
      type,
      description,
      party: String(e.party ?? "").slice(0, 100),
      category: String(e.category ?? "").slice(0, 60),
      amount,
      dueDate: DATE.test(String(e.dueDate)) ? String(e.dueDate) : "",
      paidAt: DATE.test(String(e.paidAt)) ? String(e.paidAt) : "",
      notes: String(e.notes ?? "").slice(0, 500),
      createdAt: String(e.createdAt ?? "") || new Date().toISOString(),
    });
  }
  return out;
}
