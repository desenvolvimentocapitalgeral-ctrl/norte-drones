// Tipos e constantes do Kanban — sem dependências de servidor, para poderem
// ser usados tanto no painel (client) quanto na API/store (server).

export type KanbanStatus = "a-realizar" | "em-andamento" | "realizado";
export type KanbanPriority = "alta" | "media" | "baixa";

export type KanbanTask = {
  id: string;
  title: string;
  description: string;
  status: KanbanStatus;
  category: string;
  priority: KanbanPriority;
  dueDate: string; // "" ou YYYY-MM-DD
  createdAt: string; // ISO
  completedAt: string; // "" ou ISO (preenchido ao ir para "Realizado")
};

export const KANBAN_COLUMNS: {
  key: KanbanStatus;
  label: string;
  hint: string;
}[] = [
  { key: "a-realizar", label: "A realizar", hint: "Ainda não começou" },
  { key: "em-andamento", label: "Em andamento", hint: "Sendo feito agora" },
  { key: "realizado", label: "Realizado", hint: "Concluído" },
];

export const KANBAN_CATEGORIES = [
  "Post",
  "Vídeo",
  "Serviço / Operação",
  "Comercial",
  "Site",
  "Outro",
] as const;

export const KANBAN_PRIORITIES: { key: KanbanPriority; label: string }[] = [
  { key: "alta", label: "Alta" },
  { key: "media", label: "Média" },
  { key: "baixa", label: "Baixa" },
];

export const KANBAN_STATUSES: KanbanStatus[] = KANBAN_COLUMNS.map((c) => c.key);
