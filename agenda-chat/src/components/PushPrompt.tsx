import { useEffect, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { getPushState, enablePush, syncPushOnLogin } from '@/lib/push';

const DISMISS_KEY = 'airnext:push-prompt-dismissed';
const DELAY_MS = 1500;

// "Agora não" esconde só nesta visita: na próxima vez que abrir o painel o aviso volta, até as notificações ficarem ligadas.
const dismissedNow = () => { try { return sessionStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; } };

type Mode = 'off' | 'ios-install' | 'denied';

/** Monte UMA vez no layout do cliente (DashboardLayout) e do admin (AdminPanel). */
export default function PushPrompt() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const show = mode !== null;

  useEffect(() => {
    let timer: number | undefined;
    const check = async () => {
      await syncPushOnLogin();   // já aceitou antes: vincula (e refaz a assinatura se sumiu), sem perguntar
      const state = await getPushState();
      if ((state === 'off' || state === 'ios-install' || state === 'denied') && !dismissedNow()) setMode(state);
      else setMode(null);
    };
    timer = window.setTimeout(() => void check(), DELAY_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') void check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearTimeout(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  if (!show) return null;

  const dismiss = () => {
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch { /* ignore */ }
    setMode(null);
  };

  const accept = async () => {
    setBusy(true); setError('');
    try {
      const s = await enablePush();   // aqui o navegador mostra a janela "Permitir notificações"
      if (s === 'on') setMode(null);
      else setMode(s === 'denied' ? 'denied' : 'off');
    } catch (e: any) {
      setError(e?.message || 'Não foi possível ativar agora.');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-4 right-4 sm:left-auto sm:right-6 sm:w-96 lg:bottom-6 z-[95] rounded-2xl border border-white/10 bg-surface-900 p-4 shadow-2xl">
      <button onClick={dismiss} aria-label="Fechar" className="absolute right-2.5 top-2.5 rounded-full p-1 text-zinc-500 hover:bg-white/5">
        <X className="h-4 w-4" />
      </button>
      <div className="flex gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neon-500/10">
          <BellRing className="h-4 w-4 text-neon-400" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">{mode === 'off' ? 'Receber avisos no seu aparelho?' : mode === 'ios-install' ? 'Instale o painel para receber avisos' : 'Avisos bloqueados neste navegador'}</p>
          <p className="mt-0.5 text-xs text-zinc-400">
            {mode === 'off' && 'Saiba na hora quando alguém agendar, cancelar ou acessar seu perfil, mesmo com o painel fechado.'}
            {mode === 'ios-install' && 'No iPhone: toque em Compartilhar → Adicionar à Tela de Início e abra o painel por lá. Depois ative os avisos.'}
            {mode === 'denied' && 'Toque no cadeado ao lado do endereço → Notificações → Permitir, e recarregue a página.'}
          </p>
          <div className="mt-3 flex gap-2">
            {mode === 'off' && (
              <button onClick={accept} disabled={busy}
                className="rounded-full bg-neon-500 px-4 py-3 text-sm font-semibold text-black hover:bg-neon-400 disabled:opacity-60 min-h-[48px]">
                {busy ? 'Ativando…' : 'Ativar avisos'}
              </button>
            )}
            <button onClick={dismiss} className="min-h-[44px] rounded-full px-3 py-1.5 text-xs font-medium text-zinc-400 hover:bg-white/5">
              {mode === 'off' ? 'Agora não' : 'Entendi'}
            </button>
          </div>
          {error && <p className="mt-2 text-[11px] text-red-400">{error}</p>}
        </div>
      </div>
    </div>
  );
}
