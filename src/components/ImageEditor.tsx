import { useState, useRef, useCallback, useEffect, useMemo, type CSSProperties } from 'react';
import {
  X, RotateCw, RotateCcw, FlipHorizontal2, FlipVertical2, Check, Camera, Grid3x3, Sparkles, Loader2, Ruler,
  Smartphone, Move, Palette, Maximize2, Eye, Crosshair, ImagePlus,
} from 'lucide-react';
import { coverMaskStyle } from '../lib/coverFade';

/* ───────────────────────── tipos públicos ───────────────────────── */

/** O que o mockup mostra ao redor da imagem que está sendo editada (vem do perfil atual). */
export interface MockupContext {
  cover?: string;
  wallpaper?: string;        // url, data: ou CSS de fundo (gradiente/cor)
  avatar?: string;
  name?: string;
  primary?: string;
  avatarShape?: 'rounded' | 'circle' | 'portrait';
  coverH?: number;           // px (referência 420 de largura); 0/undefined = padrão
  coverBlend?: number;       // 0–100
}

export type EditorKind = 'cover' | 'wallpaper' | 'avatar' | 'gallery' | 'generic';

/** Devolvido junto da imagem: a proporção usada e, para capa/fundo, a altura e a mistura escolhidas no mockup. */
export interface EditorMeta { aspect: number; coverH?: number; coverBlend?: number }

interface Props {
  onSave: (dataUrl: string, meta?: EditorMeta) => void;
  onCancel?: () => void;
  onClose?: () => void;
  initialImage?: string;
  title?: string;
  /** Proporção largura/altura do recorte. 1 = quadrado, 3 = capa larga, 16/9 = galeria, 9/16 = fundo retrato. */
  aspect?: number;
  outputLongEdge?: number;
  outputQuality?: number;
  helperText?: string;
  kind?: EditorKind;
  mockup?: MockupContext;
}

/* ───────────────────────── constantes ───────────────────────── */

const REF_W = 420; // largura de referência do cartão do perfil (px) para a altura da capa
const MAX_ZOOM = 6;
const PRESETS: { id: string; label: string; v: number | 'original' }[] = [
  { id: 'orig', label: 'Original', v: 'original' },
  { id: '1', label: '1:1', v: 1 },
  { id: '45', label: '4:5', v: 4 / 5 },
  { id: '43', label: '4:3', v: 4 / 3 },
  { id: '169', label: '16:9', v: 16 / 9 },
  { id: '31', label: '3:1', v: 3 },
  { id: '916', label: '9:16', v: 9 / 16 },
];
const SIZES = [800, 1080, 1400, 2000, 2400];

type Tab = 'mockup' | 'pos' | 'color' | 'size';
type Fill = 'blur' | 'color' | 'none';

interface Adj { zoom: number; rot: number; nx: number; ny: number; flipX: boolean; flipY: boolean; bri: number; con: number; sat: number; fill: Fill; fillColor: string }
const INITIAL: Adj = { zoom: 1, rot: 0, nx: 0, ny: 0, flipX: false, flipY: false, bri: 100, con: 100, sat: 100, fill: 'blur', fillColor: '#111111' };

const cssFilter = (a: Adj) => (a.bri === 100 && a.con === 100 && a.sat === 100 ? 'none' : `brightness(${a.bri}%) contrast(${a.con}%) saturate(${a.sat}%)`);
const imgTransform = (a: Adj) => `translate(${a.nx * 100}%, ${a.ny * 100}%) rotate(${a.rot}deg) scale(${a.flipX ? -a.zoom : a.zoom}, ${a.flipY ? -a.zoom : a.zoom})`;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const CHECKER = 'repeating-conic-gradient(#2a2a2e 0% 25%, #1c1c20 0% 50%) 50% / 16px 16px';

/* ───────────────────────── recorte ao vivo (stage e mockup usam o mesmo) ───────────────────────── */

/** Desenha o resultado do recorte em qualquer tamanho: tudo em porcentagem, então bate com o que será exportado. */
function LiveCrop({ src, aspect, adj, className = '', style }: { src: string; aspect: number; adj: Adj; className?: string; style?: CSSProperties }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: String(aspect), background: adj.fill === 'color' ? adj.fillColor : adj.fill === 'none' ? CHECKER : '#000', ...style }}>
      {adj.fill === 'blur' && <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover blur-xl" style={{ filter: cssFilter(adj) }} draggable={false} />}
      <img src={src} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-contain" style={{ transform: imgTransform(adj), transformOrigin: 'center', filter: cssFilter(adj) }} draggable={false} />
    </div>
  );
}

/* ───────────────────────── mockup do perfil ───────────────────────── */

function ProfileMockup({ kind, ctx, src, aspect, adj, coverH, blend, before }: {
  kind: EditorKind; ctx: MockupContext; src: string | null; aspect: number; adj: Adj; coverH: number; blend: number; before: boolean;
}) {
  const live = !before && !!src;
  const primary = ctx.primary || '#4DB5FF';
  const shape = ctx.avatarShape || 'circle';
  const wp = ctx.wallpaper || '';
  const wpIsImg = /^(https?:|data:|blob:)/.test(wp);
  // Altura da capa no mockup: no modo capa acompanha o recorte inteiro (nada é cortado); nos demais usa a altura salva.
  const coverAspect = kind === 'cover' ? aspect : coverH > 0 ? REF_W / coverH : 3;
  const maskD = { coverH, coverTop: 0, coverFocus: -1, coverBlend: blend, coverTopBlend: 0 };
  const avatarRadius = shape === 'circle' ? '9999px' : shape === 'portrait' ? '14px' : '18px';

  return (
    <div className="relative mx-auto w-full max-w-[236px] overflow-hidden rounded-[2.1rem] border-[6px] border-zinc-700 bg-black shadow-[0_24px_60px_-20px_rgba(0,0,0,.8)] ring-1 ring-white/10" style={{ aspectRatio: '9 / 18.5' }}>
      {/* fundo da página */}
      <div className="absolute inset-0 overflow-hidden" style={!wpIsImg ? { background: wp || 'linear-gradient(160deg,#0b1220,#101a30 55%,#0a0f1c)' } : undefined}>
        {kind === 'wallpaper' && live && src ? (
          <LiveCrop src={src} aspect={aspect} adj={adj} className="absolute left-1/2 top-0 -translate-x-1/2" style={{ height: '100%', width: 'auto', minWidth: '100%' }} />
        ) : wpIsImg ? (
          <img src={wp} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        ) : null}
        <div className="absolute inset-0 bg-black/10" />
      </div>

      {/* conteúdo */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="relative w-full" style={{ aspectRatio: String(coverAspect), ...(ctx.cover || (kind === 'cover' && live) ? coverMaskStyle(maskD) : null) }}>
          {kind === 'cover' && live && src ? (
            <LiveCrop src={src} aspect={aspect} adj={adj} className="absolute inset-0" style={{ aspectRatio: 'auto' }} />
          ) : ctx.cover ? (
            <img src={ctx.cover} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
          ) : (
            <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${primary}66, ${primary}11)` }} />
          )}
        </div>

        <div className="relative -mt-7 flex flex-col items-center px-3">
          <div className="relative z-10 h-14 w-14 overflow-hidden border-2 border-zinc-900 bg-zinc-800 shadow-lg" style={{ borderRadius: avatarRadius }}>
            {kind === 'avatar' && live && src ? (
              <LiveCrop src={src} aspect={aspect} adj={adj} className="absolute inset-0 h-full w-full" style={{ aspectRatio: 'auto' }} />
            ) : ctx.avatar ? (
              <img src={ctx.avatar} alt="" className="h-full w-full object-cover" draggable={false} />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-zinc-500"><Camera className="h-5 w-5" /></div>
            )}
          </div>
          <p className="mt-2 max-w-full truncate text-[11px] font-bold text-white drop-shadow">{ctx.name || 'Seu nome'}</p>
          <p className="text-[8px] text-white/60">Sua descrição aqui</p>
          <div className="mt-3 w-full space-y-1.5">
            {[0, 1, 2].map(i => (
              <div key={i} className="flex h-6 items-center justify-center rounded-full text-[8px] font-bold text-white/90 backdrop-blur" style={{ background: i === 0 ? primary : 'rgba(255,255,255,.12)', color: i === 0 ? '#06121f' : undefined }}>
                {['Falar no WhatsApp', 'Instagram', 'Localização'][i]}
              </div>
            ))}
            {kind === 'gallery' || kind === 'generic' ? (
              live && src ? <LiveCrop src={src} aspect={aspect} adj={adj} className="w-full rounded-xl" /> : null
            ) : null}
          </div>
        </div>

        {/* linha da divisão capa × fundo */}
        {(kind === 'cover' || kind === 'wallpaper') && (
          <div className="pointer-events-none absolute inset-x-0 z-20 flex items-center gap-1" style={{ top: `${Math.min(60, (1 / coverAspect) / (18.5 / 9) * 100)}%`, transform: 'translateY(-50%)' }}>
            <span className="h-px flex-1 border-t border-dashed border-white/70" />
            <span className="rounded bg-black/70 px-1 text-[7px] font-bold text-[#ffffff]">{coverH > 0 ? `${coverH}px` : 'divisão'}</span>
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute left-1/2 top-1.5 z-30 h-3.5 w-16 -translate-x-1/2 rounded-full bg-black" />
    </div>
  );
}

/* ───────────────────────── controles pequenos ───────────────────────── */

function Num({ label, value, min, max, step = 1, unit, onChange, hint }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (n: number) => void; hint?: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-zinc-300">{label}</span>
        <label className="flex items-center gap-1 font-mono text-zinc-400">
          <input type="number" value={Number.isFinite(value) ? Math.round(value * 100) / 100 : 0} min={min} max={max} step={step} aria-label={label}
            onChange={e => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(clamp(n, min, max)); }}
            className="w-[68px] rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-right text-xs text-white outline-none focus:border-[#4DB5FF]/70" />
          {unit && <span>{unit}</span>}
        </label>
      </div>
      <input type="range" min={min} max={max} step={step} value={clamp(value, min, max)} onChange={e => onChange(Number(e.target.value))} aria-label={label} className="h-2 w-full cursor-pointer accent-[#4DB5FF]" />
      {hint && <p className="mt-1 text-[11px] leading-snug text-zinc-500">{hint}</p>}
    </div>
  );
}

const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${on ? 'border-[#4DB5FF] bg-[#4DB5FF]/15 text-[#7CC8FF]' : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/10'}`;

/* ───────────────────────── editor ───────────────────────── */

export default function ImageEditor({
  onSave, onCancel, onClose, initialImage, title = 'Editar Imagem', aspect: aspectProp = 4 / 3, helperText,
  outputLongEdge = 1400, outputQuality = 0.95, kind = 'generic', mockup = {},
}: Props) {
  const close = onClose || onCancel || (() => {});
  const [imageSrc, setImageSrc] = useState<string | null>(initialImage || null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [adj, setAdj] = useState<Adj>(INITIAL);
  const [aspect, setAspect] = useState(aspectProp);
  const [presetId, setPresetId] = useState<string>('');
  const [coverH, setCoverH] = useState<number>(mockup.coverH && mockup.coverH > 0 ? mockup.coverH : 0);
  const [blend, setBlend] = useState<number>(typeof mockup.coverBlend === 'number' ? mockup.coverBlend : 66);
  const [touchedCover, setTouchedCover] = useState(false);
  const [longEdge, setLongEdge] = useState(outputLongEdge);
  const [tab, setTab] = useState<Tab>('mockup');
  const [showGrid, setShowGrid] = useState(true);
  const [showRulers, setShowRulers] = useState(true);
  const [before, setBefore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [removingBg, setRemovingBg] = useState(false);
  const [bgRemoved, setBgRemoved] = useState(false);
  const [stage, setStage] = useState({ w: 320, h: 320 });
  const [dragging, setDragging] = useState(false);

  const originalSrcRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; nx: number; ny: number } | null>(null);

  const patch = (p: Partial<Adj>) => setAdj(a => ({ ...a, ...p }));
  const isCoverish = kind === 'cover' || kind === 'wallpaper';

  /* tamanho do palco → tamanho do quadro (cabe inteiro, sem estourar a tela) */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStage({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setStage({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, [imageSrc]);
  const pad = showRulers ? 34 : 14;
  const availW = Math.max(120, stage.w - pad * 2);
  const availH = Math.max(120, stage.h - pad * 2);
  const frameW = Math.min(availW, availH * aspect);
  const frameH = frameW / aspect;

  /* medidas da saída */
  const scaleOut = longEdge / Math.max(frameW, frameH);
  const outW = Math.max(1, Math.round(frameW * scaleOut));
  const outH = Math.max(1, Math.round(frameH * scaleOut));

  /** Preenche: a imagem cobre o quadro todo. */
  const fitCover = useCallback((asp: number, nat: { w: number; h: number } | null) => {
    if (!nat) return;
    const a = Math.max(asp / nat.w, 1 / nat.h);
    const c = Math.min(asp / nat.w, 1 / nat.h);
    setAdj(p => ({ ...p, zoom: clamp(a / c, 1, MAX_ZOOM), rot: 0, nx: 0, ny: 0, flipX: false, flipY: false }));
  }, []);
  /** Inteira: nada é cortado. */
  const fitContain = () => patch({ zoom: 1, rot: 0, nx: 0, ny: 0 });

  /* carrega a imagem */
  useEffect(() => {
    if (!imageSrc) { imgRef.current = null; setNatural(null); return; }
    let cancelled = false;
    const img = new Image();
    if (imageSrc.startsWith('http')) img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      const nat = { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
      setNatural(nat);
      setSaveError('');
      // Capa e fundo começam SEM cortar (imagem inteira); o resto começa preenchendo o quadro.
      if (isCoverish) fitContain(); else fitCover(aspectProp, nat);
    };
    img.onerror = () => { if (cancelled) return; imgRef.current = null; setLoadError(true); setImageSrc(null); };
    img.src = imageSrc;
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => { setLoadError(false); setBgRemoved(false); setImageSrc(ev.target?.result as string); };
    reader.readAsDataURL(file);
  };

  /* proporção */
  const applyAspect = (v: number, id = '') => {
    const next = clamp(v, 0.25, 6);
    setAspect(next); setPresetId(id);
    if (kind === 'cover') { setCoverH(Math.round(REF_W / next)); setTouchedCover(true); }
    setAdj(p => ({ ...p, nx: 0, ny: 0 }));
  };
  const pickPreset = (p: typeof PRESETS[number]) => {
    const v = p.v === 'original' ? (natural ? natural.w / natural.h : aspect) : p.v;
    applyAspect(v, p.id);
    if (p.v === 'original') patch({ zoom: 1, nx: 0, ny: 0 });
  };
  const changeCoverH = (h: number) => {
    setTouchedCover(true); setCoverH(h);
    if (kind === 'cover' && h > 0) { setAspect(clamp(REF_W / h, 0.25, 6)); setPresetId(''); setAdj(p => ({ ...p, nx: 0, ny: 0 })); }
  };

  /* arrastar e zoom no quadro */
  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, nx: adj.nx, ny: adj.ny };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current; const f = frameRef.current;
    if (!d || !f) return;
    const r = f.getBoundingClientRect();
    patch({ nx: d.nx + (e.clientX - d.x) / r.width, ny: d.ny + (e.clientY - d.y) / r.height });
  };
  const onPointerUp = () => { dragRef.current = null; setDragging(false); };
  const onWheel = (e: React.WheelEvent) => setAdj(a => ({ ...a, zoom: clamp(a.zoom - e.deltaY * 0.0015, 0.2, MAX_ZOOM) }));
  const onKey = (e: React.KeyboardEvent) => {
    const s = (e.shiftKey ? 10 : 1) / 400;
    if (e.key === 'ArrowLeft') { e.preventDefault(); patch({ nx: adj.nx - s }); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); patch({ nx: adj.nx + s }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); patch({ ny: adj.ny - s }); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); patch({ ny: adj.ny + s }); }
  };

  /* remover fundo (local, por cor das bordas) */
  const handleRemoveBg = async () => {
    if (!imageSrc || removingBg) return;
    setRemovingBg(true);
    try {
      if (!bgRemoved) originalSrcRef.current = imageSrc;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(); img.src = imageSrc; });
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      const px = data.data;
      const samples: [number, number, number][] = [];
      const add = (x: number, y: number) => { const i = (y * c.width + x) * 4; samples.push([px[i], px[i + 1], px[i + 2]]); };
      for (let x = 0; x < Math.min(c.width, 20); x++) { add(x, 0); add(x, c.height - 1); }
      for (let y = 0; y < Math.min(c.height, 20); y++) { add(0, y); add(c.width - 1, y); }
      const avg = samples.reduce((a, s) => [a[0] + s[0], a[1] + s[1], a[2] + s[2]], [0, 0, 0]).map(v => v / samples.length) as [number, number, number];
      for (let i = 0; i < px.length; i += 4) {
        if (Math.hypot(px[i] - avg[0], px[i + 1] - avg[1], px[i + 2] - avg[2]) < 42) px[i + 3] = 0;
      }
      ctx.putImageData(data, 0, 0);
      setImageSrc(c.toDataURL('image/png'));
      setBgRemoved(true);
      patch({ fill: 'none' });
    } catch { setSaveError('Não foi possível remover o fundo. Tente com outra imagem.'); }
    setRemovingBg(false);
  };
  const handleRestoreBg = () => { if (originalSrcRef.current) { setImageSrc(originalSrcRef.current); setBgRemoved(false); patch({ fill: 'blur' }); } };

  /* exportar: replica exatamente a matemática do LiveCrop */
  const handleSave = () => {
    const img = imgRef.current; const canvas = canvasRef.current;
    if (!img || !canvas) return;
    setSaving(true);
    const ctx = canvas.getContext('2d');
    if (!ctx) { setSaving(false); return; }
    canvas.width = outW; canvas.height = outH;
    const supportsFilter = 'filter' in ctx;
    const f = cssFilter(adj);
    ctx.clearRect(0, 0, outW, outH);

    if (adj.fill === 'color') { ctx.fillStyle = adj.fillColor; ctx.fillRect(0, 0, outW, outH); }
    else if (adj.fill === 'blur') {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, outW, outH);
      if (supportsFilter) {
        const bs = Math.max(outW / img.width, outH / img.height) * 1.25;
        (ctx as any).filter = `blur(${Math.round(outW / 40)}px) ${f === 'none' ? '' : f}`;
        ctx.drawImage(img, (outW - img.width * bs) / 2, (outH - img.height * bs) / 2, img.width * bs, img.height * bs);
        (ctx as any).filter = 'none';
      }
    }
    const containScale = Math.min(outW / img.width, outH / img.height);
    const dW = img.width * containScale; const dH = img.height * containScale;
    ctx.save();
    ctx.translate(outW / 2 + adj.nx * outW, outH / 2 + adj.ny * outH);
    ctx.rotate((adj.rot * Math.PI) / 180);
    ctx.scale(adj.zoom * (adj.flipX ? -1 : 1), adj.zoom * (adj.flipY ? -1 : 1));
    if (supportsFilter) (ctx as any).filter = f;
    ctx.drawImage(img, -dW / 2, -dH / 2, dW, dH);
    ctx.restore();

    try {
      const png = adj.fill === 'none';
      const meta: EditorMeta = { aspect, ...(isCoverish && touchedCover ? { coverH: coverH > 0 ? coverH : 0, coverBlend: blend } : {}) };
      onSave(canvas.toDataURL(png ? 'image/png' : 'image/jpeg', outputQuality), meta);
    } catch {
      setSaveError('Não consegui processar essa imagem. Use "Trocar" e escolha o arquivo do seu aparelho.');
    }
    setSaving(false);
  };

  /* réguas (em pixels da imagem final) */
  const ticks = useMemo(() => {
    const steps = [25, 50, 100, 200, 250, 500, 1000];
    const pick = (len: number) => steps.find(s => len / s <= 9) || 1000;
    const mk = (len: number) => { const s = pick(len); const out: number[] = []; for (let v = 0; v <= len; v += s) out.push(v); return out; };
    return { x: mk(outW), y: mk(outH) };
  }, [outW, outH]);

  const tabs: { id: Tab; label: string; Icon: typeof Smartphone }[] = [
    { id: 'mockup', label: 'Mockup', Icon: Smartphone },
    { id: 'pos', label: 'Posição', Icon: Move },
    { id: 'color', label: 'Cor', Icon: Palette },
    { id: 'size', label: 'Tamanho', Icon: Maximize2 },
  ];

  const modified = adj.zoom !== 1 || adj.rot !== 0 || adj.nx !== 0 || adj.ny !== 0;
  const fillLabel = adj.fill === 'blur' ? 'Desfoque' : adj.fill === 'color' ? 'Cor' : 'Transparente';

  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex h-[100dvh] w-full max-w-[1080px] flex-col overflow-hidden border border-white/10 bg-zinc-950 shadow-2xl sm:h-[min(92dvh,800px)] sm:rounded-3xl">
        {/* topo */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/5 px-3 py-2.5 sm:px-5">
          <button onClick={close} aria-label="Fechar" className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 hover:bg-white/5 hover:text-white"><X className="h-4 w-4" /></button>
          <div className="min-w-0 text-center">
            <p className="truncate text-sm font-extrabold text-white">{title}</p>
            {imageSrc && <p className="font-mono text-[10px] text-zinc-500">{outW}×{outH}px{natural ? ` · original ${natural.w}×${natural.h}` : ''}</p>}
          </div>
          <button onClick={handleSave} disabled={!imageSrc || saving} className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#4DB5FF] px-5 text-sm font-extrabold text-zinc-950 transition active:scale-95 disabled:opacity-30">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Aplicar
          </button>
        </div>

        {!imageSrc ? (
          <label className="m-5 flex flex-1 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-white/10 bg-white/[0.02] transition hover:border-[#4DB5FF]/50">
            <Camera className="mb-3 h-10 w-10 text-zinc-600" />
            <p className="text-sm font-bold text-white">Escolher imagem</p>
            {helperText && <p className="mt-1.5 px-6 text-center text-[11px] text-zinc-500">{helperText}</p>}
            {loadError && <p className="mt-2 px-6 text-center text-[11px] text-orange-400">Não consegui abrir a imagem atual. Escolha o arquivo de novo.</p>}
            <input type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
          </label>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            {/* ───── palco ───── */}
            <div className="flex min-h-0 flex-[1.15] flex-col border-b border-white/5 lg:flex-1 lg:border-b-0 lg:border-r">
              <div ref={stageRef} className="relative min-h-0 flex-1" style={{ background: 'radial-gradient(circle at 50% 40%, #1b1b20, #0c0c0f)' }}>
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: frameW, height: frameH }}>
                  {/* réguas */}
                  {showRulers && (
                    <>
                      <div aria-hidden className="pointer-events-none absolute -top-6 left-0 right-0 h-5 text-[9px] text-zinc-500">
                        {ticks.x.map(v => <span key={v} className="absolute top-0 -translate-x-1/2 font-mono" style={{ left: `${(v / outW) * 100}%` }}>{v}<i className="mx-auto mt-px block h-1 w-px bg-zinc-600" /></span>)}
                      </div>
                      <div aria-hidden className="pointer-events-none absolute -left-8 bottom-0 top-0 w-7 text-[9px] text-zinc-500">
                        {ticks.y.map(v => <span key={v} className="absolute right-0 flex -translate-y-1/2 items-center gap-0.5 font-mono" style={{ top: `${(v / outH) * 100}%` }}>{v}<i className="block h-px w-1 bg-zinc-600" /></span>)}
                      </div>
                    </>
                  )}
                  <div
                    ref={frameRef} tabIndex={0} role="application" aria-label="Quadro de recorte. Arraste para mover, role para dar zoom, setas para ajustar."
                    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onWheel={onWheel} onKeyDown={onKey}
                    className={`relative h-full w-full touch-none select-none overflow-hidden rounded-xl ring-1 ring-white/25 outline-none focus-visible:ring-2 focus-visible:ring-[#4DB5FF] ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                  >
                    <LiveCrop src={imageSrc} aspect={aspect} adj={adj} className="h-full w-full" style={{ aspectRatio: 'auto' }} />
                    {showGrid && (
                      <div className="pointer-events-none absolute inset-0 opacity-40">
                        <div className="absolute bottom-0 left-1/3 top-0 w-px bg-white" /><div className="absolute bottom-0 left-2/3 top-0 w-px bg-white" />
                        <div className="absolute left-0 right-0 top-1/3 h-px bg-white" /><div className="absolute left-0 right-0 top-2/3 h-px bg-white" />
                      </div>
                    )}
                    <div className="pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 opacity-50"><Crosshair className="h-3 w-3 text-white" /></div>
                    <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded-md bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-[#ffffff]">{outW}×{outH}</span>
                  </div>
                </div>
              </div>

              {/* barra de ferramentas do palco */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/5 px-3 py-2">
                <div className="flex gap-1.5">
                  <button onClick={() => patch({ rot: (adj.rot - 90 + 360) % 360 })} aria-label="Girar à esquerda" className="rounded-xl bg-white/5 p-2.5 text-zinc-300 hover:bg-white/10"><RotateCcw className="h-4 w-4" /></button>
                  <button onClick={() => patch({ rot: (adj.rot + 90) % 360 })} aria-label="Girar à direita" className="rounded-xl bg-white/5 p-2.5 text-zinc-300 hover:bg-white/10"><RotateCw className="h-4 w-4" /></button>
                  <button onClick={() => patch({ flipX: !adj.flipX })} aria-pressed={adj.flipX} aria-label="Espelhar horizontal" className={`rounded-xl p-2.5 ${adj.flipX ? 'bg-[#4DB5FF] text-zinc-950' : 'bg-white/5 text-zinc-300 hover:bg-white/10'}`}><FlipHorizontal2 className="h-4 w-4" /></button>
                  <button onClick={() => patch({ flipY: !adj.flipY })} aria-pressed={adj.flipY} aria-label="Espelhar vertical" className={`rounded-xl p-2.5 ${adj.flipY ? 'bg-[#4DB5FF] text-zinc-950' : 'bg-white/5 text-zinc-300 hover:bg-white/10'}`}><FlipVertical2 className="h-4 w-4" /></button>
                  <button onClick={() => setShowGrid(v => !v)} aria-pressed={showGrid} aria-label="Grade" className={`rounded-xl p-2.5 ${showGrid ? 'bg-white/15 text-white' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}><Grid3x3 className="h-4 w-4" /></button>
                  <button onClick={() => setShowRulers(v => !v)} aria-pressed={showRulers} aria-label="Réguas" className={`rounded-xl p-2.5 ${showRulers ? 'bg-white/15 text-white' : 'bg-white/5 text-zinc-400 hover:bg-white/10'}`}><Ruler className="h-4 w-4" /></button>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <button onClick={() => fitCover(aspect, natural)} className="rounded-full bg-white/5 px-3 py-2 text-zinc-200 hover:bg-white/10">Preencher</button>
                  <button onClick={fitContain} className="rounded-full bg-[#4DB5FF]/15 px-3 py-2 text-[#7CC8FF] hover:bg-[#4DB5FF]/25">Inteira · sem cortar</button>
                  <button onClick={() => fileInputRef.current?.click()} className="rounded-full bg-white/5 p-2 text-zinc-300 hover:bg-white/10" aria-label="Trocar imagem"><ImagePlus className="h-4 w-4" /></button>
                </div>
              </div>
            </div>

            {/* ───── painel ───── */}
            <div className="flex min-h-0 flex-1 flex-col lg:w-[400px] lg:flex-none">
              <div role="tablist" className="grid shrink-0 grid-cols-4 gap-1 border-b border-white/5 p-2">
                {tabs.map(({ id, label, Icon }) => (
                  <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${tab === id ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}>
                    <Icon className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">{label}</span><span className="sm:hidden">{label}</span>
                  </button>
                ))}
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
                {/* MOCKUP */}
                {tab === 'mockup' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-400">Como vai ficar no perfil</p>
                      <button
                        onPointerDown={() => setBefore(true)} onPointerUp={() => setBefore(false)} onPointerLeave={() => setBefore(false)} onPointerCancel={() => setBefore(false)}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-bold ${before ? 'border-transparent bg-white text-zinc-900' : 'border-white/10 bg-white/5 text-zinc-300'}`}
                      >
                        <Eye className="h-3.5 w-3.5" /> {before ? 'Antes' : 'Segure p/ ver o antes'}
                      </button>
                    </div>
                    <ProfileMockup kind={kind} ctx={mockup} src={imageSrc} aspect={aspect} adj={adj} coverH={coverH} blend={blend} before={before} />
                    {isCoverish && (
                      <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                        <p className="text-xs font-bold text-white">Divisão entre capa e fundo</p>
                        <Num label="Altura da capa" value={coverH || Math.round(REF_W / (kind === 'cover' ? aspect : 3))} min={100} max={900} step={1} unit="px"
                          onChange={changeCoverH}
                          hint="Escolha onde a capa termina. A imagem inteira continua visível: o que sobra é preenchido, nada é cortado." />
                        <Num label="Mistura com o fundo" value={blend} min={0} max={100} unit="%" onChange={n => { setBlend(n); setTouchedCover(true); }}
                          hint="0% = borda reta. Quanto maior, mais a capa se dissolve no fundo, sem linha de corte." />
                      </div>
                    )}
                    {kind === 'avatar' && <p className="text-[11px] leading-snug text-zinc-500">O formato (redondo, arredondado, retrato) segue o que você escolheu em “Layout do topo”.</p>}
                  </div>
                )}

                {/* POSIÇÃO */}
                {tab === 'pos' && (
                  <div className="space-y-4">
                    <Num label="Zoom" value={Math.round(adj.zoom * 100)} min={20} max={MAX_ZOOM * 100} unit="%" onChange={n => patch({ zoom: n / 100 })} />
                    <div className="grid grid-cols-2 gap-3">
                      <Num label="Posição X" value={Math.round(adj.nx * outW)} min={-outW} max={outW} unit="px" onChange={n => patch({ nx: n / outW })} />
                      <Num label="Posição Y" value={Math.round(adj.ny * outH)} min={-outH} max={outH} unit="px" onChange={n => patch({ ny: n / outH })} />
                    </div>
                    <Num label="Rotação" value={adj.rot > 180 ? adj.rot - 360 : adj.rot} min={-180} max={180} unit="°" onChange={n => patch({ rot: (n + 360) % 360 })} />
                    <div className="flex flex-wrap gap-1.5">
                      <button className={chip(false)} onClick={() => patch({ nx: 0 })}>Centralizar X</button>
                      <button className={chip(false)} onClick={() => patch({ ny: 0 })}>Centralizar Y</button>
                      <button className={chip(false)} onClick={() => patch({ nx: 0, ny: 0, rot: 0 })}>Zerar posição</button>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 font-mono text-[11px] leading-relaxed text-zinc-400">
                      <p>Saída <b className="text-white">{outW}×{outH}px</b> · proporção {aspect.toFixed(2)}:1</p>
                      {natural && <p>Original {natural.w}×{natural.h}px · exibida {Math.round(natural.w * Math.min(outW / natural.w, outH / natural.h) * adj.zoom)}×{Math.round(natural.h * Math.min(outW / natural.w, outH / natural.h) * adj.zoom)}px</p>}
                      {natural && Math.min(natural.w, natural.h) < Math.min(outW, outH) * 0.6 && <p className="text-amber-400">A imagem é pequena para esse tamanho: pode ficar borrada.</p>}
                    </div>
                    <p className="text-[11px] text-zinc-500">Dica: clique no quadro e use as setas para ajustar de 1 em 1 (Shift = 10).</p>
                  </div>
                )}

                {/* COR */}
                {tab === 'color' && (
                  <div className="space-y-4">
                    <Num label="Brilho" value={adj.bri} min={40} max={180} unit="%" onChange={n => patch({ bri: n })} />
                    <Num label="Contraste" value={adj.con} min={40} max={180} unit="%" onChange={n => patch({ con: n })} />
                    <Num label="Saturação" value={adj.sat} min={0} max={200} unit="%" onChange={n => patch({ sat: n })} />
                    <div>
                      <p className="mb-2 text-xs font-semibold text-zinc-300">Preenchimento das sobras · <span className="text-zinc-500">{fillLabel}</span></p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button className={chip(adj.fill === 'blur')} onClick={() => patch({ fill: 'blur' })}>Desfoque</button>
                        <button className={chip(adj.fill === 'color')} onClick={() => patch({ fill: 'color' })}>Cor sólida</button>
                        <button className={chip(adj.fill === 'none')} onClick={() => patch({ fill: 'none' })}>Transparente</button>
                        {adj.fill === 'color' && <input type="color" value={adj.fillColor} onChange={e => patch({ fillColor: e.target.value })} aria-label="Cor do preenchimento" className="h-9 w-12 cursor-pointer rounded-lg border border-white/10 bg-transparent" />}
                      </div>
                      {adj.fill === 'none' && <p className="mt-1.5 text-[11px] text-zinc-500">Salva em PNG com transparência (ideal para logo).</p>}
                    </div>
                    <div className="border-t border-white/5 pt-3">
                      {bgRemoved ? (
                        <button onClick={handleRestoreBg} className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-bold text-zinc-300 hover:bg-white/10">↩ Restaurar fundo original</button>
                      ) : (
                        <button onClick={handleRemoveBg} disabled={removingBg} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#4DB5FF]/30 bg-[#4DB5FF]/10 py-2.5 text-xs font-bold text-[#7CC8FF] hover:bg-[#4DB5FF]/20 disabled:opacity-50">
                          {removingBg ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} {removingBg ? 'Removendo fundo…' : 'Remover fundo automático'}
                        </button>
                      )}
                    </div>
                    <button className={chip(false)} onClick={() => patch({ bri: 100, con: 100, sat: 100 })}>Zerar cores</button>
                  </div>
                )}

                {/* TAMANHO */}
                {tab === 'size' && (
                  <div className="space-y-4">
                    <div>
                      <p className="mb-2 text-xs font-semibold text-zinc-300">Proporção do recorte</p>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESETS.map(p => <button key={p.id} className={chip(presetId === p.id)} onClick={() => pickPreset(p)}>{p.label}</button>)}
                      </div>
                      <div className="mt-3">
                        <Num label="Proporção personalizada (largura ÷ altura)" value={Math.round(aspect * 100) / 100} min={0.25} max={6} step={0.05} onChange={n => applyAspect(n)} />
                      </div>
                      <button className={`${chip(false)} mt-2`} onClick={() => applyAspect(aspectProp)}>Voltar ao recomendado ({aspectProp.toFixed(2)})</button>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-semibold text-zinc-300">Resolução do arquivo (lado maior)</p>
                      <div className="flex flex-wrap gap-1.5">
                        {SIZES.map(s => <button key={s} className={chip(longEdge === s)} onClick={() => setLongEdge(s)}>{s}px</button>)}
                      </div>
                      <p className="mt-2 font-mono text-[11px] text-zinc-400">Resultado: {outW}×{outH}px</p>
                    </div>
                    {helperText && <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-[11px] text-zinc-400">{helperText}</p>}
                  </div>
                )}
                {saveError && <p className="mt-3 text-center text-[11px] text-orange-400">{saveError}</p>}
              </div>
              {modified && <div className="sr-only" aria-live="polite">Imagem ajustada</div>}
            </div>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
      </div>
    </div>
  );
}
