import { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Calculator,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EntryModal, type EditingRecord, type ModalKind } from './components/EntryModal';
import { ExpensesView } from './components/ExpensesView';
import { FiadoPaymentModal } from './components/FiadoPaymentModal';
import { FiadoView } from './components/FiadoView';
import { LoginScreen } from './components/LoginScreen';
import { OverviewView } from './components/OverviewView';
import { ProductsView } from './components/ProductsView';
import { SalesView } from './components/SalesView';
import { FirebaseProvider, useFirebaseAuth } from './context/FirebaseContext';
import {
  subscribeExpenses,
  subscribeFiados,
  subscribeProducts,
  subscribeSales,
} from './services/ledgerService';
import type {
  ActiveTab,
  ExpenseEntry,
  FiadoEntry,
  PeriodFilter,
  Product,
  Sale,
} from './types/finance';
import {
  computeFiadoStatus,
  computeFinancialSummary,
  matchesPeriodFilter,
} from './utils/finance';

function WorkspaceApp() {
  const { user, authReady, profileReady, authError, signOutUser } = useFirebaseAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('visao_geral');
  const [period, setPeriod] = useState<PeriodFilter>('tudo');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [fiados, setFiados] = useState<FiadoEntry[]>([]);
  const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
  const [dataLoaded, setDataLoaded] = useState({
    products: false,
    sales: false,
    fiados: false,
    expenses: false,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialKind, setModalInitialKind] = useState<ModalKind>('venda');
  const [preselectedProduct, setPreselectedProduct] = useState<Product | null>(null);
  const [editingRecord, setEditingRecord] = useState<EditingRecord | null>(null);
  const [payingFiado, setPayingFiado] = useState<FiadoEntry | null>(null);
  const [listenerError, setListenerError] = useState<Error | null>(null);

  if (listenerError) {
    throw listenerError;
  }

  useEffect(() => {
    if (!authReady || !user || !profileReady) {
      setProducts([]);
      setSales([]);
      setFiados([]);
      setExpenses([]);
      setDataLoaded({ products: false, sales: false, fiados: false, expenses: false });
      return;
    }

    const unsubProducts = subscribeProducts(
      user.uid,
      (rows) => {
        setProducts(rows);
        setDataLoaded((prev) => ({ ...prev, products: true }));
      },
      setListenerError
    );
    const unsubSales = subscribeSales(
      user.uid,
      (rows) => {
        setSales(rows);
        setDataLoaded((prev) => ({ ...prev, sales: true }));
      },
      setListenerError
    );
    const unsubFiados = subscribeFiados(
      user.uid,
      (rows) => {
        setFiados(rows);
        setDataLoaded((prev) => ({ ...prev, fiados: true }));
      },
      setListenerError
    );
    const unsubExpenses = subscribeExpenses(
      user.uid,
      (rows) => {
        setExpenses(rows);
        setDataLoaded((prev) => ({ ...prev, expenses: true }));
      },
      setListenerError
    );

    return () => {
      unsubProducts();
      unsubSales();
      unsubFiados();
      unsubExpenses();
    };
  }, [authReady, user, profileReady]);

  const filteredSales = useMemo(
    () => sales.filter((s) => matchesPeriodFilter(s.saleDate, period)),
    [sales, period]
  );

  const filteredExpenses = useMemo(
    () => expenses.filter((e) => matchesPeriodFilter(e.entryDate, period)),
    [expenses, period]
  );

  const filteredFiados = useMemo(
    () =>
      fiados.filter((f) => {
        if (period === 'tudo') return true;
        if (f.status === 'pendente') return true;
        return matchesPeriodFilter(f.paidDate || f.saleDate, period);
      }),
    [fiados, period]
  );

  const summary = useMemo(
    () => computeFinancialSummary(filteredSales, filteredFiados, filteredExpenses),
    [filteredSales, filteredFiados, filteredExpenses]
  );

  const urgentCount = useMemo(
    () =>
      fiados.filter((f) => {
        if (f.status !== 'pendente') return false;
        const st = computeFiadoStatus(f).status;
        return st === 'atrasado' || st === 'super_atrasado' || st === 'vence_hoje';
      }).length,
    [fiados]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-500">Carregando...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (authError && !profileReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Erro ao conectar
          </h2>
          <p className="text-sm text-slate-600">{authError}</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={signOutUser}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Sair
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isLoading =
    !profileReady ||
    !dataLoaded.products ||
    !dataLoaded.sales ||
    !dataLoaded.fiados ||
    !dataLoaded.expenses;

  const openNewModal = (kind: ModalKind, product?: Product) => {
    setEditingRecord(null);
    setPreselectedProduct(product || null);
    setModalInitialKind(kind);
    setModalOpen(true);
  };

  const tabTitles: Record<ActiveTab, string> = {
    visao_geral: 'Painel',
    produtos: 'Produtos',
    vendas: 'Vendas',
    fiado: 'Fiado',
    gastos: 'Gastos e Investimentos',
  };

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: typeof LayoutDashboard;
    hint?: string;
  }[] = [
    { id: 'visao_geral', label: 'Painel', icon: LayoutDashboard },
    { id: 'produtos', label: 'Produtos', icon: Package },
    { id: 'vendas', label: 'Vendas', icon: Receipt },
    {
      id: 'fiado',
      label: 'Fiado',
      icon: BookOpenCheck,
      hint: urgentCount > 0 ? String(urgentCount) : undefined,
    },
    { id: 'gastos', label: 'Gastos', icon: Calculator },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-56 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200">
            <span className="font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Caderno &amp; Caixa
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 text-slate-500 hover:text-slate-900 lg:hidden"
              aria-label="Fechar menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 space-y-1" aria-label="Navegação principal">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.hint && (
                    <span
                      className={`text-xs font-mono-nums font-semibold ${
                        active ? 'text-amber-300' : 'text-rose-700'
                      }`}
                    >
                      {item.hint}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-200">
          <button
            type="button"
            onClick={signOutUser}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 lg:hidden"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base font-semibold text-slate-900 truncate">
              {tabTitles[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab !== 'produtos' && activeTab !== 'fiado' && (
              <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'tudo', label: 'Tudo' },
                    { id: 'mes_atual', label: 'Mês' },
                    { id: 'mes_anterior', label: 'Anterior' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPeriod(opt.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      period === opt.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                openNewModal(
                  activeTab === 'fiado'
                    ? 'fiado'
                    : activeTab === 'gastos'
                      ? 'gasto'
                      : 'venda'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Lançar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1280px] w-full mx-auto">
          {isLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-white border border-slate-200 rounded-xl"
                  />
                ))}
              </div>
              <div className="h-64 bg-white border border-slate-200 rounded-xl" />
            </div>
          ) : (
            <>
              {activeTab === 'visao_geral' && (
                <OverviewView
                  summary={summary}
                  sales={filteredSales}
                  fiados={filteredFiados}
                  products={products}
                  onNavigate={setActiveTab}
                  onOpenNew={openNewModal}
                  onOpenFiadoPay={(f) => setPayingFiado(f)}
                />
              )}

              {activeTab === 'produtos' && (
                <ProductsView
                  products={products}
                  onSellProduct={(p) => openNewModal('venda', p)}
                />
              )}

              {activeTab === 'vendas' && (
                <SalesView
                  sales={filteredSales}
                  onOpenNewSale={() => openNewModal('venda')}
                  onEditSale={(sale) => {
                    setEditingRecord({ kind: 'venda', data: sale });
                    setPreselectedProduct(null);
                    setModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'fiado' && (
                <FiadoView
                  fiados={fiados}
                  onOpenNewFiado={() => openNewModal('fiado')}
                  onEditFiado={(fiado) => {
                    setEditingRecord({ kind: 'fiado', data: fiado });
                    setPreselectedProduct(null);
                    setModalOpen(true);
                  }}
                  onOpenPayModal={(fiado) => setPayingFiado(fiado)}
                />
              )}

              {activeTab === 'gastos' && (
                <ExpensesView
                  expenses={filteredExpenses}
                  summary={summary}
                  onEditExpense={(entry) => {
                    setEditingRecord({ kind: entry.entryType, data: entry });
                    setPreselectedProduct(null);
                    setModalOpen(true);
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      <EntryModal
        open={modalOpen}
        initialKind={modalInitialKind}
        editing={editingRecord}
        products={products}
        preselectedProduct={preselectedProduct}
        onClose={() => {
          setModalOpen(false);
          setEditingRecord(null);
          setPreselectedProduct(null);
        }}
      />

      <FiadoPaymentModal
        fiado={payingFiado}
        onClose={() => setPayingFiado(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <WorkspaceApp />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
