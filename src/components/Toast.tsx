import { CheckCircle, Copy, Share2, X, AlertTriangle, Info } from 'lucide-react';
import { useState, createContext, useContext, ReactNode, useCallback, useRef } from 'react';

type ToastType = 'success' | 'error' | 'info' | 'copy' | 'share' | 'warning';
interface Toast { id: string; message: string; type: ToastType; }

interface ToastCtx { show: (message: string, type?: ToastType) => void; }
const ToastContext = createContext<ToastCtx | undefined>(undefined);

const icons: Record<ToastType, React.ElementType> = {
  success: CheckCircle, error: AlertTriangle, info: Info, copy: Copy, share: Share2, warning: AlertTriangle
};
// Cartão SÓLIDO com cores fixas: lê bem tanto no painel claro quanto nas páginas escuras
// (antes era translúcido e herdava as cores invertidas do painel: ficava preto com texto preto).
const colors: Record<ToastType, { box: string; icon: string }> = {
  success: { box: 'bg-[#ecfdf5] border-[#34d399] text-[#064e3b]', icon: 'text-[#059669]' },
  error: { box: 'bg-[#fef2f2] border-[#f87171] text-[#7f1d1d]', icon: 'text-[#dc2626]' },
  info: { box: 'bg-[#eff6ff] border-[#60a5fa] text-[#1e3a8a]', icon: 'text-[#0057b8]' },
  copy: { box: 'bg-[#eff6ff] border-[#60a5fa] text-[#1e3a8a]', icon: 'text-[#0057b8]' },
  share: { box: 'bg-[#eff6ff] border-[#60a5fa] text-[#1e3a8a]', icon: 'text-[#0057b8]' },
  warning: { box: 'bg-[#fffbeb] border-[#fbbf24] text-[#78350f]', icon: 'text-[#d97706]' },
};

/** Tempo na tela proporcional ao tamanho do texto (4 s a 9 s), para dar tempo de ler. */
const durationFor = (message: string) => Math.min(9000, Math.max(4000, 2500 + message.length * 45));

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  // Contador monotônico em ref: garante id único mesmo quando show() é
  // chamado várias vezes dentro do mesmo milissegundo (ex: um loop
  // sincrono disparando um toast por notificação). Date.now() sozinho
  // colide nesse cenário; o contador nunca repete dentro da mesma sessão.
  const counterRef = useRef(0);
  const timers = useRef<Map<string, number>>(new Map());
  const dismiss = useCallback((id: string) => {
    const t = timers.current.get(id); if (t) window.clearTimeout(t); timers.current.delete(id);
    setToasts(prev => prev.filter(x => x.id !== id));
  }, []);
  const arm = useCallback((id: string, ms: number) => {
    const old = timers.current.get(id); if (old) window.clearTimeout(old);
    timers.current.set(id, window.setTimeout(() => dismiss(id), ms));
  }, [dismiss]);
  const show = useCallback((message: string, type: ToastType = 'success') => {
    const id = `${Date.now()}-${counterRef.current++}`;
    setToasts(prev => [...prev, { id, message, type }]);
    arm(id, durationFor(message));
  }, [arm]);
  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div role="status" aria-live="polite" className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-[100] flex w-max max-w-[calc(100vw-2rem)] flex-col gap-2 pointer-events-none lg:bottom-6">
        {toasts.map(t => {
          const Icon = icons[t.type]; const c = colors[t.type];
          return (
            <div key={t.id}
              onMouseEnter={() => { const x = timers.current.get(t.id); if (x) window.clearTimeout(x); }}
              onMouseLeave={() => arm(t.id, 2500)}
              onFocus={() => { const x = timers.current.get(t.id); if (x) window.clearTimeout(x); }}
              className={`toast-in pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border-2 shadow-2xl ${c.box}`}>
              <Icon className={`h-5 w-5 shrink-0 ${c.icon}`} aria-hidden="true" />
              <span className="min-w-0 text-sm font-semibold leading-snug">{t.message}</span>
              <button onClick={() => dismiss(t.id)} aria-label="Fechar aviso" className="ml-1 rounded-md p-1 opacity-70 hover:opacity-100 focus-visible:opacity-100"><X className="h-4 w-4" /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be inside ToastProvider');
  return ctx;
}
