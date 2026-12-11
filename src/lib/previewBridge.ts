/** Mensagens trocadas entre o editor e a prévia (iframe da própria página pública, mesma origem). */
export const PREVIEW_MSG = 'airnext:preview';
export const PREVIEW_READY = 'airnext:preview-ready';
/** Rota que desenha a página pública a partir de um rascunho enviado pelo editor. */
export const PREVIEW_ROUTE = '/editor-preview';
/**
 * URL realmente carregada no iframe. O servidor de produção devolve 404 para caminhos que não conhece
 * (como /editor-preview), mesmo com a rota existindo no React. A raiz "/" sempre responde 200, então a
 * prévia vai nela com um parâmetro; o App troca a landing pela página pública em modo prévia.
 */
export const PREVIEW_PARAM = '__preview';
export const PREVIEW_SRC = `/?${PREVIEW_PARAM}=1`;
/** true quando a URL atual é a da prévia (rota antiga ou raiz com o parâmetro). */
export const isPreviewLocation = (pathname: string, search: string): boolean => {
  if (pathname === PREVIEW_ROUTE) return true;
  if (pathname !== '/' && pathname !== '') return false;
  try { return new URLSearchParams(search).get(PREVIEW_PARAM) === '1'; } catch { return false; }
};
/** Largura lógica do celular simulado (px). */
export const PREVIEW_DEVICE_W = 390;

/**
 * Origem usada no postMessage. Em ambientes de pré-visualização com sandbox (iframe sem allow-same-origin)
 * `window.location.origin` vale "null" e postMessage com esse alvo LANÇA erro — o que travava a prévia
 * no "carregando". Nesses casos usamos "*" (a segurança vem de conferir `e.source`, não da origem).
 */
export const previewTargetOrigin = (): string => {
  try { const o = window.location.origin; return !o || o === 'null' ? '*' : o; } catch { return '*'; }
};
/** Aceita a mensagem se vier da mesma origem OU se a origem for opaca ("null") — a fonte é conferida à parte. */
export const previewOriginOk = (e: MessageEvent): boolean => {
  try { return e.origin === window.location.origin || e.origin === 'null' || window.location.origin === 'null'; } catch { return true; }
};
