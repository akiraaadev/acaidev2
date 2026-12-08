import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  ExpenseEntry,
  ExpenseType,
  FiadoEntry,
  PaymentMethod,
  Product,
  Sale,
} from '../types/finance';
import { addDaysISO, formatBRL, getTodayISO, PAYMENT_METHOD_LABELS } from '../utils/finance';
import {
  createExpense,
  createFiado,
  createSale,
  updateExpense,
  updateFiadoDetails,
  updateSale,
} from '../services/ledgerService';

export type ModalKind = 'venda' | 'fiado' | 'gasto' | 'investimento';

export type EditingRecord =
  | { kind: 'venda'; data: Sale }
  | { kind: 'fiado'; data: FiadoEntry }
  | { kind: 'gasto'; data: ExpenseEntry }
  | { kind: 'investimento'; data: ExpenseEntry };

interface EntryModalProps {
  open: boolean;
  initialKind: ModalKind;
  editing: EditingRecord | null;
  products: Product[];
  preselectedProduct?: Product | null;
  onClose: () => void;
}

export function EntryModal({
  open,
  initialKind,
  editing,
  products,
  preselectedProduct,
  onClose,
}: EntryModalProps) {
  const [kind, setKind] = useState<ModalKind>(initialKind);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [description, setDescription] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [entryDate, setEntryDate] = useState(getTodayISO());
  const [dueDate, setDueDate] = useState(addDaysISO(getTodayISO(), 30));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const today = getTodayISO();

    if (editing) {
      setKind(editing.kind);
      setSelectedProductId('');
      setQuantity(1);
      if (editing.kind === 'venda') {
        setDescription(editing.data.description);
        setCustomerName(editing.data.customerName);
        setAmount(String(editing.data.amount));
        setPaymentMethod(editing.data.paymentMethod);
        setEntryDate(editing.data.saleDate);
      } else if (editing.kind === 'fiado') {
        setCustomerName(editing.data.customerName);
        setDescription(editing.data.description);
        setAmount(String(editing.data.amount));
        setEntryDate(editing.data.saleDate);
        setDueDate(editing.data.dueDate);
      } else {
        setDescription(editing.data.description);
        setAmount(String(editing.data.amount));
        setEntryDate(editing.data.entryDate);
      }
      return;
    }

    setKind(initialKind);
    setQuantity(1);
    setCustomerName('');
    setPaymentMethod('pix');
    setEntryDate(today);
    setDueDate(addDaysISO(today, 30));

    if (preselectedProduct && (initialKind === 'venda' || initialKind === 'fiado')) {
      setSelectedProductId(preselectedProduct.id);
      setDescription(preselectedProduct.name);
      setAmount(preselectedProduct.price.toFixed(2).replace('.', ','));
    } else {
      setSelectedProductId('');
      setDescription('');
      setAmount('');
    }
  }, [open, initialKind, editing, preselectedProduct]);

  if (!open) return null;

  const applyProduct = (prodId: string, qty: number) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (!prod) return;
    const safeQty = Math.max(1, qty);
    setQuantity(safeQty);
    setDescription(safeQty > 1 ? `${prod.name} (${safeQty}x)` : prod.name);
    setAmount((prod.price * safeQty).toFixed(2).replace('.', ','));
  };

  const parseMoney = (raw: string): number =>
    Number(raw.replace(/\s+/g, '').replace(',', '.'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numAmount = parseMoney(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Informe um valor válido.');
      return;
    }

    setSaving(true);
    try {
      if (kind === 'venda') {
        const payload = {
          description,
          customerName,
          category: 'Produtos',
          amount: numAmount,
          costAmount: 0,
          paymentMethod,
          saleDate: entryDate,
          notes: '',
        };
        if (editing?.kind === 'venda') {
          await updateSale(editing.data.id, payload);
        } else {
          await createSale(payload);
        }
      } else if (kind === 'fiado') {
        if (editing?.kind === 'fiado') {
          if (numAmount < editing.data.paidAmount) {
            setError(
              `Valor mínimo: ${formatBRL(editing.data.paidAmount)} (já pago).`
            );
            setSaving(false);
            return;
          }
          await updateFiadoDetails(editing.data.id, {
            customerName,
            customerPhone: editing.data.customerPhone,
            description,
            amount: numAmount,
            saleDate: entryDate,
            dueDate,
            notes: editing.data.notes,
          });
        } else {
          await createFiado({
            customerName,
            customerPhone: '',
            description,
            amount: numAmount,
            paidAmount: 0,
            saleDate: entryDate,
            dueDate,
            notes: '',
          });
        }
      } else {
        const entryType: ExpenseType = kind === 'investimento' ? 'investimento' : 'gasto';
        const payload = {
          entryType,
          description,
          category: entryType === 'gasto' ? 'Gasto' : 'Investimento',
          amount: numAmount,
          entryDate,
          notes: '',
        };
        if (editing && (editing.kind === 'gasto' || editing.kind === 'investimento')) {
          await updateExpense(editing.data.id, payload);
        } else {
          await createExpense(payload);
        }
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 id="entry-modal-title" className="font-display text-base font-semibold text-slate-900">
            {editing ? 'Editar' : 'Novo lançamento'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!editing && (
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'venda', label: 'Venda' },
                  { id: 'fiado', label: 'Fiado' },
                  { id: 'gasto', label: 'Gasto' },
                  { id: 'investimento', label: 'Invest.' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setKind(tab.id);
                    setError(null);
                  }}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    kind === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {(kind === 'venda' || kind === 'fiado') && products.length > 0 && !editing && (
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-9">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Produto cadastrado
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => applyProduct(e.target.value, quantity)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                >
                  <option value="">Selecionar produto...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatBRL(p.price)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-3">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Qtd
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={quantity}
                  onChange={(e) => {
                    const q = Math.max(1, Number(e.target.value) || 1);
                    setQuantity(q);
                    if (selectedProductId) applyProduct(selectedProductId, q);
                  }}
                  className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </div>
            </div>
          )}

          {kind === 'fiado' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Cliente *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nome do cliente"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {kind === 'venda' || kind === 'fiado' ? 'Produto / Descrição *' : 'Descrição *'}
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                kind === 'gasto'
                  ? 'Ex.: Conta de luz, frete'
                  : kind === 'investimento'
                    ? 'Ex.: Compra de mercadoria, equipamento'
                    : 'Nome do produto ou item'
              }
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Valor (R$) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="w-full px-3.5 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>

            {kind === 'venda' ? (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                >
                  {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                    <option key={method} value={method}>
                      {PAYMENT_METHOD_LABELS[method]}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Data
                </label>
                <input
                  type="date"
                  required
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </div>
            )}
          </div>

          {kind === 'venda' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Data
              </label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          )}

          {kind === 'fiado' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-600">
                  Vencimento *
                </label>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => setDueDate(addDaysISO(entryDate, 7))}
                    className="hover:text-slate-900"
                  >
                    +7d
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueDate(addDaysISO(entryDate, 15))}
                    className="hover:text-slate-900"
                  >
                    +15d
                  </button>
                  <button
                    type="button"
                    onClick={() => setDueDate(addDaysISO(entryDate, 30))}
                    className="hover:text-slate-900"
                  >
                    +30d
                  </button>
                </div>
              </div>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
              />
            </div>
          )}

          {error && <p className="text-xs text-rose-700">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
