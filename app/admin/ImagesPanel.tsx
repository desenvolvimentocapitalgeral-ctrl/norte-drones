"use client";

import { useMemo, useState } from "react";
import { SITE_IMAGE_FIELDS, SiteImageKey } from "@/lib/site-image-fields";
import { Card, Chips, FilterBar, PageHeader, SearchInput } from "./ui";

function kindOf(key: SiteImageKey): "fotos" | "logos" {
  return key.startsWith("logo") ? "logos" : "fotos";
}

export function ImagesPanel({ siteImages }: { siteImages: Record<SiteImageKey, string> }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"todas" | "fotos" | "logos">("todas");
  const activeCount = (query ? 1 : 0) + (kind !== "todas" ? 1 : 0);

  const fields = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SITE_IMAGE_FIELDS.filter(
      (f) => (kind === "todas" || kindOf(f.key) === kind) && (!q || f.label.toLowerCase().includes(q))
    );
  }, [query, kind]);

  return (
    <div>
      <PageHeader
        title="Imagens do site"
        description="Envie uma nova imagem para substituir a atual. A troca aparece no site após a página recarregar."
      />
      <FilterBar
        activeCount={activeCount}
        onClear={() => {
          setQuery("");
          setKind("todas");
        }}
        resultLabel={`${fields.length} de ${SITE_IMAGE_FIELDS.length} imagens`}
      >
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar imagem…" />
        <Chips
          value={kind}
          onChange={setKind}
          options={[
            { value: "todas", label: "Todas" },
            { value: "fotos", label: "Fotos" },
            { value: "logos", label: "Logos" },
          ]}
        />
      </FilterBar>
      <div className="grid gap-4 md:grid-cols-2">
        {fields.map((f) => (
          <ImageCard key={f.key} imageKey={f.key} label={f.label} accept={f.accept} initialUrl={siteImages[f.key]} />
        ))}
        {fields.length === 0 && (
          <p className="text-sm text-nd-graphite/60">Nenhuma imagem encontrada com esses filtros.</p>
        )}
      </div>
    </div>
  );
}

function ImageCard({
  imageKey,
  label,
  accept,
  initialUrl,
}: {
  imageKey: SiteImageKey;
  label: string;
  accept: string;
  initialUrl: string;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const isLogo = kindOf(imageKey) === "logos";

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append("key", imageKey);
      formData.append("file", file);
      const res = await fetch("/api/admin/images", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Erro ao enviar imagem." });
        return;
      }
      setUrl(URL.createObjectURL(file));
      setMessage({ type: "ok", text: "Imagem atualizada com sucesso." });
    } catch {
      setMessage({ type: "error", text: "Erro de conexão ao enviar imagem." });
    } finally {
      setUploading(false);
    }
  }

  return (
    <Card className="flex flex-col gap-4">
      <div
        className={`flex h-40 items-center justify-center overflow-hidden rounded ring-1 ring-black/5 ${
          imageKey === "logoDark" ? "bg-nd-green-dark" : "bg-nd-mist"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label} className={isLogo ? "max-h-24 max-w-[80%] object-contain" : "h-full w-full object-cover"} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-nd-graphite">{label}</p>
          <p className="text-xs text-nd-graphite/50">{isLogo ? "Logo" : "Foto"}</p>
          {message && (
            <p className={`mt-1 text-xs font-medium ${message.type === "ok" ? "text-nd-green" : "text-red-600"}`}>
              {message.text}
            </p>
          )}
        </div>
        <label className="inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-black/10 px-4 py-2 text-sm font-medium text-nd-graphite hover:bg-black/5">
          {uploading ? "Enviando…" : "Trocar imagem"}
          <input type="file" accept={accept} onChange={handleFileChange} disabled={uploading} className="hidden" />
        </label>
      </div>
    </Card>
  );
}
