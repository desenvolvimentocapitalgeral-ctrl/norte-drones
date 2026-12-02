"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SiteContacts } from "@/lib/content-store";
import type { SiteImageKey } from "@/lib/site-image-fields";
import type { KanbanTask } from "@/lib/kanban-types";
import type { FinanceEntry } from "@/lib/finance-types";
import { FinancePanel } from "./FinancePanel";
import { PostGenerator } from "./PostGenerator";
import { VideoGenerator } from "./VideoGenerator";
import { KanbanBoard } from "./KanbanBoard";
import { Overview } from "./Overview";
import { PremissasPanel } from "./PremissasPanel";
import { ImagesPanel } from "./ImagesPanel";
import { PageHeader } from "./ui";

const EMPTY: SiteContacts = {
  whatsappNumber: "",
  whatsappMessage: "",
  phone: "",
  email: "",
  instagramHandle: "",
  instagramUrl: "",
  address: "",
  areaServed: "",
};

type TabKey = "visao-geral" | "kanban" | "financeiro" | "posts" | "video" | "imagens" | "premissas";

const NAV: { group: string; items: { key: TabKey; label: string; icon: string }[] }[] = [
  {
    group: "Gestão",
    items: [
      { key: "visao-geral", label: "Visão geral", icon: "M3 12 12 4l9 8M5 10v10h5v-6h4v6h5V10" },
      { key: "kanban", label: "Kanban", icon: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z" },
    ],
  },
  {
    group: "Financeiro",
    items: [{ key: "financeiro", label: "Lançamentos", icon: "M4 7h16v12H4zM4 11h16M8 15h3" }],
  },
  {
    group: "Conteúdo",
    items: [
      { key: "posts", label: "Posts", icon: "M4 5h16v14H4zM4 15l5-4 4 3 3-2 4 3" },
      { key: "video", label: "Vídeo", icon: "M3 6h12v12H3zM15 10l6-3v10l-6-3" },
      { key: "imagens", label: "Imagens", icon: "M4 4h16v16H4zM8 10a1.5 1.5 0 1 0 0-.01M4 17l5-5 4 4 3-3 4 4" },
    ],
  },
  {
    group: "Configurações",
    items: [{ key: "premissas", label: "Premissas", icon: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" }],
  },
];

const TITLES: Record<TabKey, string> = {
  "visao-geral": "Visão geral",
  kanban: "Kanban",
  financeiro: "Financeiro",
  posts: "Posts",
  video: "Vídeo",
  imagens: "Imagens",
  premissas: "Premissas",
};

function NavIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export default function AdminDashboard({
  siteImages,
}: {
  siteImages: Record<SiteImageKey, string>;
}) {
  const router = useRouter();
  const [tab, setTabState] = useState<TabKey>("visao-geral");
  const [menuOpen, setMenuOpen] = useState(false);
  const [saved, setSaved] = useState<SiteContacts>(EMPTY);
  const [form, setForm] = useState<SiteContacts>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [tasks, setTasks] = useState<KanbanTask[]>([]);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const saveSeq = useRef(0);
  const [entries, setEntries] = useState<FinanceEntry[]>([]);
  const [finSaveState, setFinSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const finSeq = useRef(0);
  const [openTabs, setOpenTabs] = useState<TabKey[]>(["visao-geral"]);
  const [collapsed, setCollapsed] = useState(false);
  const [menuQuery, setMenuQuery] = useState("");
  const [now, setNow] = useState("");

  const setTab = useCallback((t: TabKey) => {
    setTabState(t);
    setOpenTabs((o) => (o.includes(t) ? o : [...o, t]));
    setMenuOpen(false);
    try {
      window.history.replaceState(null, "", `#${t}`);
    } catch {}
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const h = window.location.hash.replace("#", "") as TabKey;
    if (h in TITLES) {
      setTabState(h);
      setOpenTabs((o) => (o.includes(h) ? o : [...o, h]));
    }
    const tick = () => setNow(new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }));
    tick();
    setInterval(tick, 30000);
    Promise.all([
      fetch("/api/admin/content").then((r) => r.json()),
      fetch("/api/admin/kanban").then((r) => r.json()),
      fetch("/api/admin/finance").then((r) => r.json()),
    ])
      .then(([content, kanban, finance]) => {
        if (finance?.entries) setEntries(finance.entries);
        if (content?.contacts) {
          setSaved(content.contacts);
          setForm(content.contacts);
        }
        if (kanban?.tasks) setTasks(kanban.tasks);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSaveContacts() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contacts: form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Erro ao salvar." });
        return;
      }
      setSaved(data.content.contacts);
      setForm(data.content.contacts);
      setMessage({ type: "ok", text: "Premissas atualizadas com sucesso." });
      setTimeout(() => setMessage(null), 4000);
    } catch {
      setMessage({ type: "error", text: "Erro de conexão ao salvar." });
    } finally {
      setSaving(false);
    }
  }

  function handleTasksChange(next: KanbanTask[]) {
    setTasks(next);
    setSaveState("saving");
    const seq = ++saveSeq.current;
    fetch("/api/admin/kanban", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tasks: next }),
    })
      .then((r) => {
        if (seq !== saveSeq.current) return;
        setSaveState(r.ok ? "saved" : "error");
        if (r.ok) setTimeout(() => seq === saveSeq.current && setSaveState("idle"), 2500);
      })
      .catch(() => seq === saveSeq.current && setSaveState("error"));
  }

  function handleEntriesChange(next: FinanceEntry[]) {
    setEntries(next);
    setFinSaveState("saving");
    const seq = ++finSeq.current;
    fetch("/api/admin/finance", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries: next }),
    })
      .then((r) => {
        if (seq !== finSeq.current) return;
        setFinSaveState(r.ok ? "saved" : "error");
        if (r.ok) setTimeout(() => seq === finSeq.current && setFinSaveState("idle"), 2500);
      })
      .catch(() => seq === finSeq.current && setFinSaveState("error"));
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  if (loading) {
    return <div className="p-8 text-sm text-nd-graphite/60">Carregando…</div>;
  }

  const q = menuQuery.trim().toLowerCase();
  const pending = tasks.filter((t) => t.status !== "realizado").length;

  function closeTab(t: TabKey) {
    const rest = openTabs.filter((x) => x !== t);
    setOpenTabs(rest);
    if (tab === t) setTab(rest[rest.length - 1] ?? "visao-geral");
  }

  const menu = (compact: boolean) => (
    <nav className="h-full overflow-y-auto bg-white py-2 text-nd-graphite">
      {NAV.map((g) => {
        const items = g.items.filter((it) => !q || it.label.toLowerCase().includes(q) || g.group.toLowerCase().includes(q));
        if (items.length === 0) return null;
        return (
          <div key={g.group} className="mb-2">
            {!compact && (
              <p className="px-4 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-nd-graphite/45">{g.group}</p>
            )}
            {compact && <div className="mx-3 my-1 border-t border-black/5" />}
            {items.map((it) => (
              <button
                key={it.key}
                type="button"
                title={it.label}
                onClick={() => setTab(it.key)}
                aria-current={tab === it.key ? "page" : undefined}
                className={`flex w-full items-center gap-3 border-l-4 py-2 text-[13px] font-medium transition ${
                  compact ? "justify-center px-0" : "px-4"
                } ${
                  tab === it.key
                    ? "border-nd-green bg-nd-green/10 font-semibold text-nd-green-dark"
                    : "border-transparent text-nd-graphite/80 hover:bg-black/5"
                }`}
              >
                <NavIcon d={it.icon} />
                {!compact && it.label}
                {!compact && it.key === "kanban" && pending > 0 && (
                  <span className="ml-auto rounded bg-nd-amber px-1.5 py-0.5 text-[10px] font-bold text-nd-green-dark">{pending}</span>
                )}
              </button>
            ))}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      {/* Barra superior global (estilo ERP) */}
      <header className="z-30 flex h-12 shrink-0 items-center gap-3 bg-nd-green-dark px-3 text-white shadow">
        <button
          type="button"
          aria-label="Menu"
          onClick={() => (window.innerWidth >= 1024 ? setCollapsed((c) => !c) : setMenuOpen(true))}
          className="rounded p-1.5 hover:bg-white/10"
        >
          <NavIcon d="M4 6h16M4 12h16M4 18h16" />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={siteImages.logoDark} alt="Norte Drones" className="h-7 w-auto" />
        <span className="hidden border-l border-white/25 pl-3 text-xs font-semibold tracking-wide text-white/80 sm:inline">
          Gestão Norte Drones
        </span>
        <div className="relative ml-auto hidden w-64 md:block">
          <input
            value={menuQuery}
            onChange={(e) => setMenuQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const first = NAV.flatMap((g) => g.items).find((it) => it.label.toLowerCase().includes(q));
                if (first) {
                  setTab(first.key);
                  setMenuQuery("");
                }
              }
            }}
            placeholder="Buscar no menu… (Enter abre)"
            className="w-full rounded bg-white/10 px-3 py-1.5 text-xs text-white placeholder-white/50 outline-none focus:bg-white/20"
          />
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="rounded px-2.5 py-1.5 text-xs font-semibold hover:bg-white/10 max-md:ml-auto">
          Ver site
        </a>
        <div className="flex items-center gap-2 border-l border-white/25 pl-3">
          <span className="hidden h-7 w-7 items-center justify-center rounded-full bg-nd-amber text-xs font-bold text-nd-green-dark sm:flex">A</span>
          <span className="hidden text-xs sm:inline">Administrador</span>
          <button type="button" onClick={handleLogout} className="rounded px-2.5 py-1.5 text-xs font-semibold hover:bg-white/10">
            Sair
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Menu lateral recolhível (desktop) */}
        <aside className={`hidden shrink-0 border-r border-black/10 transition-all lg:block ${collapsed ? "w-14" : "w-56"}`}>
          {menu(collapsed)}
        </aside>
        {menuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/50" onClick={() => setMenuOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-60 shadow-xl">{menu(false)}</aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Abas de janelas abertas */}
          <div className="flex shrink-0 items-end gap-0.5 overflow-x-auto border-b border-black/10 bg-nd-mist px-2 pt-1.5">
            {openTabs.map((t) => (
              <div
                key={t}
                className={`flex items-center rounded-t border border-b-0 text-xs ${
                  tab === t ? "border-black/10 bg-white font-semibold text-nd-green-dark" : "border-transparent text-nd-graphite/70 hover:bg-black/5"
                }`}
              >
                <button type="button" onClick={() => setTab(t)} className="px-3 py-2">
                  {TITLES[t]}
                </button>
                {t !== "visao-geral" && (
                  <button type="button" aria-label={`Fechar ${TITLES[t]}`} onClick={() => closeTab(t)} className="mr-1 rounded px-1.5 py-0.5 text-nd-graphite/50 hover:bg-black/10 hover:text-nd-graphite">
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <main className="min-h-0 flex-1 overflow-y-auto bg-white px-4 py-4 sm:px-6">
            <div className="mx-auto max-w-7xl">
              <p className="mb-3 text-[11px] font-medium text-nd-graphite/50">
                Início <span className="mx-1">›</span> {NAV.find((g) => g.items.some((i) => i.key === tab))?.group}{" "}
                <span className="mx-1">›</span> <span className="text-nd-graphite/80">{TITLES[tab]}</span>
              </p>
        {tab === "visao-geral" && <Overview tasks={tasks} contacts={saved} go={setTab} />}
        {tab === "kanban" && <KanbanBoard tasks={tasks} onChange={handleTasksChange} saveState={saveState} />}
        {tab === "financeiro" && <FinancePanel entries={entries} onChange={handleEntriesChange} saveState={finSaveState} />}
        {tab === "premissas" && (
          <PremissasPanel saved={saved} draft={form} setDraft={setForm} onSave={handleSaveContacts} saving={saving} message={message} />
        )}
        {tab === "imagens" && <ImagesPanel siteImages={siteImages} />}
        {tab === "posts" && (
          <>
            <PageHeader title="Posts" description="Gere posts para redes sociais a partir dos modelos." />
            <PostGenerator siteImages={siteImages} contacts={saved} />
          </>
        )}
        {tab === "video" && (
          <>
            <PageHeader title="Vídeo" description="Gere vídeos curtos para Reels e Stories." />
            <VideoGenerator siteImages={siteImages} contacts={saved} />
          </>
        )}
            </div>
          </main>
        </div>
      </div>

      {/* Barra de status */}
      <footer className="flex h-7 shrink-0 items-center gap-4 border-t border-black/10 bg-nd-mist px-3 text-[11px] text-nd-graphite/70">
        <span>● Conectado</span>
        <span className="hidden sm:inline">Usuário: Administrador</span>
        <span className="hidden sm:inline">Pendências: {pending}</span>
        <span className="ml-auto">
          {saveState === "saving" ? "Salvando…" : saveState === "saved" ? "✓ Salvo" : saveState === "error" ? "Erro ao salvar" : ""}
        </span>
        <span>{now}</span>
      </footer>
    </div>
  );
}
