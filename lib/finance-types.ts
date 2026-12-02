// Tipos do módulo Financeiro (sem dependências de servidor).
export type FinanceType = "receita" | "despesa";

export type FinanceEntry = {
  id: string;
  type: FinanceType;
  description: string;
  party: string; // cliente (receita) ou fornecedor (despesa)
  category: string;
  amount: number; // em reais
  dueDate: string; // vencimento YYYY-MM-DD
  paidAt: string; // "" = a realizar (em aberto); YYYY-MM-DD = realizado
  notes: string;
  createdAt: string;
};

export const FINANCE_CATEGORIES: Record<FinanceType, string[]> = {
  receita: ["Aplicação de defensivos", "Distribuição de sólidos", "Adubação foliar", "Outros serviços", "Outras receitas"],
  despesa: ["Combustível", "Insumos", "Manutenção de drones", "Baterias e peças", "Pessoal", "Impostos", "Marketing", "Outras despesas"],
};
