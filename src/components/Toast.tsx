import { CheckCircle, Copy, Share2, X, AlertTriangle, Info } from 'lucide-react';
import { useState, createContext, useContext, ReactNode, useCallback, useRef } from 'react';

type ToastType = 'success' | 'error' | 'info' | 'copy' | 'share' | 'warning';
interface Toast { id: string; message: string; type: ToastType; }

interface ToastCtx { show: (message: string, type?: ToastType) => void; }
const ToastContext = createContext<ToastCtx | undefined>(undefined);

const icons: Record<ToastType, React.ElementType> = {
  success: CheckCircle, error: AlertTriangle, info: Info, copy: Copy, share: Share2, warning: AlertTriangle
};
const colors: Record<ToastType, string> = {
  success: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  error: 'text-red-400 bg-red-500/10 border-red-500/20',
  info: 'text-neon-400 bg-neon-500/10 border-neon-500/20',
  copy: 'text-brand-400 bg-brand-500/10 border-brand-500/20',
  share: 'text-neon-400 bg-neon-500/10 border-neon-500/20',
  warning: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  // Contador monotônico em ref: garante id único mesmo quando show() é
  // chamado várias vezes dentro do mesmo milissegundo (ex: um loop
  // sincrono disparando um toast por notificação). Date.now() sozinho
  // colide nesse cenário; o contador nunca repete dentro da mesma sessão.
  const counterRef = useRef(0);
  const show = useCallback((message: string, type: ToastType = 'success') => {
    const id = `${Date.now()}-${counterRef.current++}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 2500);
  }, []);
  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-[100] flex w-max max-w-[calc(100vw-2rem)] flex-col gap-2 pointer-events-none lg:bottom-6">
        {toasts.map(t => {
          const Icon = icons[t.type];
          return (
            <div key={t.id} className={`toast-in pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-xl border backdrop-blur-xl shadow-2xl ${colors[t.type]}`}>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="min-w-0 text-sm font-medium sm:whitespace-nowrap">{t.message}</span>
              <button onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))} className="ml-1 opacity-50 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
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
