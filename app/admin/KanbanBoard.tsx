"use client";

import { useMemo, useState } from "react";
import {
  KANBAN_CATEGORIES,
  KANBAN_COLUMNS,
  KANBAN_PRIORITIES,
  KanbanPriority,
  KanbanStatus,
  KanbanTask,
} from "@/lib/kanban-types";
import {
  btnPrimary,
  btnSecondary,
  FilterBar,
  PageHeader,
  SearchInput,
  SelectFilter,
  Toolbar,
  ToolButton,
  ToolSep,
} from "./ui";

export function todayStr(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function isOverdue(t: KanbanTask): boolean {
  return t.status !== "realizado" && !!t.dueDate && t.dueDate < todayStr();
}

function fmtDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

const PRIORITY_STYLE: Record<KanbanPriority, string> = {
  alta: "bg-red-50 text-red-700 ring-red-200",
  media: "bg-amber-50 text-amber-800 ring-amber-200",
  baixa: "bg-slate-100 text-slate-600 ring-slate-200",
};

const COLUMN_STYLE: Record<KanbanStatus, { dot: string; bar: string }> = {
  "a-realizar": { dot: "bg-slate-400", bar: "bg-slate-300" },
  "em-andamento": { dot: "bg-nd-amber", bar: "bg-nd-amber" },
  realizado: { dot: "bg-nd-green", bar: "bg-nd-green" },
};

type Filters = { q: string; category: string; priority: string; due: string };
const NO_FILTERS: Filters = { q: "", category: "", priority: "", due: "" };

export function KanbanBoard({
  tasks,
  onChange,
  saveState,
}: {
  tasks: KanbanTask[];
  onChange: (next: KanbanTask[]) => void;
  saveState: "idle" | "saving" | "saved" | "error";
}) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [editing, setEditing] = useState<Partial<KanbanTask> | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<KanbanStatus | null>(null);
  const [view, setView] = useState<"quadro" | "lista">("quadro");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<{ col: string; dir: 1 | -1 }>({ col: "dueDate", dir: 1 });

  const activeCount = Object.values(filters).filter(Boolean).length;

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const today = todayStr();
    const week = new Date();
    week.setDate(week.getDate() + 7);
    const weekStr = `${week.getFullYear()}-${String(week.getMonth() + 1).padStart(2, "0")}-${String(week.getDate()).padStart(2, "0")}`;
    return tasks.filter((t) => {
      if (q && !`${t.title} ${t.description}`.toLowerCase().includes(q)) return false;
      if (filters.category && t.category !== filters.category) return false;
      if (filters.priority && t.priority !== filters.priority) return false;
      if (filters.due === "atrasadas" && !isOverdue(t)) return false;
      if (filters.due === "hoje" && t.dueDate !== today) return false;
      if (filters.due === "semana" && !(t.dueDate && t.dueDate >= today && t.dueDate <= weekStr))
        return false;
      if (filters.due === "sem-prazo" && t.dueDate) return false;
      return true;
    });
  }, [tasks, filters]);

  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "realizado").length;
  const doing = tasks.filter((t) => t.status === "em-andamento").length;
  const todo = tasks.filter((t) => t.status === "a-realizar").length;
  const late = tasks.filter(isOverdue).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  function move(id: string, status: KanbanStatus) {
    onChange(
      tasks.map((t) =>
        t.id === id && t.status !== status
          ? {
              ...t,
              status,
              completedAt: status === "realizado" ? new Date().toISOString() : "",
            }
          : t
      )
    );
  }

  function saveTask(t: Partial<KanbanTask>) {
    const title = (t.title ?? "").trim();
    if (!title) return;
    const status = (t.status ?? "a-realizar") as KanbanStatus;
    if (t.id) {
      onChange(
        tasks.map((x) =>
          x.id === t.id
            ? {
                ...x,
                ...t,
                title,
                status,
                completedAt:
                  status === "realizado" ? x.completedAt || new Date().toISOString() : "",
              }
            : x
        )
      );
    } else {
      onChange([
        {
          id: `t_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
          title,
          description: t.description ?? "",
          status,
          category: t.category ?? "Outro",
          priority: (t.priority ?? "media") as KanbanPriority,
          dueDate: t.dueDate ?? "",
          createdAt: new Date().toISOString(),
          completedAt: status === "realizado" ? new Date().toISOString() : "",
        },
        ...tasks,
      ]);
    }
    setEditing(null);
  }

  function remove(id: string) {
    if (!confirm("Excluir esta tarefa? Essa ação não pode ser desfeita.")) return;
    onChange(tasks.filter((t) => t.id !== id));
    setEditing(null);
  }

  return (
    <div>
      <PageHeader
        title="Kanban"
        description="Acompanhe o que já foi realizado e o que ainda está por realizar. Arraste os cartões entre as colunas."
        actions={<SaveBadge state={saveState} />}
      />

      <Toolbar>
        <ToolButton tone="primary" onClick={() => setEditing({ status: "a-realizar", category: "Post", priority: "media" })}>
          + Incluir
        </ToolButton>
        <ToolButton
          disabled={selected.size !== 1}
          onClick={() => {
            const t = tasks.find((x) => x.id === [...selected][0]);
            if (t) setEditing(t);
          }}
        >
          Alterar
        </ToolButton>
        <ToolButton
          disabled={selected.size === 0}
          onClick={() => {
            onChange(tasks.map((t) => (selected.has(t.id) && t.status !== "realizado" ? { ...t, status: "realizado", completedAt: new Date().toISOString() } : t)));
            setSelected(new Set());
          }}
        >
          Concluir selecionadas
        </ToolButton>
        <ToolButton
          tone="danger"
          disabled={selected.size === 0}
          onClick={() => {
            if (!confirm(`Excluir ${selected.size} tarefa(s)? Essa ação não pode ser desfeita.`)) return;
            onChange(tasks.filter((t) => !selected.has(t.id)));
            setSelected(new Set());
          }}
        >
          Excluir
        </ToolButton>
        <ToolSep />
        <span className="px-1 text-xs text-nd-graphite/50">Visualização:</span>
        <ToolButton tone={view === "quadro" ? "primary" : "default"} onClick={() => setView("quadro")}>
          Quadro
        </ToolButton>
        <ToolButton tone={view === "lista" ? "primary" : "default"} onClick={() => setView("lista")}>
          Lista
        </ToolButton>
        {selected.size > 0 && <span className="ml-auto px-2 text-xs text-nd-graphite/60">{selected.size} selecionada(s)</span>}
      </Toolbar>

      {/* Resumo realizado x a realizar */}
      <div className="mb-5 rounded border border-black/10 bg-white p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-nd-graphite/50">
              Progresso geral
            </p>
            <p className="mt-1 text-2xl font-extrabold text-nd-green-dark">
              {done} <span className="text-base font-semibold text-nd-graphite/60">de {total} realizadas ({pct}%)</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <Pill tone="slate">A realizar: {todo}</Pill>
            <Pill tone="amber">Em andamento: {doing}</Pill>
            <Pill tone="green">Realizado: {done}</Pill>
            {late > 0 && <Pill tone="red">Atrasadas: {late}</Pill>}
          </div>
        </div>
        <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-black/5">
          <div className="bg-nd-green transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          <div className="bg-nd-amber transition-all" style={{ width: `${total ? (doing / total) * 100 : 0}%` }} />
        </div>
      </div>

      <FilterBar
        activeCount={activeCount}
        onClear={() => setFilters(NO_FILTERS)}
        resultLabel={`${filtered.length} de ${total} tarefas`}
      >
        <SearchInput
          value={filters.q}
          onChange={(q) => setFilters((f) => ({ ...f, q }))}
          placeholder="Buscar tarefa…"
        />
        <SelectFilter
          label="Categoria"
          value={filters.category}
          onChange={(category) => setFilters((f) => ({ ...f, category }))}
          options={[{ value: "", label: "Todas" }, ...KANBAN_CATEGORIES.map((c) => ({ value: c, label: c }))]}
        />
        <SelectFilter
          label="Prioridade"
          value={filters.priority}
          onChange={(priority) => setFilters((f) => ({ ...f, priority }))}
          options={[{ value: "", label: "Todas" }, ...KANBAN_PRIORITIES.map((p) => ({ value: p.key, label: p.label }))]}
        />
        <SelectFilter
          label="Prazo"
          value={filters.due}
          onChange={(due) => setFilters((f) => ({ ...f, due }))}
          options={[
            { value: "", label: "Todos" },
            { value: "atrasadas", label: "Atrasadas" },
            { value: "hoje", label: "Vencem hoje" },
            { value: "semana", label: "Próximos 7 dias" },
            { value: "sem-prazo", label: "Sem prazo" },
          ]}
        />
      </FilterBar>

      {view === "lista" && (
        <TaskGrid
          rows={filtered}
          selected={selected}
          setSelected={setSelected}
          sort={sort}
          setSort={setSort}
          onEdit={(t) => setEditing(t)}
        />
      )}

      <div className={view === "quadro" ? "grid gap-4 lg:grid-cols-3" : "hidden"}>
        {KANBAN_COLUMNS.map((col) => {
          const items = filtered
            .filter((t) => t.status === col.key)
            .sort((a, b) => {
              if (col.key === "realizado") return b.completedAt.localeCompare(a.completedAt);
              if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
              if (a.dueDate) return -1;
              if (b.dueDate) return 1;
              return 0;
            });
          const totalCol = tasks.filter((t) => t.status === col.key).length;
          return (
            <section
              key={col.key}
              onDragOver={(e) => {
                e.preventDefault();
                setOverCol(col.key);
              }}
              onDragLeave={() => setOverCol((c) => (c === col.key ? null : c))}
              onDrop={(e) => {
                e.preventDefault();
                const id = dragId ?? e.dataTransfer.getData("text/plain");
                if (id) move(id, col.key);
                setDragId(null);
                setOverCol(null);
              }}
              className={`flex min-h-[220px] flex-col rounded-md bg-black/[0.035] p-3 ring-2 transition ${
                overCol === col.key ? "ring-nd-green/60" : "ring-transparent"
              }`}
            >
              <header className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${COLUMN_STYLE[col.key].dot}`} />
                  <h2 className="text-sm font-bold text-nd-graphite">{col.label}</h2>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-nd-graphite/70 ring-1 ring-black/5">
                    {items.length}
                    {items.length !== totalCol ? ` / ${totalCol}` : ""}
                  </span>
                </div>
                <button
                  type="button"
                  title={`Adicionar em ${col.label}`}
                  aria-label={`Adicionar tarefa em ${col.label}`}
                  onClick={() => setEditing({ status: col.key, category: "Post", priority: "media" })}
                  className="rounded-md px-2 py-0.5 text-lg leading-none text-nd-graphite/60 hover:bg-white hover:text-nd-green-dark"
                >
                  +
                </button>
              </header>

              <div className="flex flex-1 flex-col gap-2.5">
                {items.map((t) => (
                  <TaskCard
                    key={t.id}
                    task={t}
                    dragging={dragId === t.id}
                    onDragStart={() => setDragId(t.id)}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverCol(null);
                    }}
                    onEdit={() => setEditing(t)}
                    onMove={(s) => move(t.id, s)}
                  />
                ))}
                {items.length === 0 && (
                  <p className="rounded border border-dashed border-black/10 px-3 py-6 text-center text-xs text-nd-graphite/50">
                    {totalCol === 0 ? col.hint : "Nenhuma tarefa com esses filtros."}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {editing && (
        <TaskModal
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={saveTask}
          onDelete={editing.id ? () => remove(editing.id!) : undefined}
        />
      )}
    </div>
  );
}

function Pill({ tone, children }: { tone: "slate" | "amber" | "green" | "red"; children: React.ReactNode }) {
  const cls = {
    slate: "bg-slate-100 text-slate-700",
    amber: "bg-amber-50 text-amber-800",
    green: "bg-nd-green/10 text-nd-green-dark",
    red: "bg-red-50 text-red-700",
  }[tone];
  return <span className={`rounded-full px-3 py-1 ${cls}`}>{children}</span>;
}

export function SaveBadge({ state }: { state: "idle" | "saving" | "saved" | "error" }) {
  if (state === "idle") return null;
  const map = {
    saving: ["Salvando…", "text-nd-graphite/60"],
    saved: ["✓ Salvo", "text-nd-green"],
    error: ["Erro ao salvar", "text-red-600"],
  } as const;
  const [text, cls] = map[state];
  return <span className={`text-xs font-semibold ${cls}`}>{text}</span>;
}

function TaskCard({
  task,
  dragging,
  onDragStart,
  onDragEnd,
  onEdit,
  onMove,
}: {
  task: KanbanTask;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onEdit: () => void;
  onMove: (s: KanbanStatus) => void;
}) {
  const idx = KANBAN_COLUMNS.findIndex((c) => c.key === task.status);
  const prev = KANBAN_COLUMNS[idx - 1];
  const next = KANBAN_COLUMNS[idx + 1];
  const late = isOverdue(task);
  const done = task.status === "realizado";
  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={`cursor-grab rounded bg-white p-3.5 shadow-sm ring-1 ring-black/5 transition hover:shadow-md active:cursor-grabbing ${
        dragging ? "opacity-40" : ""
      } ${done ? "border-l-4 border-nd-green" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onEdit}
          className={`text-left text-sm font-semibold hover:text-nd-green ${
            done ? "text-nd-graphite/60 line-through decoration-nd-graphite/30" : "text-nd-graphite"
          }`}
        >
          {task.title}
        </button>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${PRIORITY_STYLE[task.priority]}`}
        >
          {KANBAN_PRIORITIES.find((p) => p.key === task.priority)?.label}
        </span>
      </div>
      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs text-nd-graphite/60">{task.description}</p>
      )}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-nd-graphite/60">
        <span className="rounded bg-black/5 px-1.5 py-0.5 font-medium">{task.category}</span>
        {done ? (
          <span className="font-semibold text-nd-green">✓ Concluída em {fmtDate(task.completedAt)}</span>
        ) : task.dueDate ? (
          <span className={late ? "font-semibold text-red-600" : ""}>
            {late ? "Atrasada · " : "Prazo "}
            {fmtDate(task.dueDate)}
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-2">
        <div className="flex gap-1">
          {prev && (
            <button
              type="button"
              onClick={() => onMove(prev.key)}
              title={`Mover para ${prev.label}`}
              className="rounded-md px-2 py-1 text-xs font-medium text-nd-graphite/70 hover:bg-black/5"
            >
              ← {prev.label}
            </button>
          )}
        </div>
        <div className="flex gap-1">
          {next && (
            <button
              type="button"
              onClick={() => onMove(next.key)}
              title={`Mover para ${next.label}`}
              className="rounded-md px-2 py-1 text-xs font-semibold text-nd-green hover:bg-nd-green/10"
            >
              {next.key === "realizado" ? "Concluir ✓" : `${next.label} →`}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function TaskModal({
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  initial: Partial<KanbanTask>;
  onClose: () => void;
  onSave: (t: Partial<KanbanTask>) => void;
  onDelete?: () => void;
}) {
  const [t, setT] = useState<Partial<KanbanTask>>(initial);
  const set = <K extends keyof KanbanTask>(k: K, v: KanbanTask[K]) =>
    setT((p) => ({ ...p, [k]: v }));
  const input =
    "mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm outline-none focus:border-nd-green focus:ring-1 focus:ring-nd-green";
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(t);
        }}
        className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-md"
      >
        <h2 className="text-lg font-bold text-nd-green-dark">
          {t.id ? "Editar tarefa" : "Nova tarefa"}
        </h2>
        <label className="block text-sm font-medium">
          Título
          <input
            autoFocus
            required
            maxLength={140}
            value={t.title ?? ""}
            onChange={(e) => set("title", e.target.value)}
            className={input}
            placeholder="Ex.: Criar post de promoção"
          />
        </label>
        <label className="block text-sm font-medium">
          Descrição <span className="font-normal text-nd-graphite/50">(opcional)</span>
          <textarea
            rows={3}
            maxLength={1000}
            value={t.description ?? ""}
            onChange={(e) => set("description", e.target.value)}
            className={input}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">
            Situação
            <select value={t.status} onChange={(e) => set("status", e.target.value as KanbanStatus)} className={input}>
              {KANBAN_COLUMNS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Categoria
            <select value={t.category} onChange={(e) => set("category", e.target.value)} className={input}>
              {KANBAN_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Prioridade
            <select value={t.priority} onChange={(e) => set("priority", e.target.value as KanbanPriority)} className={input}>
              {KANBAN_PRIORITIES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Prazo
            <input type="date" value={t.dueDate ?? ""} onChange={(e) => set("dueDate", e.target.value)} className={input} />
          </label>
        </div>
        <div className="flex items-center justify-between pt-2">
          <div>
            {onDelete && (
              <button type="button" onClick={onDelete} className="text-sm font-semibold text-red-600 hover:underline">
                Excluir
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={btnSecondary}>
              Cancelar
            </button>
            <button type="submit" className={btnPrimary}>
              Salvar
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function TaskGrid({
  rows,
  selected,
  setSelected,
  sort,
  setSort,
  onEdit,
}: {
  rows: KanbanTask[];
  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  sort: { col: string; dir: 1 | -1 };
  setSort: (s: { col: string; dir: 1 | -1 }) => void;
  onEdit: (t: KanbanTask) => void;
}) {
  const statusLabel = (s: KanbanStatus) => KANBAN_COLUMNS.find((c) => c.key === s)!.label;
  const prioRank = { alta: 0, media: 1, baixa: 2 } as const;
  const sorted = [...rows].sort((a, b) => {
    let r = 0;
    switch (sort.col) {
      case "title": r = a.title.localeCompare(b.title); break;
      case "category": r = a.category.localeCompare(b.category); break;
      case "priority": r = prioRank[a.priority] - prioRank[b.priority]; break;
      case "status": r = KANBAN_COLUMNS.findIndex((c) => c.key === a.status) - KANBAN_COLUMNS.findIndex((c) => c.key === b.status); break;
      case "completedAt": r = a.completedAt.localeCompare(b.completedAt); break;
      default: r = (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
    }
    return r * sort.dir;
  });
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const cols: [string, string][] = [
    ["title", "Tarefa"],
    ["category", "Categoria"],
    ["priority", "Prioridade"],
    ["status", "Situação"],
    ["dueDate", "Prazo"],
    ["completedAt", "Conclusão"],
  ];
  function toggle(id: string) {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  }
  return (
    <div className="overflow-x-auto rounded border border-black/10 bg-white">
      <table className="w-full min-w-[720px] border-collapse text-xs">
        <thead>
          <tr className="bg-nd-mist text-left text-nd-graphite/80">
            <th className="w-9 border-b border-black/10 px-3 py-2">
              <input
                type="checkbox"
                aria-label="Selecionar todas"
                checked={allSelected}
                onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)))}
              />
            </th>
            {cols.map(([k, label]) => (
              <th key={k} className="border-b border-black/10 px-3 py-2 font-bold">
                <button
                  type="button"
                  onClick={() => setSort({ col: k, dir: sort.col === k ? ((sort.dir * -1) as 1 | -1) : 1 })}
                  className="inline-flex items-center gap-1 hover:text-nd-green"
                >
                  {label}
                  {sort.col === k && <span>{sort.dir === 1 ? "▲" : "▼"}</span>}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((t, i) => (
            <tr
              key={t.id}
              onDoubleClick={() => onEdit(t)}
              className={`${selected.has(t.id) ? "bg-nd-green/10" : i % 2 ? "bg-black/[0.02]" : ""} hover:bg-nd-green/5`}
            >
              <td className="px-3 py-2">
                <input type="checkbox" aria-label={`Selecionar ${t.title}`} checked={selected.has(t.id)} onChange={() => toggle(t.id)} />
              </td>
              <td className="px-3 py-2 font-semibold">
                <button type="button" onClick={() => onEdit(t)} className="text-left hover:text-nd-green hover:underline">
                  {t.title}
                </button>
              </td>
              <td className="px-3 py-2">{t.category}</td>
              <td className="px-3 py-2">
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ring-1 ${PRIORITY_STYLE[t.priority]}`}>
                  {KANBAN_PRIORITIES.find((p) => p.key === t.priority)?.label}
                </span>
              </td>
              <td className="px-3 py-2">
                <span className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${COLUMN_STYLE[t.status].dot}`} />
                  {statusLabel(t.status)}
                </span>
              </td>
              <td className={`px-3 py-2 ${isOverdue(t) ? "font-semibold text-red-600" : ""}`}>{fmtDate(t.dueDate) || "—"}</td>
              <td className="px-3 py-2">{fmtDate(t.completedAt) || "—"}</td>
            </tr>
          ))}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={7} className="px-3 py-8 text-center text-nd-graphite/50">
                Nenhum registro encontrado com esses filtros.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <div className="border-t border-black/10 bg-nd-mist px-3 py-1.5 text-[11px] text-nd-graphite/60">
        {sorted.length} registro(s) · clique duplo na linha para alterar
      </div>
    </div>
  );
}
