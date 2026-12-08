import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Clock,
  Plus,
} from 'lucide-react';
import type {
  ActiveTab,
  FiadoEntry,
  FinancialSummary,
  Product,
  Sale,
} from '../types/finance';
import {
  computeFiadoStatus,
  formatBRL,
  formatDateBR,
  PAYMENT_METHOD_LABELS,
} from '../utils/finance';
import type { ModalKind } from './EntryModal';

interface OverviewViewProps {
  summary: FinancialSummary;
  sales: Sale[];
  fiados: FiadoEntry[];
  products: Product[];
  onNavigate: (tab: ActiveTab) => void;
  onOpenNew: (kind: ModalKind, product?: Product) => void;
  onOpenFiadoPay: (fiado: FiadoEntry) => void;
}

export function OverviewView({
  summary,
  sales,
  fiados,
  products,
  onNavigate,
  onOpenNew,
  onOpenFiadoPay,
}: OverviewViewProps) {
  const urgentFiados = fiados
    .filter((f) => f.status === 'pendente')
    .map((f) => ({ fiado: f, meta: computeFiadoStatus(f) }))
    .sort((a, b) => {
      const rank = {
        super_atrasado: 0,
        atrasado: 1,
        vence_hoje: 2,
        em_dia: 3,
        pagou: 4,
      };
      if (rank[a.meta.status] !== rank[b.meta.status]) {
        return rank[a.meta.status] - rank[b.meta.status];
      }
      return a.fiado.dueDate.localeCompare(b.fiado.dueDate);
    })
    .slice(0, 6);

  const recentSales = sales.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* 4 Big Visual Metric Blocks — minimal text */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Lucro</span>
          <p
            className={`font-mono-nums text-2xl sm:text-3xl font-bold tracking-tight mt-1 ${
              summary.lucroOperacional >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatBRL(summary.lucroOperacional)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Vendas</span>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            {formatBRL(summary.totalRevenueReceived)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Gastos</span>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold tracking-tight text-rose-700 mt-1">
            {formatBRL(summary.totalGastos)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Investimento</span>
          <p className="font-mono-nums text-2xl sm:text-3xl font-bold tracking-tight text-amber-700 mt-1">
            {formatBRL(summary.totalInvestimentos)}
          </p>
        </div>
      </div>

      {/* Quick Action Bar + Fiado total */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenNew('venda')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Venda
          </button>
          <button
            type="button"
            onClick={() => onOpenNew('fiado')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Fiado
          </button>
          <button
            type="button"
            onClick={() => onOpenNew('gasto')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Gasto
          </button>
          <button
            type="button"
            onClick={() => onOpenNew('investimento')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Investimento
          </button>
        </div>

        <div className="text-xs text-slate-600 flex items-center gap-4">
          <span>
            Fiado a receber:{' '}
            <strong className="font-mono-nums text-slate-900">
              {formatBRL(summary.fiadoPendingTotal)}
            </strong>
          </span>
          {summary.fiadoOverdueTotal > 0 && (
            <span className="text-red-700 font-medium">
              Atrasado:{' '}
              <strong className="font-mono-nums">
                {formatBRL(summary.fiadoOverdueTotal)}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* Quick-tap Product Grid when products exist */}
      {products.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-700">
              Venda rápida por produto
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('produtos')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
            >
              <span>Produtos</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {products.slice(0, 10).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onOpenNew('venda', p)}
                className="inline-flex items-center gap-2 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:border-slate-300 transition-colors"
              >
                <span className="font-medium text-slate-900">{p.name}</span>
                <span className="font-mono-nums text-emerald-700 font-semibold">
                  {formatBRL(p.price)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 2 clean compact lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Fiado */}
        <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          <div className="px-5 py-3.5 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Fiado
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('fiado')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
            >
              <span>Ver tudo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {urgentFiados.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Nenhum fiado pendente.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {urgentFiados.map(({ fiado, meta }) => {
                const remaining = Math.max(0, fiado.amount - fiado.paidAmount);
                return (
                  <div
                    key={fiado.id}
                    className="px-5 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {fiado.customerName}
                      </p>
                      <div className="flex items-center gap-2 text-xs">
                        {meta.status === 'super_atrasado' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                            <AlertOctagon className="w-3 h-3" />
                            Super atrasado ({meta.daysOverdue}d)
                          </span>
                        )}
                        {meta.status === 'atrasado' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-orange-700">
                            <AlertTriangle className="w-3 h-3" />
                            Atrasado ({meta.daysOverdue}d)
                          </span>
                        )}
                        {meta.status === 'vence_hoje' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <Clock className="w-3 h-3" />
                            Vence hoje
                          </span>
                        )}
                        {meta.status === 'em_dia' && (
                          <span className="text-slate-500">
                            Venc. {formatDateBR(fiado.dueDate)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono-nums text-sm font-semibold text-slate-900">
                        {formatBRL(remaining)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenFiadoPay(fiado)}
                        className="px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
                      >
                        Pagou
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Sales */}
        <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          <div className="px-5 py-3.5 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Últimas vendas
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('vendas')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
            >
              <span>Ver tudo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentSales.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Nenhuma venda lançada.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentSales.map((s) => (
                <div
                  key={s.id}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {s.description}
                    </p>
                    <p className="text-xs text-slate-500">
                      {PAYMENT_METHOD_LABELS[s.paymentMethod]} · {formatDateBR(s.saleDate)}
                    </p>
                  </div>
                  <span className="font-mono-nums text-sm font-semibold text-slate-900 shrink-0">
                    {formatBRL(s.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
