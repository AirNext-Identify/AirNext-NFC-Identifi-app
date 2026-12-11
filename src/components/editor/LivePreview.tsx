import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';

import { PREVIEW_DEVICE_W, PREVIEW_MSG, PREVIEW_READY, PREVIEW_SRC, previewOriginOk, previewTargetOrigin } from '../../lib/previewBridge';

/**
 * Prévia ao vivo: carrega a PRÓPRIA página pública (rota /editor-preview, mesmos componentes e mesma
 * lógica de renderização) num iframe com largura de celular e envia o rascunho a cada alteração.
 * Ocupa toda a área do pai (defina altura/largura no elemento que a contém).
 */
/** `version`: texto que muda a cada alteração do rascunho (evita reenviar quando nada mudou). */
export default function LivePreview({ product, version, device = 'mobile' }: { product: any; version?: string; device?: 'mobile' | 'desktop' }) {
  // Computador: a página pública real em 1100 px de largura (com os pontos de quebra de tela larga).
  const devW = device === 'desktop' ? 1100 : PREVIEW_DEVICE_W;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const latest = useRef(product);
  const ready = useRef(false);
  const [isReady, setIsReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [box, setBox] = useState({ w: PREVIEW_DEVICE_W, h: 700 });
  const versionRef = useRef<string | undefined>(version);
  latest.current = product;
  versionRef.current = version;

  const cache = useRef<{ key: string; clean: any } | null>(null);
  const send = useCallback(() => {
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    try {
      // Cópia “limpa” (JSON): funções, nós do DOM ou valores não clonáveis derrubariam o postMessage.
      // Reaproveita a cópia enquanto a versão não muda (rascunhos com imagens grandes ficam pesados).
      const key = versionRef.current;
      let clean: any;
      if (key !== undefined && cache.current?.key === key) clean = cache.current.clean;
      else { clean = JSON.parse(JSON.stringify(latest.current ?? {})); if (key !== undefined) cache.current = { key, clean }; }
      win.postMessage({ type: PREVIEW_MSG, product: clean }, previewTargetOrigin());
    } catch (e) {
      console.error('Falha ao atualizar a prévia:', e);
    }
  }, []);

  // A página da prévia avisa quando está pronta (e também se recarregar).
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (!previewOriginOk(e) || e.source !== frameRef.current?.contentWindow) return;
      if (e.data?.type !== PREVIEW_READY) return;
      ready.current = true; setIsReady(true); setFailed(false);
      // `ack`: o iframe confirmou o rascunho (nada a reenviar). Sem `ack`: a página acabou de montar (ou recarregou) e espera o rascunho.
      if (!e.data.ack) send();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [send]);

  // Não depende de um único aviso “pronto”: reenvia o rascunho até a página da prévia confirmar que o recebeu
  // (cobre o aviso perdido, o iframe ainda carregando e recarregamentos do iframe).
  useEffect(() => {
    if (isReady) return;
    send();
    const id = window.setInterval(send, 700);
    return () => window.clearInterval(id);
  }, [isReady, reloadKey, send]);

  // Cada alteração do rascunho chega à prévia em instantes (agrupa digitação rápida).
  useEffect(() => {
    const t = window.setTimeout(send, 150);
    return () => window.clearTimeout(t);
  }, [version ?? product, send]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setBox({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Se a página da prévia não avisar que está pronta em alguns segundos, mostra “Tentar de novo”.
  useEffect(() => {
    if (isReady) return;
    const t = window.setTimeout(() => setFailed(true), 15000);
    return () => window.clearTimeout(t);
  }, [isReady, reloadKey]);

  // Quando demora, descobre o motivo (rota 404, bloqueio de iframe do servidor…) para não ficar só “carregando”.
  const [why, setWhy] = useState('');
  useEffect(() => {
    if (!failed) return;
    let off = false;
    fetch(PREVIEW_SRC, { cache: 'no-store' }).then(r => {
      if (off) return;
      const xfo = (r.headers.get('x-frame-options') || '').toLowerCase();
      const csp = (r.headers.get('content-security-policy') || '').toLowerCase();
      const ct = r.headers.get('content-type') || '';
      if (!r.ok) setWhy(`O servidor respondeu ${r.status} para ${PREVIEW_SRC}. Confirme o redirecionamento de SPA (todas as rotas → index.html).`);
      else if (xfo === 'deny' || /frame-ancestors\s+('none'|none)/.test(csp)) setWhy('O servidor bloqueia a página dentro de iframe (X-Frame-Options/CSP frame-ancestors). Libere SAMEORIGIN / \'self\'.');
      else if (!/html/i.test(ct)) setWhy(`A rota devolveu “${ct || 'sem tipo'}” em vez de HTML.`);
      else setWhy('A página abriu, mas não respondeu. Abra o console (F12) e veja o primeiro erro vermelho.');
    }).catch(() => { if (!off) setWhy('Não foi possível alcançar a rota da prévia (rede/servidor).'); });
    return () => { off = true; };
  }, [failed, reloadKey]);

  const reload = () => { ready.current = false; setIsReady(false); setFailed(false); setReloadKey(k => k + 1); };

  const scale = Math.max(box.w, 1) / devW;

  return (
    <div className="dash-keep relative h-full w-full overflow-hidden rounded-[34px] border-[6px] border-zinc-800 bg-zinc-900 shadow-2xl">
      <div ref={boxRef} className="relative h-full w-full overflow-hidden">
        <iframe
          key={reloadKey}
          ref={frameRef}
          src={PREVIEW_SRC}
          title="Prévia da sua página"
          tabIndex={-1}
          onLoad={() => { send(); }}
          className="absolute left-0 top-0 border-0"
          style={{ width: devW, height: box.h / scale, transform: `scale(${scale})`, transformOrigin: '0 0' }}
        />
        {!isReady && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-900 px-6 text-center text-zinc-400" role="status">
            {failed ? (
              <>
                <p className="text-sm font-semibold text-zinc-200">Não foi possível carregar a prévia.</p>
                {why && <p className="max-w-[260px] text-[11px] leading-snug text-zinc-400">{why}</p>}
                <a href={PREVIEW_SRC} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold text-sky-300 underline underline-offset-2">Abrir a rota da prévia em nova aba</a>
                <button type="button" onClick={reload} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-zinc-900 active:scale-95">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" /> Tentar de novo
                </button>
              </>
            ) : (
              <>
                <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                <span className="sr-only">Carregando a prévia</span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
