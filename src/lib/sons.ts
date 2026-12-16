import { isSoundEnabled } from './alertSound';

const SONS = {
  agente: new URL('../assets/sounds/agente.mp3', import.meta.url).href,
  agendamento: new URL('../assets/sounds/agendamento.mp3', import.meta.url).href,
  acesso: new URL('../assets/sounds/acesso.mp3', import.meta.url).href,
};
export type Som = keyof typeof SONS;

let ctx: AudioContext | null = null;
const buffers: Partial<Record<Som, Promise<AudioBuffer>>> = {};
const ultimo: Partial<Record<Som, number>> = {};

const carregar = (c: AudioContext, som: Som) =>
  (buffers[som] ||= fetch(SONS[som]).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)));

// O navegador só libera áudio depois de um toque: prepara os três sons no primeiro.
function liberar() {
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  if (!AC) return;
  ctx ||= new AC() as AudioContext;
  void ctx.resume();
  (Object.keys(SONS) as Som[]).forEach(s => carregar(ctx!, s).catch(() => { delete buffers[s]; }));
}
if (typeof window !== 'undefined') ['pointerdown', 'keydown', 'touchend'].forEach(e => window.addEventListener(e, liberar, { passive: true }));

export async function tocar(som: Som, forcar = false) {
  const agora = Date.now();
  if (!forcar && agora - (ultimo[som] || 0) < (som === 'agente' ? 300 : 4000)) return;
  ultimo[som] = agora;
  if (som !== 'agente') navigator.vibrate?.([300, 120, 300, 120, 300]);
  else navigator.vibrate?.(80);
  if (!forcar && !isSoundEnabled()) return;
  if (!ctx) liberar();
  if (!ctx) return;
  try {
    await ctx.resume();
    const fonte = ctx.createBufferSource();
    fonte.buffer = await carregar(ctx, som);
    fonte.connect(ctx.destination);
    fonte.start();
  } catch { /* sem áudio */ }
}
