"use client";

import type { ReactNode } from "react";

/** Título da janela (estilo ERP): título + descrição, ações à direita. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-2 border-b border-black/10 pb-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-lg font-bold text-nd-green-dark">{title}</h1>
        {description && <p className="mt-0.5 text-xs text-nd-graphite/65">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Barra de ferramentas (Incluir / Alterar / Excluir…), como nos browses TOTVS. */
export function Toolbar({ children }: { children: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1 rounded border border-black/10 bg-white px-2 py-1.5">
      {children}
    </div>
  );
}

export function ToolButton({
  children,
  onClick,
  disabled,
  tone = "default",
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: "default" | "primary" | "danger";
  title?: string;
}) {
  const t = {
    default: "text-nd-graphite hover:bg-black/5",
    primary: "bg-nd-green-dark text-white hover:bg-nd-green",
    danger: "text-red-700 hover:bg-red-50",
  }[tone];
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${t}`}
    >
      {children}
    </button>
  );
}

export function ToolSep() {
  return <span className="mx-1 h-5 w-px bg-black/10" />;
}

/** Barra de filtros padrão, igual em todas as abas. */
export function FilterBar({
  children,
  activeCount,
  onClear,
  resultLabel,
}: {
  children: ReactNode;
  activeCount: number;
  onClear: () => void;
  resultLabel?: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 rounded border border-black/10 bg-white p-2.5">
      {children}
      <div className="ml-auto flex items-center gap-3">
        {resultLabel && (
          <span className="text-xs text-nd-graphite/60">{resultLabel}</span>
        )}
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-nd-green hover:bg-nd-green/10"
          >
            Limpar filtros ({activeCount})
          </button>
        )}
      </div>
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Buscar…",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
      <svg
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-nd-graphite/40"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <circle cx="9" cy="9" r="6" />
        <path d="m14 14 4 4" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-lg border border-black/10 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-nd-green focus:ring-1 focus:ring-nd-green"
      />
    </div>
  );
}

export function SelectFilter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex items-center gap-2 text-xs font-semibold text-nd-graphite/60">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-black/10 bg-white px-2.5 py-2 text-sm font-normal text-nd-graphite outline-none focus:border-nd-green focus:ring-1 focus:ring-nd-green"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Chips<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
            value === o.value
              ? "bg-nd-green-dark text-white"
              : "bg-black/5 text-nd-graphite/80 hover:bg-black/10"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded border border-black/10 bg-white p-5 ${className}`}>
      {children}
    </div>
  );
}

export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded bg-nd-green-dark px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-nd-green disabled:opacity-60";
export const btnSecondary =
  "inline-flex items-center justify-center gap-1.5 rounded border border-black/15 bg-white px-3.5 py-1.5 text-xs font-medium text-nd-graphite transition hover:bg-black/5 disabled:opacity-60";
