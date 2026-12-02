"use client";

import { useMemo, useState } from "react";
import type { SiteContacts } from "@/lib/content-store";
import { KANBAN_CATEGORIES, KANBAN_PRIORITIES, KanbanTask } from "@/lib/kanban-types";
import { isOverdue } from "./KanbanBoard";
import { btnPrimary, btnSecondary, Card, FilterBar, PageHeader, SelectFilter } from "./ui";

type Go = (tab: "kanban" | "posts" | "video" | "premissas" | "imagens") => void;

export function Overview({
  tasks,
  contacts,
  go,
}: {
  tasks: KanbanTask[];
  contacts: SiteContacts;
  go: Go;
}) {
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [period, setPeriod] = useState("");
  const activeCount = [category, priority, period].filter(Boolean).length;

  const list = useMemo(() => {
    const since = period ? Date.now() - Number(period) * 86400000 : 0;
    return tasks.filter(
      (t) =>
        (!category || t.category === category) &&
        (!priority || t.priority === priority) &&
        (!since || new Date(t.completedAt || t.createdAt).getTime() >= since)
    );
  }, [tasks, category, priority, period]);

  const done = list.filter((t) => t.status === "realizado");
  const doing = list.filter((t) => t.status === "em-andamento");
  const todo = list.filter((t) => t.status === "a-realizar");
  const late = list.filter(isOverdue);
  const pct = list.length ? Math.round((done.length / list.length) * 100) : 0;

  const upcoming = [...todo, ...doing]
    .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
    .slice(0, 6);
  const recent = [...done].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 5);

  const missing = [
    !contacts.whatsappNumber && "Número de WhatsApp",
    !contacts.phone && "Telefone",
    !contacts.email && "E-mail",
    !contacts.instagramHandle && "Instagram",
    !contacts.address && "Endereço",
  ].filter(Boolean) as string[];

  return (
    <div>
      <PageHeader
        title="Visão geral"
        description="Resumo do que já foi realizado e do que ainda está por realizar."
        actions={
          <>
            <button type="button" className={btnSecondary} onClick={() => go("kanban")}>
              Abrir Kanban
            </button>
            <button type="button" className={btnPrimary} onClick={() => go("posts")}>
              + Novo post
            </button>
          </>
        }
      />

      <FilterBar
        activeCount={activeCount}
        onClear={() => {
          setCategory("");
          setPriority("");
          setPeriod("");
        }}
        resultLabel={`${list.length} tarefas no filtro`}
      >
        <SelectFilter
          label="Categoria"
          value={category}
          onChange={setCategory}
          options={[{ value: "", label: "Todas" }, ...KANBAN_CATEGORIES.map((c) => ({ value: c, label: c }))]}
        />
        <SelectFilter
          label="Prioridade"
          value={priority}
          onChange={setPriority}
          options={[{ value: "", label: "Todas" }, ...KANBAN_PRIORITIES.map((p) => ({ value: p.key, label: p.label }))]}
        />
        <SelectFilter
          label="Período"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "", label: "Todo o período" },
            { value: "7", label: "Últimos 7 dias" },
            { value: "30", label: "Últimos 30 dias" },
          ]}
        />
      </FilterBar>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="A realizar" value={todo.length} tone="text-slate-700" />
        <Kpi label="Em andamento" value={doing.length} tone="text-nd-amber" />
        <Kpi label="Realizado" value={done.length} tone="text-nd-green" />
        <Kpi label="Atrasadas" value={late.length} tone={late.length ? "text-red-600" : "text-nd-graphite/50"} />
      </div>

      <Card className="mt-4">
        <div className="flex items-end justify-between">
          <h2 className="text-sm font-bold text-nd-graphite">Realizado x A realizar</h2>
          <span className="text-sm font-semibold text-nd-green-dark">{pct}% concluído</span>
        </div>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-black/5">
          <div className="bg-nd-green" style={{ width: `${list.length ? (done.length / list.length) * 100 : 0}%` }} />
          <div className="bg-nd-amber" style={{ width: `${list.length ? (doing.length / list.length) * 100 : 0}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-nd-graphite/60">
          <Legend color="bg-nd-green" label={`Realizado (${done.length})`} />
          <Legend color="bg-nd-amber" label={`Em andamento (${doing.length})`} />
          <Legend color="bg-black/10" label={`A realizar (${todo.length})`} />
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-sm font-bold text-nd-graphite">Próximas entregas</h2>
          <ul className="mt-3 divide-y divide-black/5">
            {upcoming.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="font-medium">{t.title}</span>
                <span className={`shrink-0 text-xs ${isOverdue(t) ? "font-semibold text-red-600" : "text-nd-graphite/60"}`}>
                  {t.dueDate ? t.dueDate.split("-").reverse().join("/") : t.status === "em-andamento" ? "Em andamento" : "Sem prazo"}
                </span>
              </li>
            ))}
            {upcoming.length === 0 && <li className="py-3 text-sm text-nd-graphite/60">Nada pendente com esses filtros.</li>}
          </ul>
        </Card>
        <Card>
          <h2 className="text-sm font-bold text-nd-graphite">Concluídas recentemente</h2>
          <ul className="mt-3 divide-y divide-black/5">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="font-medium">✓ {t.title}</span>
                <span className="shrink-0 text-xs text-nd-graphite/60">
                  {t.completedAt.slice(0, 10).split("-").reverse().join("/")}
                </span>
              </li>
            ))}
            {recent.length === 0 && <li className="py-3 text-sm text-nd-graphite/60">Nenhuma tarefa concluída com esses filtros.</li>}
          </ul>
        </Card>
      </div>

      {missing.length > 0 && (
        <Card className="mt-4 border-l-4 border-nd-amber">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-nd-graphite">Premissas incompletas</h2>
              <p className="mt-1 text-sm text-nd-graphite/70">Faltam: {missing.join(", ")}.</p>
            </div>
            <button type="button" className={btnPrimary} onClick={() => go("premissas")}>
              Completar premissas
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded border border-black/10 bg-white p-3.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-nd-graphite/50">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold ${tone}`}>{value}</p>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      {label}
    </span>
  );
}
