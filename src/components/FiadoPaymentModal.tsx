import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { FiadoEntry } from '../types/finance';
import { formatBRL, formatDateBR } from '../utils/finance';
import { markFiadoPaid, registerFiadoPartialPayment } from '../services/ledgerService';

interface FiadoPaymentModalProps {
  fiado: FiadoEntry | null;
  onClose: () => void;
}

export function FiadoPaymentModal({ fiado, onClose }: FiadoPaymentModalProps) {
  const [payValue, setPayValue] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fiado) return;
    const remaining = Math.max(0, fiado.amount - fiado.paidAmount);
    setPayValue(remaining.toFixed(2).replace('.', ','));
    setNote(fiado.notes || '');
    setError(null);
  }, [fiado]);

  if (!fiado) return null;

  const remaining = Math.max(0, fiado.amount - fiado.paidAmount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = Number(payValue.replace(/\s+/g, '').replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }
    if (parsed > remaining + 0.001) {
      setError(`O valor máximo restante é ${formatBRL(remaining)}.`);
      return;
    }

    setSaving(true);
    try {
      await registerFiadoPartialPayment(fiado, parsed, note);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar pagamento.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuitarTudo = async () => {
    setSaving(true);
    setError(null);
    try {
      await markFiadoPaid(fiado);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao quitar fiado.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fiado-pay-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="fiado-pay-title" className="font-display text-lg font-semibold text-slate-900">
            Registrar pagamento de fiado
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Fechar janela"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">{fiado.customerName}</p>
            <p className="text-xs text-slate-500">
              {fiado.description} · Vencimento {formatDateBR(fiado.dueDate)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block">Valor total</span>
              <span className="font-mono-nums font-semibold text-slate-900 text-sm">
                {formatBRL(fiado.amount)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Já pago</span>
              <span className="font-mono-nums font-semibold text-emerald-700 text-sm">
                {formatBRL(fiado.paidAmount)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Restante</span>
              <span className="font-mono-nums font-semibold text-slate-900 text-sm">
                {formatBRL(remaining)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Valor recebido agora (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              required
              value={payValue}
              onChange={(e) => setPayValue(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
            <p className="text-xs text-slate-500 mt-1.5">
              Se pagar o restante total, o status mudará automaticamente para Pagou e entrará no lucro recebido.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Observação do recebimento
            </label>
            <input
              type="text"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: Pagou via Pix metade hoje"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>

          {error && (
            <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={handleQuitarTudo}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4" />
              Quitar Tudo ({formatBRL(remaining)})
            </button>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Salvando...' : 'Registrar'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
