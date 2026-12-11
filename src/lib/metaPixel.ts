/**
 * Meta Pixel (Facebook/Instagram Ads) — só no site institucional e na loja.
 *
 * Regras que fazem o Pixel funcionar certo e dentro da LGPD:
 *  - O ID vem de VITE_META_PIXEL_ID (não fica no código). Sem ID válido, nada é carregado.
 *  - O script só é baixado depois que o visitante aceita “Marketing” no banner. Se rejeitar, nada é enviado.
 *  - Perfis públicos, ativação, dashboard e admin NUNCA enviam dados ao Meta (a URL deles tem códigos e dados de terceiros).
 *  - O PageView automático por troca de rota (SPA) do Pixel fica desligado: quem dispara é este módulo, só nas páginas permitidas.
 */
export const META_PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID ?? '').trim();
// Igual ao Google Analytics do index.html: fora de airnext.com.br (localhost, previews) o Pixel fica desligado,
// para testes não sujarem os dados reais.
const HOST_OK = typeof location !== 'undefined' && /^(www\.)?airnext\.com\.br$/.test(location.hostname);
const VALID_ID = HOST_OK && /^\d{10,20}$/.test(META_PIXEL_ID);

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[]; push?: unknown; loaded?: boolean; version?: string; disablePushState?: boolean };
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq }
}

/** Páginas em que o Pixel pode medir. Todo o resto (perfis, /a/, /n/, /ativar, /dashboard, /admin, login…) fica de fora. */
const ALLOWED_EXACT = ['/'];
const ALLOWED_PREFIXES = [
  '/loja', '/produto', '/sobre', '/contato', '/o-que-e-nfc', '/suporte', '/tutoriais',
  '/politica-de-', '/termos-de-uso',
];
export function isMetaAllowedPath(pathname: string): boolean {
  const path = pathname.split(/[?#]/)[0] || '/';
  return ALLOWED_EXACT.includes(path) || ALLOWED_PREFIXES.some(p => path.startsWith(p));
}

let loaded = false;
let granted = false;
let lastPath: string | null = null;

function bootstrap(): void {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  const w = window;
  if (!w.fbq) {
    const n = function (...args: unknown[]) {
      if (n.callMethod) n.callMethod(...args); else n.queue!.push(args);
    } as Fbq;
    w.fbq = n;
    if (!w._fbq) w._fbq = n;
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
  }
  w.fbq.disablePushState = true;          // PageView por rota fica por nossa conta
  w.fbq('consent', 'revoke');             // começa SEM permissão…
  w.fbq('init', META_PIXEL_ID);           // …e só libera depois do “grant”
}

/** Aplica a escolha do banner. Chame na carga (escolha salva) e a cada mudança. */
export function setMetaConsent(prefs: { marketing: boolean }): void {
  if (!VALID_ID || typeof window === 'undefined') return;
  if (prefs.marketing) {
    bootstrap();
    window.fbq?.('consent', 'grant');
    granted = true;
    lastPath = null;
    metaPageView(window.location.pathname); // a página em que o visitante aceitou também conta
  } else {
    granted = false;
    lastPath = null;
    if (loaded) window.fbq?.('consent', 'revoke');
  }
}

/** PageView da rota atual (ignora páginas não permitidas e repetição imediata). */
export function metaPageView(pathname: string): void {
  if (!granted || !window.fbq || !isMetaAllowedPath(pathname)) return;
  const path = pathname.split(/[?#]/)[0] || '/';
  if (path === lastPath) return;
  lastPath = path;
  window.fbq('track', 'PageView');
}

/** Evento de conversão (AddToCart, Lead…). Só envia com consentimento e em página permitida. Sem dados pessoais. */
export function metaTrack(event: string, params?: Record<string, unknown>): void {
  if (!granted || !window.fbq || !isMetaAllowedPath(window.location.pathname)) return;
  window.fbq('track', event, params);
}
