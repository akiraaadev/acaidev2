import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { ExpenseEntry, ExpenseType, FinancialSummary } from '../types/finance';
import { formatBRL, formatDateBR, getTodayISO } from '../utils/finance';
import { createExpense, deleteExpense } from '../services/ledgerService';

interface ExpensesViewProps {
  expenses: ExpenseEntry[];
  summary: FinancialSummary;
  onEditExpense: (entry: ExpenseEntry) => void;
}

export function ExpensesView({
  expenses,
  summary,
  onEditExpense,
}: ExpensesViewProps) {
  const [entryType, setEntryType] = useState<ExpenseType>('gasto');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [entryDate, setEntryDate] = useState(getTodayISO());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<'todos' | ExpenseType>('todos');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (typeFilter === 'todos') return expenses;
    return expenses.filter((e) => e.entryType === typeFilter);
  }, [expenses, typeFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numAmount = Number(amount.replace(/\s+/g, '').replace(',', '.'));
    if (!description.trim()) {
      setError('Informe a descrição.');
      return;
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }

    setSaving(true);
    try {
      await createExpense({
        entryType,
        description,
        category: entryType === 'gasto' ? 'Gasto' : 'Investimento',
        amount: numAmount,
        entryDate,
        notes: '',
      });
      setDescription('');
      setAmount('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteExpense(id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Total de gastos</span>
          <p className="font-mono-nums text-2xl font-bold text-rose-700 mt-1">
            {formatBRL(summary.totalGastos)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs text-slate-500">Total investido</span>
          <p className="font-mono-nums text-2xl font-bold text-amber-700 mt-1">
            {formatBRL(summary.totalInvestimentos)}
          </p>
        </div>
      </div>

      {/* Simple inline form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tipo
            </label>
            <select
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as ExpenseType)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            >
              <option value="gasto">Gasto</option>
              <option value="investimento">Investimento</option>
            </select>
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Descrição
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: Luz, estoque, equipamento"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Valor (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Data
            </label>
            <input
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center p-2.5 text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
              aria-label="Salvar lançamento"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
        {error && <p className="text-xs text-rose-700">{error}</p>}
      </form>

      {/* List */}
      <div className="bg-white border border-slate-200 rounded-xl">
        <div className="p-3 border-b border-slate-200 flex items-center gap-1">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'gasto', label: 'Gastos' },
                { id: 'investimento', label: 'Investimentos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Nenhum lançamento encontrado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Data</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4">Descrição</th>
                  <th className="py-3 px-4 text-right">Valor</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono-nums text-xs text-slate-600 whitespace-nowrap">
                      {formatDateBR(item.entryDate)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          item.entryType === 'gasto' ? 'text-rose-700' : 'text-amber-700'
                        }`}
                      >
                        {item.entryType === 'gasto' ? 'Gasto' : 'Investimento'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {item.description}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatBRL(item.amount)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditExpense(item)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
                          aria-label={`Editar ${item.description}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          className="p-1.5 text-slate-500 hover:text-rose-700 rounded hover:bg-rose-50 disabled:opacity-50"
                          aria-label={`Excluir ${item.description}`}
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
