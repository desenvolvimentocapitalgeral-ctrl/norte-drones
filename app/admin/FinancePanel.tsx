"use client";

import { useMemo, useState } from "react";
import { FINANCE_CATEGORIES, FinanceEntry, FinanceType } from "@/lib/finance-types";
import { todayStr, SaveBadge } from "./KanbanBoard";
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

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (d: string) => (d ? d.split("-").reverse().join("/") : "—");

type Situation = "realizado" | "a-realizar" | "atrasado";
const situationOf = (e: FinanceEntry): Situation =>
  e.paidAt ? "realizado" : e.dueDate && e.dueDate < todayStr() ? "atrasado" : "a-realizar";

const SIT_LABEL = (e: FinanceEntry) =>
  e.paidAt ? (e.type === "receita" ? "Recebido" : "Pago") : situationOf(e) === "atrasado" ? "Atrasado" : e.type === "receita" ? "A receber" : "A pagar";

const SIT_STYLE: Record<Situation, string> = {
  realizado: "bg-nd-green/10 text-nd-green-dark",
  "a-realizar": "bg-slate-100 text-slate-700",
  atrasado: "bg-red-50 text-red-700",
};

type Filters = { q: string; type: string; situation: string; category: string; from: string; to: string };
const NO_FILTERS: Filters = { q: "", type: "", situation: "", category: "", from: "", to: "" };

export function FinancePanel({
  entries,
  onChange,
  saveState,
}: {
  entries: FinanceEntry[];
  onChange: (next: FinanceEntry[]) => void;
  saveState: "idle" | "saving" | "saved" | "error";
}) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [editing, setEditing] = useState<Partial<FinanceEntry> | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<{ col: string; dir: 1 | -1 }>({ col: "dueDate", dir: 1 });
  const activeCount = Object.values(filters).filter(Boolean).length;

  const categories = useMemo(
    () => Array.from(new Set([...FINANCE_CATEGORIES.receita, ...FINANCE_CATEGORIES.despesa, ...entries.map((e) => e.category).filter(Boolean)])),
    [entries]
  );

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return entries.filter((e) => {
      if (q && !`${e.description} ${e.party} ${e.notes}`.toLowerCase().includes(q)) return false;
      if (filters.type && e.type !== filters.type) return false;
      if (filters.situation && situationOf(e) !== filters.situation) return false;
      if (filters.category && e.category !== filters.category) return false;
      const ref = e.paidAt || e.dueDate;
      if (filters.from && (!ref || ref < filters.from)) return false;
      if (filters.to && (!ref || ref > filters.to)) return false;
      return true;
    });
  }, [entries, filters]);

  const sum = (list: FinanceEntry[], type: FinanceType, done: boolean) =>
    list.filter((e) => e.type === type && !!e.paidAt === done).reduce((a, e) => a + e.amount, 0);
  const recReal = sum(filtered, "receita", true);
  const recOpen = sum(filtered, "receita", false);
  const desReal = sum(filtered, "despesa", true);
  const desOpen = sum(filtered, "despesa", false);
  const late = filtered.filter((e) => situationOf(e) === "atrasado").length;

  const sorted = [...filtered].sort((a, b) => {
    let r = 0;
    switch (sort.col) {
      case "description": r = a.description.localeCompare(b.description); break;
      case "party": r = a.party.localeCompare(b.party); break;
      case "category": r = a.category.localeCompare(b.category); break;
      case "type": r = a.type.localeCompare(b.type); break;
      case "amount": r = a.amount - b.amount; break;
      case "paidAt": r = (a.paidAt || "9999").localeCompare(b.paidAt || "9999"); break;
      case "situation": r = situationOf(a).localeCompare(situationOf(b)); break;
      default: r = (a.dueDate || "9999").localeCompare(b.dueDate || "9999");
    }
    return r * sort.dir;
  });

  function newEntry(type: FinanceType) {
    setEditing({ type, category: FINANCE_CATEGORIES[type][0], dueDate: todayStr() });
  }

  function save(e: Partial<FinanceEntry>) {
    if (!e.description?.trim() || !(Number(e.amount) >= 0)) return;
    if (e.id) {
      onChange(entries.map((x) => (x.id === e.id ? { ...x, ...e, description: e.description!.trim(), amount: Number(e.amount) } as FinanceEntry : x)));
    } else {
      onChange([
        {
          id: `f_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
          type: e.type ?? "receita",
          description: e.description.trim(),
          party: e.party ?? "",
          category: e.category ?? "",
          amount: Number(e.amount),
          dueDate: e.dueDate ?? "",
          paidAt: e.paidAt ?? "",
          notes: e.notes ?? "",
          createdAt: new Date().toISOString(),
        },
        ...entries,
      ]);
    }
    setEditing(null);
  }

  function toggle(id: string) {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  }

  const allSelected = sorted.length > 0 && sorted.every((r) => selected.has(r.id));
  const cols: [string, string, string?][] = [
    ["type", "Tipo"],
    ["description", "Descrição"],
    ["party", "Cliente / Fornecedor"],
    ["category", "Categoria"],
    ["dueDate", "Vencimento"],
    ["paidAt", "Realizado em"],
    ["situation", "Situação"],
    ["amount", "Valor", "text-right"],
  ];

  return (
    <div>
      <PageHeader
        title="Financeiro"
        description="Receitas e despesas: o que já foi realizado (recebido/pago) e o que ainda está a realizar."
        actions={<SaveBadge state={saveState} />}
      />

      <Toolbar>
        <ToolButton tone="primary" onClick={() => newEntry("receita")}>+ Receita</ToolButton>
        <ToolButton tone="primary" onClick={() => newEntry("despesa")}>+ Despesa</ToolButton>
        <ToolSep />
        <ToolButton
          disabled={selected.size !== 1}
          onClick={() => {
            const e = entries.find((x) => x.id === [...selected][0]);
            if (e) setEditing(e);
          }}
        >
          Alterar
        </ToolButton>
        <ToolButton
          disabled={selected.size === 0}
          onClick={() => {
            onChange(entries.map((e) => (selected.has(e.id) && !e.paidAt ? { ...e, paidAt: todayStr() } : e)));
            setSelected(new Set());
          }}
        >
          Baixar (marcar como realizado)
        </ToolButton>
        <ToolButton
          disabled={selected.size === 0}
          onClick={() => {
            onChange(entries.map((e) => (selected.has(e.id) ? { ...e, paidAt: "" } : e)));
            setSelected(new Set());
          }}
        >
          Estornar
        </ToolButton>
        <ToolButton
          tone="danger"
          disabled={selected.size === 0}
          onClick={() => {
            if (!confirm(`Excluir ${selected.size} lançamento(s)? Essa ação não pode ser desfeita.`)) return;
            onChange(entries.filter((e) => !selected.has(e.id)));
            setSelected(new Set());
          }}
        >
          Excluir
        </ToolButton>
        {selected.size > 0 && <span className="ml-auto px-2 text-xs text-nd-graphite/60">{selected.size} selecionado(s)</span>}
      </Toolbar>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Receitas realizadas" value={brl(recReal)} sub={`A receber: ${brl(recOpen)}`} tone="text-nd-green" />
        <Kpi label="Despesas realizadas" value={brl(desReal)} sub={`A pagar: ${brl(desOpen)}`} tone="text-red-700" />
        <Kpi label="Saldo realizado" value={brl(recReal - desReal)} sub="Recebido − pago" tone={recReal - desReal >= 0 ? "text-nd-green-dark" : "text-red-700"} />
        <Kpi
          label="Saldo previsto"
          value={brl(recReal + recOpen - desReal - desOpen)}
          sub={late ? `${late} lançamento(s) atrasado(s)` : "Realizado + a realizar"}
          tone="text-nd-graphite"
        />
      </div>

      <FilterBar activeCount={activeCount} onClear={() => setFilters(NO_FILTERS)} resultLabel={`${filtered.length} de ${entries.length} lançamentos`}>
        <SearchInput value={filters.q} onChange={(q) => setFilters((f) => ({ ...f, q }))} placeholder="Buscar descrição ou cliente…" />
        <SelectFilter label="Tipo" value={filters.type} onChange={(type) => setFilters((f) => ({ ...f, type }))}
          options={[{ value: "", label: "Todos" }, { value: "receita", label: "Receitas" }, { value: "despesa", label: "Despesas" }]} />
        <SelectFilter label="Situação" value={filters.situation} onChange={(situation) => setFilters((f) => ({ ...f, situation }))}
          options={[{ value: "", label: "Todas" }, { value: "realizado", label: "Realizado" }, { value: "a-realizar", label: "A realizar" }, { value: "atrasado", label: "Atrasado" }]} />
        <SelectFilter label="Categoria" value={filters.category} onChange={(category) => setFilters((f) => ({ ...f, category }))}
          options={[{ value: "", label: "Todas" }, ...categories.map((c) => ({ value: c, label: c }))]} />
        <label className="flex items-center gap-2 text-xs font-semibold text-nd-graphite/60">
          De
          <input type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
            className="rounded border border-black/10 bg-white px-2 py-1.5 text-sm font-normal text-nd-graphite" />
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-nd-graphite/60">
          Até
          <input type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
            className="rounded border border-black/10 bg-white px-2 py-1.5 text-sm font-normal text-nd-graphite" />
        </label>
      </FilterBar>

      <div className="overflow-x-auto rounded border border-black/10 bg-white">
        <table className="w-full min-w-[860px] border-collapse text-xs">
          <thead>
            <tr className="bg-nd-mist text-left text-nd-graphite/80">
              <th className="w-9 border-b border-black/10 px-3 py-2">
                <input type="checkbox" aria-label="Selecionar todos" checked={allSelected}
                  onChange={() => setSelected(allSelected ? new Set() : new Set(sorted.map((r) => r.id)))} />
              </th>
              {cols.map(([k, label, cls]) => (
                <th key={k} className={`border-b border-black/10 px-3 py-2 font-bold ${cls ?? ""}`}>
                  <button type="button" className="inline-flex items-center gap-1 hover:text-nd-green"
                    onClick={() => setSort({ col: k, dir: sort.col === k ? ((sort.dir * -1) as 1 | -1) : 1 })}>
                    {label}
                    {sort.col === k && <span>{sort.dir === 1 ? "▲" : "▼"}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((e, i) => {
              const s = situationOf(e);
              return (
                <tr key={e.id} onDoubleClick={() => setEditing(e)}
                  className={`${selected.has(e.id) ? "bg-nd-green/10" : i % 2 ? "bg-black/[0.02]" : ""} hover:bg-nd-green/5`}>
                  <td className="px-3 py-2">
                    <input type="checkbox" aria-label={`Selecionar ${e.description}`} checked={selected.has(e.id)} onChange={() => toggle(e.id)} />
                  </td>
                  <td className="px-3 py-2">
                    <span className={`font-bold ${e.type === "receita" ? "text-nd-green" : "text-red-700"}`}>{e.type === "receita" ? "Receita" : "Despesa"}</span>
                  </td>
                  <td className="px-3 py-2 font-semibold">
                    <button type="button" onClick={() => setEditing(e)} className="text-left hover:text-nd-green hover:underline">{e.description}</button>
                  </td>
                  <td className="px-3 py-2">{e.party || "—"}</td>
                  <td className="px-3 py-2">{e.category || "—"}</td>
                  <td className={`px-3 py-2 ${s === "atrasado" ? "font-semibold text-red-600" : ""}`}>{fmtDate(e.dueDate)}</td>
                  <td className="px-3 py-2">{fmtDate(e.paidAt)}</td>
                  <td className="px-3 py-2">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${SIT_STYLE[s]}`}>{SIT_LABEL(e)}</span>
                  </td>
                  <td className={`px-3 py-2 text-right font-semibold ${e.type === "receita" ? "text-nd-green-dark" : "text-red-700"}`}>
                    {e.type === "despesa" ? "− " : ""}{brl(e.amount)}
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-nd-graphite/50">
                  {entries.length === 0 ? "Nenhum lançamento ainda. Use “+ Receita” ou “+ Despesa” para começar." : "Nenhum registro encontrado com esses filtros."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="border-t border-black/10 bg-nd-mist px-3 py-1.5 text-[11px] text-nd-graphite/60">
          {sorted.length} registro(s) · clique duplo na linha para alterar
        </div>
      </div>

      {editing && <EntryModal initial={editing} onClose={() => setEditing(null)} onSave={save} />}
    </div>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub: string; tone: string }) {
  return (
    <div className="rounded border border-black/10 bg-white p-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-nd-graphite/50">{label}</p>
      <p className={`mt-1 text-xl font-extrabold ${tone}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-nd-graphite/55">{sub}</p>
    </div>
  );
}

function EntryModal({ initial, onClose, onSave }: { initial: Partial<FinanceEntry>; onClose: () => void; onSave: (e: Partial<FinanceEntry>) => void }) {
  const [e, setE] = useState<Partial<FinanceEntry>>(initial);
  const set = <K extends keyof FinanceEntry>(k: K, v: FinanceEntry[K]) => setE((p) => ({ ...p, [k]: v }));
  const type = e.type ?? "receita";
  const input = "mt-1 w-full rounded border border-black/15 px-3 py-2 text-sm outline-none focus:border-nd-green focus:ring-1 focus:ring-nd-green";
  const cats = Array.from(new Set([...FINANCE_CATEGORIES[type], ...(e.category ? [e.category] : [])]));
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onMouseDown={(ev) => ev.target === ev.currentTarget && onClose()}>
      <form
        onSubmit={(ev) => { ev.preventDefault(); onSave(e); }}
        className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-lg bg-white p-5 shadow-xl sm:rounded-lg"
      >
        <h2 className="text-base font-bold text-nd-green-dark">{e.id ? "Alterar" : "Novo"} lançamento — {type === "receita" ? "Receita" : "Despesa"}</h2>
        <label className="block text-sm font-medium">Descrição
          <input autoFocus required maxLength={140} value={e.description ?? ""} onChange={(ev) => set("description", ev.target.value)} className={input}
            placeholder={type === "receita" ? "Ex.: Aplicação fazenda Boa Vista" : "Ex.: Combustível do mês"} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">Tipo
            <select value={type} onChange={(ev) => { const t = ev.target.value as FinanceType; setE((p) => ({ ...p, type: t, category: FINANCE_CATEGORIES[t][0] })); }} className={input}>
              <option value="receita">Receita</option>
              <option value="despesa">Despesa</option>
            </select>
          </label>
          <label className="block text-sm font-medium">Valor (R$)
            <input required type="number" min="0" step="0.01" value={e.amount ?? ""} onChange={(ev) => set("amount", ev.target.value === "" ? (undefined as never) : Number(ev.target.value))} className={input} />
          </label>
          <label className="block text-sm font-medium">{type === "receita" ? "Cliente" : "Fornecedor"}
            <input maxLength={100} value={e.party ?? ""} onChange={(ev) => set("party", ev.target.value)} className={input} />
          </label>
          <label className="block text-sm font-medium">Categoria
            <select value={e.category ?? ""} onChange={(ev) => set("category", ev.target.value)} className={input}>
              {cats.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">Vencimento
            <input type="date" value={e.dueDate ?? ""} onChange={(ev) => set("dueDate", ev.target.value)} className={input} />
          </label>
          <label className="block text-sm font-medium">{type === "receita" ? "Recebido em" : "Pago em"} <span className="font-normal text-nd-graphite/50">(vazio = a realizar)</span>
            <input type="date" value={e.paidAt ?? ""} onChange={(ev) => set("paidAt", ev.target.value)} className={input} />
          </label>
        </div>
        <label className="block text-sm font-medium">Observações
          <textarea rows={2} maxLength={500} value={e.notes ?? ""} onChange={(ev) => set("notes", ev.target.value)} className={input} />
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={btnSecondary}>Cancelar</button>
          <button type="submit" className={btnPrimary}>Salvar</button>
        </div>
      </form>
    </div>
  );
}
