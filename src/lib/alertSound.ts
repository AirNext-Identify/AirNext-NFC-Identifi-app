/**
 * Som + avisos do AirNext (painel do cliente e admin).
 * - Toca /sounds/notificacao.mp3 em qualquer alerta.
 * - Navegadores só liberam som depois de um toque: destrava no 1º toque/tecla e toca o que ficou esperando.
 * - Se o arquivo falhar, usa um bip sintético para o aviso nunca ficar mudo.
 * - Aviso do sistema (notificação) + título piscando quando a aba está em segundo plano.
 */
export type AlertKind = 'alert' | 'success';
const SRC: Record<AlertKind, string> = { alert: '/sounds/notificacao.mp3', success: '/sounds/pro-ativado.mp3' };
const PREF_KEY = 'airnext:alert-sound';

type Listener = () => void;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach(l => l());
export const subscribeAlerts = (l: Listener) => { listeners.add(l); return () => { listeners.delete(l); }; };

const audios: Partial<Record<AlertKind, HTMLAudioElement>> = {};
let ctx: AudioContext | null = null;
let unlocked = false;
let waiting = false;
let waitingKind: AlertKind = 'alert';          // há um som esperando o primeiro toque do usuário
let silentUnlocking = false;
let lastPlay = 0;

export function isSoundEnabled(): boolean { try { return localStorage.getItem(PREF_KEY) !== '0'; } catch { return true; } }
export function setSoundEnabled(on: boolean) { try { localStorage.setItem(PREF_KEY, on ? '1' : '0'); } catch { /* ignora */ } emit(); }
export const isAudioUnlocked = () => unlocked;
export const notifyPermission = (): NotificationPermission | 'unsupported' => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);

function getAudio(kind: AlertKind = 'alert'): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  let a = audios[kind];
  if (!a) { a = new Audio(SRC[kind]); a.preload = 'auto'; a.volume = 1; audios[kind] = a; }
  return a;
}

type PlayResult = 'ok' | 'blocked' | 'error';
function playFile(kind: AlertKind = 'alert'): Promise<PlayResult> {
  const a = getAudio(kind);
  if (!a) return Promise.resolve('error');
  silentUnlocking = false;
  try {
    a.muted = false; a.currentTime = 0;
    const p = a.play();
    if (!p) return Promise.resolve('ok');
    return p.then((): PlayResult => { if (!unlocked) { unlocked = true; emit(); } return 'ok'; })
      .catch((e: { name?: string }): PlayResult => (e?.name === 'NotAllowedError' ? 'blocked' : 'error'));
  } catch { return Promise.resolve('error'); }
}

/** Plano B: bip de três notas, caso o MP3 não carregue. */
function chime() {
  try {
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    ctx = ctx || new AC();
    const c = ctx as AudioContext; void c.resume();
    const tone = (f: number, s: number, d: number) => {
      const o = c.createOscillator(); const g = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, c.currentTime + s);
      g.gain.exponentialRampToValueAtTime(0.25, c.currentTime + s + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + s + d);
      o.connect(g); g.connect(c.destination); o.start(c.currentTime + s); o.stop(c.currentTime + s + d + 0.05);
    };
    tone(880, 0, 0.28); tone(1175, 0.18, 0.28); tone(1568, 0.36, 0.5);
  } catch { /* sem áudio */ }
}

function onGesture() {
  if (unlocked && !waiting) return;
  const a = getAudio();
  if (waiting) {
    waiting = false; lastPlay = Date.now();
    void playFile(waitingKind).then(r => { if (r === 'error') chime(); emit(); });
  } else if (a && !unlocked) {
    getAudio('success'); // pré-carrega o som de sucesso
    silentUnlocking = true; a.muted = true;
    a.play().then(() => {
      if (silentUnlocking) { a.pause(); a.currentTime = 0; }
      a.muted = false; silentUnlocking = false; unlocked = true; emit();
    }).catch(() => { a.muted = false; silentUnlocking = false; });
  }
}
if (typeof window !== 'undefined') {
  ['pointerdown', 'keydown', 'touchstart', 'click'].forEach(ev => window.addEventListener(ev, onGesture, { passive: true }));
}

/** Toca o som de alerta (e vibra no celular). Evita tocar duas vezes em menos de 1,5 s. */
export function playAlert(opts?: { force?: boolean; kind?: AlertKind }) {
  const kind = opts?.kind ?? 'alert';
  try { navigator.vibrate?.([120, 60, 120]); } catch { /* ignora */ }
  if (!opts?.force && !isSoundEnabled()) return;
  const now = Date.now();
  if (!opts?.force && now - lastPlay < 1500) return;
  lastPlay = now;
  void playFile(kind).then(r => { if (r === 'blocked') { waiting = true; waitingKind = kind; emit(); } else if (r === 'error') chime(); });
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

/** Aviso do sistema (só quando a aba está em segundo plano) + título piscando. */
export function notifySystem(title: string, body?: string, tag?: string) {
  try {
    flashTitle(title);
    if (notifyPermission() !== 'granted' || !document.hidden) return;
    const opts = { body, tag, renotify: !!tag } as NotificationOptions;
    const fallback = () => { const n = new Notification(title, opts); n.onclick = () => { window.focus(); n.close(); }; };
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.getRegistration().then(reg => (reg ? reg.showNotification(title, opts) : fallback())).catch(fallback);
    } else fallback();
  } catch { /* ignora */ }
}

/** Chame dentro de um clique: destrava o som, pede permissão de aviso e toca de teste. */
export async function enableAlerts(): Promise<NotificationPermission | 'unsupported'> {
  setSoundEnabled(true);
  const played = playFile();
  const perm = (typeof Notification !== 'undefined' && Notification.permission === 'default')
    ? Notification.requestPermission().catch(() => 'default' as NotificationPermission) : Promise.resolve(null);
  const [r] = await Promise.all([played, perm]);
  if (r === 'error') chime();
  emit();
  return notifyPermission();
}
