import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { X, Camera, AlertCircle, Focus } from 'lucide-react';
import { createQrDetector, isBarcodeDetectorSupported } from '../lib/qrScanner';

interface QrScannerProps {
  isOpen: boolean;
  onClose: () => void;
  /** Chamado com o texto bruto lido do QR (URL completa ou só o código) assim que um QR é detectado. */
  onDetected: (rawValue: string) => void;
}

/**
 * Modal de leitura de QR Code pela câmera do dispositivo. Usado em
 * "Ativar Produto" (ActivationPage) para ativar a placa escaneando o QR
 * impresso nela, em vez de digitar o código manualmente — mesma ideia do
 * "Ativar NFC ou QR Code" do fluxo físico.
 *
 * Mesmo conceito de fallback usado para a Web NFC API: se o navegador não
 * suportar leitura nativa de QR, mostra um aviso e o cliente digita o
 * código manualmente (o fluxo continua funcionando normalmente).
 */
interface Lens {
  id: string;
  label: string;
}

const LENS_KEY = 'airnect:qr-lens';
const BEST_KEY = 'airnect:qr-best-cam';
const ZOOM_05 = '__zoom05';
const MAIN_1X = '__main';
/** Nome de lente ultra-angular (0.5×) como aparece em iOS/Android com permissão já concedida. */
const ULTRA_RE = /ultra[\s-]?wide|ultrawide|0[.,]5\s?x?/i;
/** Telefoto / zoom óptico: foca longe e mal de perto, ruim para QR de placa. */
const TELE_RE = /tele|zoom|\b[2-9](\.\d)?\s?x\b/i;
const FRONT_RE = /front|user|selfie|frontal|face/i;
/** Full HD: QR pequeno/impresso fica bem mais legível que em 720p, e o detector nativo dá conta. */
const HD = { width: { ideal: 1920 }, height: { ideal: 1080 } };

function readLensChoice(): string {
  try { return localStorage.getItem(LENS_KEY) || 'auto'; } catch { return 'auto'; }
}

async function openStream(video: MediaTrackConstraints): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({ video, audio: false });
}

/** Aplica uma restrição avançada isolada (se uma não existir no aparelho, as outras continuam valendo). */
async function tryAdvanced(track: MediaStreamTrack, constraint: Record<string, unknown>) {
  try { await track.applyConstraints({ advanced: [constraint as MediaTrackConstraintSet] }); } catch { /* aparelho não suporta */ }
}

const hasContinuousFocus = (caps: any) => Array.isArray(caps?.focusMode) && caps.focusMode.includes('continuous');

/**
 * Nota de uma câmera para ler QR: foco contínuo pesa mais (é o que mantém o código nítido de perto),
 * depois resolução máxima. Empate fica com a primeira da lista (no Android a principal é a câmera 0).
 */
function scoreCaps(caps: any): number {
  let score = 0;
  if (hasContinuousFocus(caps)) score += 10;
  else if (Array.isArray(caps?.focusMode) && caps.focusMode.includes('single-shot')) score += 3;
  const w = caps?.width?.max ?? 0;
  if (w >= 3000) score += 4; else if (w >= 1920) score += 3; else if (w >= 1280) score += 1;
  return score;
}

/** Abre cada candidata rapidamente, mede e fecha. O vencedor fica salvo para não sondar de novo. */
async function pickBestByProbe(candidates: MediaDeviceInfo[]): Promise<string> {
  try {
    const cached = localStorage.getItem(BEST_KEY);
    if (cached && candidates.some((d) => d.deviceId === cached)) return cached;
  } catch { /* sem storage */ }

  let bestId = '';
  let bestScore = -1;
  for (const d of candidates) {
    try {
      const st = await openStream({ deviceId: { exact: d.deviceId } });
      const score = scoreCaps(st.getVideoTracks()[0]?.getCapabilities?.() ?? {});
      st.getTracks().forEach((t) => t.stop());
      if (score > bestScore) { bestScore = score; bestId = d.deviceId; }
    } catch { /* câmera ocupada/indisponível: pula */ }
  }
  if (bestId) { try { localStorage.setItem(BEST_KEY, bestId); } catch { /* ok */ } }
  return bestId;
}

/**
 * Modal de leitura de QR Code pela câmera do dispositivo. Usado em
 * "Ativar Produto" (ActivationPage) para ativar a placa escaneando o QR
 * impresso nela, em vez de digitar o código manualmente — mesma ideia do
 * "Ativar NFC ou QR Code" do fluxo físico.
 *
 * Nitidez: pede resolução HD e foco contínuo; e, quando o aparelho tem
 * lente ultra-angular, abre na câmera principal 1× (a que melhor foca e
 * resolve QR); a ultra-angular fica só como opção manual. Botões 0.5× / 1× (ou "Câmera N") permitem trocar de lente, e a
 * escolha fica salva neste aparelho.
 *
 * Mesmo conceito de fallback usado para a Web NFC API: se o navegador não
 * suportar leitura nativa de QR, mostra um aviso e o cliente digita o
 * código manualmente (o fluxo continua funcionando normalmente).
 */
export function QrScanner({ isOpen, onClose, onDetected }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const focusTimer = useRef<number | undefined>(undefined);
  const [error, setError] = useState('');
  const [lensChoice, setLensChoice] = useState<string>(readLensChoice);
  const [lenses, setLenses] = useState<Lens[]>([]);
  const [activeLens, setActiveLens] = useState('');
  const [restartKey, setRestartKey] = useState(0);
  const [ring, setRing] = useState<{ x: number; y: number; id: number } | null>(null);
  const supported = isBarcodeDetectorSupported();

  useEffect(() => {
    if (!isOpen || !supported) return;

    let cancelled = false;
    const detector = createQrDetector();
    let lastRun = 0;

    const stopStream = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      trackRef.current = null;
    };

    // ~12 leituras por segundo bastam e poupam bateria/CPU em vídeo HD.
    async function tick(now = 0) {
      if (cancelled || !detector || !videoRef.current) return;
      if (now - lastRun >= 80 && videoRef.current.readyState >= 2) {
        lastRun = now;
        try {
          const results = await detector.detect(videoRef.current);
          if (results.length > 0 && !cancelled) {
            onDetected(results[0].rawValue);
            return; // Encontrou — o componente pai fecha o modal e processa o código.
          }
        } catch {
          // Quadro inválido pontual (ex.: vídeo ainda carregando) — ignora e tenta de novo.
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    }

    async function attach(stream: MediaStream) {
      if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return false; }
      stopStream();
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      return true;
    }

    async function start() {
      try {
        // 1) Abre uma câmera traseira (ou a lente que o cliente salvou).
        let stream: MediaStream;
        const savedDevice = lensChoice !== 'auto' && !lensChoice.startsWith('__') ? lensChoice : null;
        try {
          stream = await openStream(savedDevice
            ? { deviceId: { exact: savedDevice }, ...HD }
            : { facingMode: { ideal: 'environment' }, ...HD });
        } catch (e: any) {
          if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') throw e;
          stream = await openStream({ facingMode: { ideal: 'environment' }, ...HD });
        }
        if (!(await attach(stream))) return;

        let track = stream.getVideoTracks()[0];
        const caps: any = track.getCapabilities?.() ?? {};
        const zoomMin: number | undefined = typeof caps.zoom?.min === 'number' ? caps.zoom.min : undefined;
        const currentId = track.getSettings?.().deviceId;

        // 2) Descobre as lentes disponíveis (os nomes só aparecem depois da permissão).
        let devs: MediaDeviceInfo[] = [];
        try { devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'); } catch { /* segue sem lista */ }
        const back = devs.filter((d) => !FRONT_RE.test(d.label));
        const ultra = back.find((d) => ULTRA_RE.test(d.label));
        // Candidatas a "principal": nem ultra-angular nem telefoto.
        const candidates = back.filter((d) => d !== ultra && !TELE_RE.test(d.label));

        // 3) Melhor câmera para QR = a principal (1×) com foco contínuo. A câmera padrão do navegador já costuma
        //    ser ela; só sonda as outras se a atual não for candidata ou não tiver autofoco.
        let main: MediaDeviceInfo | undefined = candidates.find((d) => d.deviceId === currentId);
        if ((!main || !hasContinuousFocus(caps)) && candidates.length > 1) {
          const bestId = await pickBestByProbe(candidates);
          main = candidates.find((d) => d.deviceId === bestId) ?? main;
        }
        if (!main) main = candidates[0];
        if (cancelled) return;

        let list: Lens[] = [];
        if (ultra && main) list = [{ id: ultra.deviceId, label: '0.5×' }, { id: main.deviceId, label: '1×' }];
        else if (zoomMin !== undefined && zoomMin < 1) list = [{ id: ZOOM_05, label: '0.5×' }, { id: MAIN_1X, label: '1×' }];
        else if (candidates.length > 1) list = candidates.map((d, i) => ({ id: d.deviceId, label: `Câmera ${i + 1}` }));

        // Escolha do cliente vale; no automático, sempre a principal (nunca a ultra-angular).
        let target = lensChoice;
        if (target === 'auto' || !list.some((l) => l.id === target)) {
          target = zoomMin !== undefined && zoomMin < 1 && !ultra ? MAIN_1X : (main?.deviceId || currentId || '');
        }

        if (target && !target.startsWith('__') && target !== currentId) {
          try {
            const next = await openStream({ deviceId: { exact: target }, ...HD });
            if (await attach(next)) track = next.getVideoTracks()[0];
            else return;
          } catch { /* mantém a lente atual */ }
        }

        // 4) Nitidez: foco contínuo e, se for lente virtual, o zoom 0.5× / 1×.
        const tcaps: any = track.getCapabilities?.() ?? {};
        if (Array.isArray(tcaps.focusMode) && tcaps.focusMode.includes('continuous')) {
          await tryAdvanced(track, { focusMode: 'continuous' });
        }
        if (target === ZOOM_05 && zoomMin !== undefined) await tryAdvanced(track, { zoom: Math.max(zoomMin, 0.5) });
        if (target === MAIN_1X) await tryAdvanced(track, { zoom: Math.max(zoomMin ?? 1, 1) });

        if (cancelled) return;
        trackRef.current = track;
        setLenses(list);
        setActiveLens(target);
        tick();
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
              ? 'Permissão de câmera negada. Habilite o acesso à câmera nas configurações do navegador.'
              : 'Não foi possível acessar a câmera deste dispositivo.'
          );
        }
      }
    }

    setError('');
    start();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.clearTimeout(focusTimer.current);
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, supported, lensChoice, restartKey]);

  const selectLens = (id: string) => {
    try { localStorage.setItem(LENS_KEY, id); } catch { /* modo privado */ }
    setLensChoice(id);
  };

  // Some o anel de foco depois de um instante.
  useEffect(() => {
    if (!ring) return;
    const t = window.setTimeout(() => setRing(null), 1100);
    return () => window.clearTimeout(t);
  }, [ring]);

  /**
   * Foca no ponto (nx, ny) — frações de 0 a 1 do quadro da câmera. Usa foco de um disparo (+ ponto de interesse,
   * quando o aparelho aceita) e volta ao foco contínuo. Sem controle de foco no aparelho, reinicia a câmera,
   * o que faz o autofoco recomeçar.
   */
  const focusAt = async (nx: number, ny: number) => {
    const track = trackRef.current;
    if (!track) return;
    const caps: any = track.getCapabilities?.() ?? {};
    const modes: string[] = Array.isArray(caps.focusMode) ? caps.focusMode : [];
    const canSingle = modes.includes('single-shot');
    const canContinuous = modes.includes('continuous');
    const poi = !!(navigator.mediaDevices.getSupportedConstraints?.() as any)?.pointsOfInterest;

    if (!canSingle && !canContinuous) {
      setRestartKey((k) => k + 1);
      return;
    }
    if (poi) await tryAdvanced(track, { pointsOfInterest: [{ x: nx, y: ny }] });
    if (canSingle) {
      await tryAdvanced(track, { focusMode: 'single-shot' });
      window.clearTimeout(focusTimer.current);
      if (canContinuous) {
        focusTimer.current = window.setTimeout(() => { void tryAdvanced(track, { focusMode: 'continuous' }); }, 1500);
      }
    } else {
      // Só contínuo: reaplicar faz o aparelho refazer o foco no ponto indicado.
      await tryAdvanced(track, { focusMode: 'continuous' });
    }
  };

  const onTapVideo = (e: ReactMouseEvent<HTMLDivElement>) => {
    const box = boxRef.current;
    const v = videoRef.current;
    if (!box || !v) return;
    const r = box.getBoundingClientRect();
    const cw = r.width, ch = r.height;
    const vw = v.videoWidth || cw, vh = v.videoHeight || ch;
    // O vídeo usa object-cover: converte o toque (tela) em posição no sensor, descontando o corte.
    const scale = Math.max(cw / vw, ch / vh);
    const dw = vw * scale, dh = vh * scale;
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    setRing({ x: px, y: py, id: Date.now() });
    void focusAt(clamp((px + (dw - cw) / 2) / dw), clamp((py + (dh - ch) / 2) / dh));
  };

  const onFocusButton = () => {
    const box = boxRef.current;
    if (box) setRing({ x: box.clientWidth / 2, y: box.clientHeight / 2, id: Date.now() });
    void focusAt(0.5, 0.5);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-sm rounded-2xl bg-[#0a0a0a] border border-white/10 overflow-hidden">
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-5 pb-3 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ap-btn/20 mb-3">
            <Camera className="h-6 w-6 text-ap-link" />
          </div>
          <h3 className="text-white font-bold text-lg">Escanear QR Code</h3>
          <p className="text-zinc-400 text-sm mt-1">Aponte a câmera para o QR Code impresso na placa</p>
        </div>

        {supported ? (
          error ? (
            <div className="px-6 pb-6">
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 flex gap-2 text-sm text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            </div>
          ) : (
            <>
              <div
                ref={boxRef}
                onClick={onTapVideo}
                className="relative mx-5 mb-3 rounded-xl overflow-hidden bg-black aspect-square cursor-crosshair"
              >
                <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
                <div className="absolute inset-6 border-2 border-white/60 rounded-2xl pointer-events-none" />
                {ring && (
                  <div
                    key={ring.id}
                    className="pointer-events-none absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-orange-300 animate-in zoom-in-150 fade-in duration-200"
                    style={{ left: ring.x, top: ring.y }}
                  />
                )}
                <div
                  className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={onFocusButton}
                    className="flex min-h-[44px] items-center gap-2 rounded-full bg-black/50 px-4 text-[14px] font-semibold text-white backdrop-blur-md active:bg-black/70"
                  >
                    <Focus className="h-4 w-4" aria-hidden />
                    Focar
                  </button>
                  {lenses.length > 1 && (
                    <div role="radiogroup" aria-label="Lente da câmera" className="flex items-center gap-1 rounded-full bg-black/50 p-1 backdrop-blur-md">
                      {lenses.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          role="radio"
                          aria-checked={activeLens === l.id}
                          onClick={() => selectLens(l.id)}
                          className={`min-h-[36px] min-w-[44px] rounded-full px-3 text-[13px] font-semibold transition-colors ${activeLens === l.id ? 'bg-white text-black' : 'text-white/80'}`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <p className="px-5 pb-5 text-center text-xs text-zinc-500">Toque na imagem para focar no QR Code.</p>
            </>
          )
        ) : (
          <div className="px-6 pb-6">
            <div className="rounded-xl bg-orange-500/10 border border-orange-500/20 p-4 flex gap-2 text-sm text-orange-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Este navegador não suporta leitura de QR Code pela câmera. Feche esta janela e digite o código manualmente.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
