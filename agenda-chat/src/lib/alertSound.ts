/** Avisos do AirNext: som (arquivos em assets/sounds), aviso do sistema e título piscando. */
import { tocar } from './sons';

export type AlertKind = 'alert' | 'success';
const PREF_KEY = 'airnext:alert-sound';

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach(l => l());
export const subscribeAlerts = (l: Listener) => { listeners.add(l); return () => { listeners.delete(l); }; };

let unlocked = false;

export function isSoundEnabled(): boolean { try { return localStorage.getItem(PREF_KEY) !== '0'; } catch { return true; } }
export function setSoundEnabled(on: boolean) { try { localStorage.setItem(PREF_KEY, on ? '1' : '0'); } catch { /* ignora */ } emit(); }
export const isAudioUnlocked = () => unlocked;
export const notifyPermission = (): NotificationPermission | 'unsupported' => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);

if (typeof window !== 'undefined') {
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => window.addEventListener(ev, () => { if (!unlocked) { unlocked = true; emit(); } }, { passive: true }));
}

/** Avisos gerais usam o som de acesso (o botão de testar "sucesso" toca o de agendamento). */
export function playAlert(opts?: { force?: boolean; kind?: AlertKind }) {
  void tocar(opts?.kind === 'success' && opts.force ? 'agendamento' : 'acesso', opts?.force);
}

let baseTitle: string | null = null;
function flashTitle(text: string) {
  if (typeof document === 'undefined' || !document.hidden) return;
  if (baseTitle === null) baseTitle = document.title;
  document.title = `🔔 ${text}`;
  const restore = () => {
    if (document.hidden) return;
    if (baseTitle !== null) document.title = baseTitle;
    baseTitle = null; document.removeEventListener('visibilitychange', restore);
  };
  document.addEventListener('visibilitychange', restore);
}

/**
 * Aviso do sistema (banner do celular/computador) + título piscando.
 * Aparece SEMPRE que a permissão foi dada, mesmo com o painel aberto. Usa o service worker, único jeito de o
 * Android/Chrome mostrar o banner. Nunca `silent`: no Android um aviso silencioso vai para a bandeja sem banner.
 */
export function notifySystem(title: string, body?: string, tag?: string) {
  try {
    flashTitle(title);
    if (notifyPermission() !== 'granted') return;
    const opts = { body, tag, renotify: !!tag, vibrate: [200, 100, 200], data: { url: '/dashboard' } } as NotificationOptions;
    const viaServiceWorker = async () => {
      const sw = navigator.serviceWorker;
      if (!sw) throw new Error('sem service worker');
      let reg = await sw.getRegistration('/');
      if (!reg) reg = await sw.register('/sw.js');
      // Espera o worker ficar ativo (no máximo 3 s): showNotification falha em registro ainda instalando.
      if (!reg.active) reg = await Promise.race([sw.ready, new Promise<ServiceWorkerRegistration>((_, no) => setTimeout(() => no(new Error('sw lento')), 3000))]);
      await reg.showNotification(title, opts);
    };
    void viaServiceWorker().catch(() => {
      try { const n = new Notification(title, opts); n.onclick = () => { window.focus(); n.close(); }; } catch { /* sem suporte */ }
    });
  } catch { /* ignora */ }
}

/** Chame dentro de um clique: destrava o som, pede permissão de aviso e toca de teste. */
export async function enableAlerts(): Promise<NotificationPermission | 'unsupported'> {
  setSoundEnabled(true);
  unlocked = true;
  void tocar('acesso', true);
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') await Notification.requestPermission().catch(() => 'default');
  emit();
  return notifyPermission();
}
