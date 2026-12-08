import React, { useState } from 'react';
import { Check, Pencil, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { Product } from '../types/finance';
import { formatBRL } from '../utils/finance';
import { createProduct, deleteProduct, updateProduct } from '../services/ledgerService';

interface ProductsViewProps {
  products: Product[];
  onSellProduct: (product: Product) => void;
}

export function ProductsView({ products, onSellProduct }: ProductsViewProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const parseMoney = (raw: string) => Number(raw.replace(/\s+/g, '').replace(',', '.'));

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numPrice = parseMoney(price);
    if (!name.trim()) {
      setError('Informe o nome do produto.');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }

    setSaving(true);
    try {
      await createProduct(name, numPrice);
      setName('');
      setPrice('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar produto.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditPrice(p.price.toFixed(2).replace('.', ','));
  };

  const handleSaveEdit = async (id: string) => {
    const numPrice = parseMoney(editPrice);
    if (!editName.trim() || !Number.isFinite(numPrice) || numPrice <= 0) return;
    setBusyId(id);
    try {
      await updateProduct(id, editName, numPrice);
      setEditingId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteProduct(id);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick 2-field registration bar */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Produto
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do produto"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Valor (R$)
            </label>
            <input
              type="text"
              inputMode="decimal"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0,00"
              className="w-full px-3.5 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Salvando...' : 'Cadastrar'}</span>
            </button>
          </div>
        </div>
        {error && <p className="text-xs text-rose-700">{error}</p>}
      </form>

      {/* Product list */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {products.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Nenhum produto cadastrado.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Produto</th>
                <th className="py-3 px-4 text-right">Valor</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {products.map((product) => {
                const isEditing = editingId === product.id;
                return (
                  <tr key={product.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md"
                        />
                      ) : (
                        <span className="font-medium text-slate-900">{product.name}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-nums font-semibold text-slate-900 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          inputMode="decimal"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          className="w-28 px-2.5 py-1.5 text-sm font-mono-nums text-right border border-slate-300 rounded-md"
                        />
                      ) : (
                        formatBRL(product.price)
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(product.id)}
                            disabled={busyId === product.id}
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded"
                            aria-label="Salvar"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded"
                            aria-label="Cancelar"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSellProduct(product)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Vender</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(product)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
                            aria-label={`Editar ${product.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product.id)}
                            disabled={busyId === product.id}
                            className="p-1.5 text-slate-500 hover:text-rose-700 rounded hover:bg-rose-50 disabled:opacity-50"
                            aria-label={`Excluir ${product.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
