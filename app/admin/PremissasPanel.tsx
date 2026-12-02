"use client";

import { useMemo, useState } from "react";
import type { SiteContacts } from "@/lib/content-store";
import { formatPhoneBR } from "./phoneFormat";
import {
  btnPrimary,
  btnSecondary,
  Card,
  Chips,
  FilterBar,
  PageHeader,
  SearchInput,
} from "./ui";

type FieldDef = {
  key: keyof SiteContacts;
  label: string;
  placeholder: string;
  help?: string;
  type?: string;
  textarea?: boolean;
};

const SECTIONS: { id: string; title: string; description: string; fields: FieldDef[] }[] = [
  {
    id: "atendimento",
    title: "Atendimento por WhatsApp",
    description: "Usado no botão flutuante do site e no QR code dos posts.",
    fields: [
      {
        key: "whatsappNumber",
        label: "Número de WhatsApp",
        placeholder: "Ex.: 5563999999999",
        help: "Com DDI e DDD, apenas números.",
      },
      {
        key: "whatsappMessage",
        label: "Mensagem padrão",
        placeholder: "Olá! Vim pelo site da Norte Drones...",
        textarea: true,
      },
    ],
  },
  {
    id: "contato",
    title: "Contato",
    description: "Aparece no cabeçalho, rodapé e seção de contato do site.",
    fields: [
      { key: "phone", label: "Telefone", placeholder: "(63) 99999-9999" },
      { key: "email", label: "E-mail", placeholder: "contato@nortedrones.com.br", type: "email" },
      { key: "address", label: "Endereço", placeholder: "Porto Nacional - TO" },
    ],
  },
  {
    id: "redes",
    title: "Redes sociais",
    description: "Links exibidos no site e nos materiais.",
    fields: [
      { key: "instagramHandle", label: "Instagram (usuário)", placeholder: "@nortedrones" },
      { key: "instagramUrl", label: "Instagram (link completo)", placeholder: "https://instagram.com/nortedrones" },
    ],
  },
  {
    id: "atuacao",
    title: "Área de atuação",
    description: "Região atendida, mostrada no site.",
    fields: [
      {
        key: "areaServed",
        label: "Texto exibido no site",
        placeholder: "Porto Nacional, Palmas e região (Tocantins)",
      },
    ],
  },
];

export function PremissasPanel({
  saved,
  draft,
  setDraft,
  onSave,
  saving,
  message,
}: {
  saved: SiteContacts;
  draft: SiteContacts;
  setDraft: (c: SiteContacts) => void;
  onSave: () => void;
  saving: boolean;
  message: { type: "ok" | "error"; text: string } | null;
}) {
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("todas");

  const dirtyKeys = (Object.keys(draft) as (keyof SiteContacts)[]).filter((k) => draft[k] !== saved[k]);
  const dirty = dirtyKeys.length > 0;
  const activeCount = (query ? 1 : 0) + (section !== "todas" ? 1 : 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SECTIONS.filter((s) => section === "todas" || s.id === section)
      .map((s) => ({
        ...s,
        fields: s.fields.filter(
          (f) =>
            !q ||
            f.label.toLowerCase().includes(q) ||
            s.title.toLowerCase().includes(q) ||
            draft[f.key].toLowerCase().includes(q)
        ),
      }))
      .filter((s) => s.fields.length > 0);
  }, [query, section, draft]);

  function update(key: keyof SiteContacts, value: string) {
    setDraft({ ...draft, [key]: key === "phone" ? formatPhoneBR(value) : value });
  }

  return (
    <div>
      <PageHeader
        title="Premissas"
        description="Dados-base da empresa. Tudo aqui é editável e alimenta o site, os posts e os vídeos."
        actions={
          <>
            {dirty && (
              <button type="button" className={btnSecondary} onClick={() => setDraft(saved)} disabled={saving}>
                Descartar
              </button>
            )}
            <button type="button" className={btnPrimary} onClick={onSave} disabled={saving || !dirty}>
              {saving ? "Salvando…" : "Salvar alterações"}
            </button>
          </>
        }
      />

      <FilterBar
        activeCount={activeCount}
        onClear={() => {
          setQuery("");
          setSection("todas");
        }}
      >
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar premissa…" />
        <Chips
          value={section}
          onChange={setSection}
          options={[{ value: "todas", label: "Todas" }, ...SECTIONS.map((s) => ({ value: s.id, label: s.title.replace("Atendimento por ", "") }))]}
        />
      </FilterBar>

      {message && (
        <p
          role="status"
          className={`mb-4 rounded-lg px-4 py-2.5 text-sm font-medium ${
            message.type === "ok" ? "bg-nd-green/10 text-nd-green-dark" : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </p>
      )}
      {dirty && !message && (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800">
          Você tem {dirtyKeys.length} alteração(ões) não salva(s).
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {visible.map((s) => (
          <Card key={s.id}>
            <h2 className="text-base font-bold text-nd-green-dark">{s.title}</h2>
            <p className="mt-0.5 text-xs text-nd-graphite/60">{s.description}</p>
            <div className="mt-4 space-y-4">
              {s.fields.map((f) => (
                <label key={f.key} className="block text-sm font-medium text-nd-graphite">
                  <span className="flex items-center gap-2">
                    {f.label}
                    {draft[f.key] !== saved[f.key] && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                        alterado
                      </span>
                    )}
                  </span>
                  {f.textarea ? (
                    <textarea
                      rows={3}
                      value={draft[f.key]}
                      placeholder={f.placeholder}
                      onChange={(e) => update(f.key, e.target.value)}
                      className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm outline-none focus:border-nd-green focus:ring-1 focus:ring-nd-green"
                    />
                  ) : (
                    <input
                      type={f.type ?? "text"}
                      value={draft[f.key]}
                      placeholder={f.placeholder}
                      onChange={(e) => update(f.key, e.target.value)}
                      className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-sm outline-none focus:border-nd-green focus:ring-1 focus:ring-nd-green"
                    />
                  )}
                  {f.help && <span className="mt-1 block text-xs font-normal text-nd-graphite/50">{f.help}</span>}
                </label>
              ))}
            </div>
          </Card>
        ))}
        {visible.length === 0 && (
          <p className="text-sm text-nd-graphite/60">Nenhuma premissa encontrada com esses filtros.</p>
        )}
      </div>
    </div>
  );
}
