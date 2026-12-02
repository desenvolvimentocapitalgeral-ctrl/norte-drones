"use client";

import { useMemo, useState } from "react";
import { Chips, SearchInput } from "./ui";

type TemplateOption = { key: string; label: string; needsPhoto: boolean };

/** Seletor de modelo com busca e filtro (com foto / sem foto). */
export function TemplatePicker<K extends string>({
  templates,
  value,
  onChange,
  disabled = false,
}: {
  templates: { key: K; label: string; needsPhoto: boolean }[];
  value: K;
  onChange: (k: K) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"todos" | "foto" | "sem-foto">("todos");

  const list = useMemo<TemplateOption[]>(() => {
    const q = query.trim().toLowerCase();
    return templates.filter((t) => {
      if (kind === "foto" && !t.needsPhoto) return false;
      if (kind === "sem-foto" && t.needsPhoto) return false;
      return !q || t.label.toLowerCase().includes(q);
    });
  }, [templates, query, kind]);

  const active = (query ? 1 : 0) + (kind !== "todos" ? 1 : 0);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar modelo…" />
        <Chips
          value={kind}
          onChange={setKind}
          options={[
            { value: "todos", label: "Todos" },
            { value: "foto", label: "Com foto" },
            { value: "sem-foto", label: "Sem foto" },
          ]}
        />
        {active > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setKind("todos");
            }}
            className="text-xs font-semibold text-nd-green hover:underline"
          >
            Limpar
          </button>
        )}
        <span className="ml-auto text-xs text-nd-graphite/60">
          {list.length} de {templates.length} modelos
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {list.map((t) => (
          <button
            key={t.key}
            type="button"
            disabled={disabled}
            onClick={() => onChange(t.key as K)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
              value === t.key
                ? "bg-nd-green-dark text-white"
                : "bg-black/5 text-nd-graphite hover:bg-black/10"
            }`}
          >
            {t.label}
          </button>
        ))}
        {list.length === 0 && (
          <p className="text-sm text-nd-graphite/60">Nenhum modelo encontrado com esses filtros.</p>
        )}
      </div>
    </div>
  );
}
