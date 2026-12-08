export type PaymentMethod = 'dinheiro' | 'pix' | 'cartao_debito' | 'cartao_credito';

export type FiadoStoredStatus = 'pendente' | 'pagou';

export type FiadoComputedStatus =
  | 'em_dia'
  | 'vence_hoje'
  | 'atrasado'
  | 'super_atrasado'
  | 'pagou';

export type ExpenseType = 'gasto' | 'investimento';

export type PeriodFilter = 'mes_atual' | 'mes_anterior' | '90_dias' | 'tudo';

export type ActiveTab = 'visao_geral' | 'produtos' | 'vendas' | 'fiado' | 'gastos';

export interface Product {
  id: string;
  ownerId: string;
  name: string;
  price: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Sale {
  id: string;
  ownerId: string;
  description: string;
  customerName: string;
  category: string;
  amount: number;
  costAmount: number;
  paymentMethod: PaymentMethod;
  saleDate: string; // YYYY-MM-DD
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FiadoEntry {
  id: string;
  ownerId: string;
  customerName: string;
  customerPhone: string;
  description: string;
  amount: number;
  paidAmount: number;
  saleDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: FiadoStoredStatus;
  paidDate: string; // YYYY-MM-DD or ''
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExpenseEntry {
  id: string;
  ownerId: string;
  entryType: ExpenseType;
  description: string;
  category: string;
  amount: number;
  entryDate: string; // YYYY-MM-DD
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialSummary {
  directSalesTotal: number;
  directSalesCost: number;
  directSalesCount: number;
  fiadoPaidTotal: number;
  fiadoPendingTotal: number;
  fiadoPendingCount: number;
  fiadoOverdueTotal: number;
  fiadoOverdueCount: number;
  fiadoSuperOverdueTotal: number;
  fiadoSuperOverdueCount: number;
  totalRevenueReceived: number;
  totalGastos: number;
  totalInvestimentos: number;
  lucroOperacional: number;
  saldoLiquidoCaixa: number;
  lucroProjetado: number;
  margemPercent: number;
}
