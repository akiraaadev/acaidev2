import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { FiadoComputedStatus, FiadoEntry } from '../types/finance';
import { computeFiadoStatus, formatBRL, formatDateBR } from '../utils/finance';
import { deleteFiado, markFiadoPaid } from '../services/ledgerService';

interface FiadoViewProps {
  fiados: FiadoEntry[];
  onOpenNewFiado: () => void;
  onEditFiado: (fiado: FiadoEntry) => void;
  onOpenPayModal: (fiado: FiadoEntry) => void;
}

type FiadoFilter = 'todos' | 'em_aberto' | FiadoComputedStatus;

export function FiadoView({
  fiados,
  onOpenNewFiado,
  onEditFiado,
  onOpenPayModal,
}: FiadoViewProps) {
  const [filter, setFilter] = useState<FiadoFilter>('todos');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const enriched = useMemo(() => {
    return fiados.map((f) => ({
      fiado: f,
      meta: computeFiadoStatus(f),
      remaining: Math.max(0, f.amount - f.paidAmount),
    }));
  }, [fiados]);

  const metrics = useMemo(() => {
    let totalEmDia = 0;
    let totalAtrasado = 0;
    let totalSuperAtrasado = 0;
    let totalPagou = 0;

    for (const item of enriched) {
      if (item.meta.status === 'pagou') {
        totalPagou += item.fiado.amount;
      } else if (item.meta.status === 'em_dia' || item.meta.status === 'vence_hoje') {
        totalEmDia += item.remaining;
      } else if (item.meta.status === 'atrasado') {
        totalAtrasado += item.remaining;
      } else if (item.meta.status === 'super_atrasado') {
        totalSuperAtrasado += item.remaining;
      }
    }
    return { totalEmDia, totalAtrasado, totalSuperAtrasado, totalPagou };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter(({ fiado, meta }) => {
      if (filter === 'em_aberto' && meta.status === 'pagou') return false;
      if (filter !== 'todos' && filter !== 'em_aberto' && meta.status !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        fiado.customerName.toLowerCase().includes(q) ||
        fiado.description.toLowerCase().includes(q)
      );
    });
  }, [enriched, filter, search]);

  const handleQuickPaid = async (fiado: FiadoEntry) => {
    setBusyId(fiado.id);
    try {
      await markFiadoPaid(fiado);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteFiado(id);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Em dia</span>
          <p className="font-mono-nums text-lg font-bold text-slate-900 mt-1">
            {formatBRL(metrics.totalEmDia)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-orange-700 font-medium">Atrasado</span>
          <p className="font-mono-nums text-lg font-bold text-orange-700 mt-1">
            {formatBRL(metrics.totalAtrasado)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-red-700 font-medium">Super atrasado</span>
          <p className="font-mono-nums text-lg font-bold text-red-700 mt-1">
            {formatBRL(metrics.totalSuperAtrasado)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-emerald-700 font-medium">Pagou</span>
          <p className="font-mono-nums text-lg font-bold text-emerald-700 mt-1">
            {formatBRL(metrics.totalPagou)}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl">
        <div className="p-4 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'em_dia', label: 'Em dia' },
                { id: 'vence_hoje', label: 'Vence hoje' },
                { id: 'atrasado', label: 'Atrasado' },
                { id: 'super_atrasado', label: 'Super atrasado' },
                { id: 'pagou', label: 'Pagou' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cliente..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
            <button
              type="button"
              onClick={onOpenNewFiado}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Anotar fiado
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Nenhum registro de fiado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Vencimento</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Valor</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map(({ fiado, meta, remaining }) => (
                  <tr key={fiado.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{fiado.customerName}</p>
                      <p className="text-xs text-slate-500">{fiado.description}</p>
                    </td>

                    <td className="py-3 px-4 font-mono-nums text-xs text-slate-700 whitespace-nowrap">
                      {formatDateBR(fiado.dueDate)}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {meta.status === 'pagou' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Pagou
                        </span>
                      )}
                      {meta.status === 'em_dia' && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                          <Clock className="w-3.5 h-3.5" />
                          Em dia
                        </span>
                      )}
                      {meta.status === 'vence_hoje' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                          <Clock className="w-3.5 h-3.5" />
                          Vence hoje
                        </span>
                      )}
                      {meta.status === 'atrasado' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Atrasado ({meta.daysOverdue}d)
                        </span>
                      )}
                      {meta.status === 'super_atrasado' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <AlertOctagon className="w-3.5 h-3.5" />
                          Super atrasado ({meta.daysOverdue}d)
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-mono-nums font-semibold whitespace-nowrap">
                      <span className={fiado.status === 'pagou' ? 'text-emerald-700' : 'text-slate-900'}>
                        {formatBRL(fiado.status === 'pagou' ? fiado.amount : remaining)}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {fiado.status === 'pendente' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleQuickPaid(fiado)}
                              disabled={busyId === fiado.id}
                              className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 disabled:opacity-50"
                            >
                              Pagou
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenPayModal(fiado)}
                              disabled={busyId === fiado.id}
                              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50"
                            >
                              Abater
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditFiado(fiado)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
                              aria-label={`Editar ${fiado.customerName}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(fiado.id)}
                          disabled={busyId === fiado.id}
                          className="p-1.5 text-slate-500 hover:text-rose-700 rounded hover:bg-rose-50 disabled:opacity-50"
                          aria-label={`Excluir ${fiado.customerName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
