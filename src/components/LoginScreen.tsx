import { ArrowRight, BookOpenCheck, Calculator, ShieldCheck, TrendingUp } from 'lucide-react';
import { useFirebaseAuth } from '../context/FirebaseContext';

export function LoginScreen() {
  const { signInWithGoogle, signingIn, authError } = useFirebaseAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 md:p-12">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-8 pb-6 border-b border-slate-200">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Caderno &amp; Caixa
        </span>
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={signingIn}
          className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          {signingIn ? 'Conectando...' : 'Entrar com Google'}
        </button>
      </header>

      <main className="max-w-5xl w-full mx-auto py-12 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-xs font-medium text-emerald-700 tracking-wide">
            Controle Financeiro · Vendas e Fiado
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
            Suas vendas, caderneta de fiado, gastos e lucro real no mesmo lugar.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-xl">
            Registre vendas à vista ou no fiado com data de vencimento, acompanhe automaticamente quem está em dia, atrasado ou super atrasado e veja seu lucro descontando gastos e investimentos.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{signingIn ? 'Entrando...' : 'Acessar meu caixa com Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className="text-xs text-slate-500">
              Seus dados ficam salvos na nuvem com acesso privado
            </span>
          </div>

          {authError && (
            <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3">
              {authError}
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          <div className="p-5 flex items-start gap-3.5">
            <TrendingUp className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Lançamento rápido de vendas
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Dinheiro, Pix, débito, crédito ou venda fiado com custo de produto opcional.
              </p>
            </div>
          </div>

          <div className="p-5 flex items-start gap-3.5">
            <BookOpenCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Caderneta de fiado inteligente
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Classificação automática por vencimento: Em dia, Vence hoje, Atrasado, Super atrasado e Pagou.
              </p>
            </div>
          </div>

          <div className="p-5 flex items-start gap-3.5">
            <Calculator className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Lucro, gastos e investimentos
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Separe despesas operacionais de investimentos e saiba exatamente quanto sobra no caixa.
              </p>
            </div>
          </div>

          <div className="p-5 flex items-start gap-3.5">
            <ShieldCheck className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Histórico protegido por conta
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Acesse de qualquer computador ou celular mantendo seus registros sincronizados.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto pt-6 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
        <span>Caderno &amp; Caixa</span>
        <span>Controle financeiro diário</span>
      </footer>
    </div>
  );
}
