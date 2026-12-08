import type {
  ExpenseEntry,
  FiadoComputedStatus,
  FiadoEntry,
  FinancialSummary,
  PaymentMethod,
  PeriodFilter,
  Sale,
} from '../types/finance';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  cartao_debito: 'Cartão Débito',
  cartao_credito: 'Cartão Crédito',
};

export const SALE_CATEGORIES = [
  'Produtos',
  'Serviços',
  'Alimentação',
  'Vestuário',
  'Encomendas',
  'Outros',
];

export const GASTO_CATEGORIES = [
  'Aluguel e Contas',
  'Mercadoria / Insumos',
  'Transporte / Entrega',
  'Embalagens',
  'Impostos e Taxas',
  'Manutenção',
  'Outros Gastos',
];

export const INVESTIMENTO_CATEGORIES = [
  'Estoque Estratégico',
  'Equipamentos / Ferramentas',
  'Marketing e Divulgação',
  'Reforma / Estrutura',
  'Capacitação / Software',
  'Outros Investimentos',
];

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const ry = dt.getFullYear();
  const rm = String(dt.getMonth() + 1).padStart(2, '0');
  const rd = String(dt.getDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function formatDateBR(dateISO: string): string {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return '—';
  const [y, m, d] = dateISO.split('-');
  return `${d}/${m}/${y}`;
}

export function diffDaysFromToday(targetDateISO: string): number {
  const todayISO = getTodayISO();
  const [ty, tm, td] = todayISO.split('-').map(Number);
  const [dy, dm, dd] = targetDateISO.split('-').map(Number);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  const targetUtc = Date.UTC(dy, dm - 1, dd);
  return Math.round((todayUtc - targetUtc) / (1000 * 60 * 60 * 24));
}

export function computeFiadoStatus(fiado: Pick<FiadoEntry, 'status' | 'dueDate'>): {
  status: FiadoComputedStatus;
  daysOverdue: number;
  label: string;
  detail: string;
} {
  if (fiado.status === 'pagou') {
    return {
      status: 'pagou',
      daysOverdue: 0,
      label: 'Pagou',
      detail: 'Quitado',
    };
  }

  const daysPastDue = diffDaysFromToday(fiado.dueDate);

  if (daysPastDue < 0) {
    const remaining = Math.abs(daysPastDue);
    return {
      status: 'em_dia',
      daysOverdue: 0,
      label: 'Em dia',
      detail: remaining === 1 ? 'Vence amanhã' : `Vence em ${remaining} dias`,
    };
  }

  if (daysPastDue === 0) {
    return {
      status: 'vence_hoje',
      daysOverdue: 0,
      label: 'Vence hoje',
      detail: 'Vencimento hoje',
    };
  }

  if (daysPastDue <= 15) {
    return {
      status: 'atrasado',
      daysOverdue: daysPastDue,
      label: 'Atrasado',
      detail: daysPastDue === 1 ? '1 dia atrasado' : `${daysPastDue} dias atrasado`,
    };
  }

  return {
    status: 'super_atrasado',
    daysOverdue: daysPastDue,
    label: 'Super atrasado',
    detail: `${daysPastDue} dias em atraso`,
  };
}

export function matchesPeriodFilter(dateISO: string, period: PeriodFilter): boolean {
  if (period === 'tudo') return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return false;

  const today = new Date();
  const [y, m, d] = dateISO.split('-').map(Number);
  const target = new Date(y, m - 1, d);

  if (period === 'mes_atual') {
    return target.getFullYear() === today.getFullYear() && target.getMonth() === today.getMonth();
  }

  if (period === 'mes_anterior') {
    const prevMonth = today.getMonth() === 0 ? 11 : today.getMonth() - 1;
    const prevYear = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
    return target.getFullYear() === prevYear && target.getMonth() === prevMonth;
  }

  // 90_dias
  const cutoff = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 90);
  return target >= cutoff;
}

export function computeFinancialSummary(
  sales: Sale[],
  fiados: FiadoEntry[],
  expenses: ExpenseEntry[]
): FinancialSummary {
  const directSalesTotal = sales.reduce((acc, s) => acc + s.amount, 0);
  const directSalesCost = sales.reduce((acc, s) => acc + (s.costAmount || 0), 0);

  let fiadoPaidTotal = 0;
  let fiadoPendingTotal = 0;
  let fiadoPendingCount = 0;
  let fiadoOverdueTotal = 0;
  let fiadoOverdueCount = 0;
  let fiadoSuperOverdueTotal = 0;
  let fiadoSuperOverdueCount = 0;

  for (const f of fiados) {
    fiadoPaidTotal += f.paidAmount;
    const remaining = Math.max(0, f.amount - f.paidAmount);
    if (f.status === 'pendente' && remaining > 0) {
      fiadoPendingTotal += remaining;
      fiadoPendingCount += 1;
      const computed = computeFiadoStatus(f);
      if (computed.status === 'atrasado') {
        fiadoOverdueTotal += remaining;
        fiadoOverdueCount += 1;
      } else if (computed.status === 'super_atrasado') {
        fiadoOverdueTotal += remaining;
        fiadoOverdueCount += 1;
        fiadoSuperOverdueTotal += remaining;
        fiadoSuperOverdueCount += 1;
      }
    }
  }

  const totalGastos = expenses
    .filter((e) => e.entryType === 'gasto')
    .reduce((acc, e) => acc + e.amount, 0);

  const totalInvestimentos = expenses
    .filter((e) => e.entryType === 'investimento')
    .reduce((acc, e) => acc + e.amount, 0);

  const totalRevenueReceived = directSalesTotal + fiadoPaidTotal;
  const lucroOperacional = totalRevenueReceived - directSalesCost - totalGastos;
  const saldoLiquidoCaixa = lucroOperacional - totalInvestimentos;
  const lucroProjetado = lucroOperacional + fiadoPendingTotal;
  const margemPercent =
    totalRevenueReceived > 0 ? (lucroOperacional / totalRevenueReceived) * 100 : 0;

  return {
    directSalesTotal,
    directSalesCost,
    directSalesCount: sales.length,
    fiadoPaidTotal,
    fiadoPendingTotal,
    fiadoPendingCount,
    fiadoOverdueTotal,
    fiadoOverdueCount,
    fiadoSuperOverdueTotal,
    fiadoSuperOverdueCount,
    totalRevenueReceived,
    totalGastos,
    totalInvestimentos,
    lucroOperacional,
    saldoLiquidoCaixa,
    lucroProjetado,
    margemPercent,
  };
}
