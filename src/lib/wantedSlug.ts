/**
 * Endereço escolhido no 1º passo do assistente (/comecar). Fica guardado no navegador para
 * acompanhar o cliente até o fim — seja ativando um produto NFC, criando o link grátis ou assinando o Pro.
 */
const KEY = 'airnext:wanted-slug';

export function getWantedSlug(): string {
  try { return localStorage.getItem(KEY) || ''; } catch { return ''; }
}
export function setWantedSlug(v: string): void {
  try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch { /* sem storage */ }
}
export function clearWantedSlug(): void { setWantedSlug(''); }
