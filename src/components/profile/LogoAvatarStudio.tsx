import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Eraser, ImagePlus, Loader2, Move, RotateCcw, Trash2, Undo2, Check, X, Sparkles } from 'lucide-react';

import { Block, Slider, Toggle } from '../freebio/editor/ui';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../Toast';
import { uploadProfileImage } from '../../lib/storage';
import {
  LOGO_OFFSET_MAX, LOGO_SCALE_MAX, LOGO_SCALE_MIN,
  fileToDataUrl, frameless, framed, normalizeLogo, readLogoConfig, removeBackground,
  type LogoAvatar,
} from '../../lib/logoAvatar';
import { avatarRadius, type AvatarShape } from '../../lib/avatarStyle';

/**
 * "Logo no lugar da foto" do Perfil completo: enviar o logo, tirar o fundo, ajustar tamanho e posição.
 * Segue o mesmo princípio do link na bio (logo no lugar da imagem), mas com mais controle.
 * Os campos ficam em `form` (`__logoUrl`, `__logoUse`, `__logoScale`, `__logoX`, `__logoY`, `__logoFrame`)
 * e são gravados junto com o perfil pelo "Salvar" de sempre.
 */

const CHECKER: CSSProperties = { background: 'repeating-conic-gradient(#27272a 0% 25%, #3f3f46 0% 50%) 50% / 14px 14px' };
const MAX_FILE_MB = 8;

interface Draft {
  /** Imagem de partida (arquivo escolhido ou logo já salvo). */
  original: string;
  /** O que está sendo mostrado agora (original ou com fundo removido). */
  current: string;
  removed: boolean;
  tolerance: number;
  note: string;
  noteTone: 'info' | 'warn';
}

interface Props {
  form: Record<string, any>;
  patch: (p: Record<string, any>) => void;
  shape: AvatarShape;
  headerStyle: string;
  primary: string;
  secondary: string;
}

const btn = 'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[13px] font-bold transition active:scale-95 disabled:opacity-50';
const btnGhost = `${btn} border-white/10 text-zinc-200 hover:bg-white/5`;
const btnPrimary = `${btn} border-transparent bg-white text-zinc-900 hover:bg-zinc-200`;

export default function LogoAvatarStudio({ form, patch, shape, headerStyle, primary, secondary }: Props) {
  const { user } = useAuth();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const cfg = readLogoConfig(form);
  const on = form.__logoUse !== false;

  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState<'' | 'bg' | 'save'>('');
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const reqId = useRef(0);

  /* ───────── escolher arquivo ───────── */
  const pickFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.show('Escolha um arquivo de imagem.', 'error'); return; }
    if (file.size > MAX_FILE_MB * 1024 * 1024) { toast.show(`A imagem deve ter até ${MAX_FILE_MB} MB.`, 'error'); return; }
    try {
      const url = await fileToDataUrl(file);
      setDraft({ original: url, current: url, removed: false, tolerance: 40, note: '', noteTone: 'info' });
    } catch (e: any) {
      toast.show(e?.message || 'Não consegui abrir o arquivo.', 'error');
    }
  };

  /* ───────── remover fundo (sempre a partir do original, para a sensibilidade poder subir e descer) ───────── */
  const runRemove = async (src: string, tolerance: number) => {
    const id = ++reqId.current;
    setBusy('bg');
    try {
      const r = await removeBackground(src, tolerance);
      if (id !== reqId.current) return; // chegou uma execução mais nova
      let note = r.alreadyTransparent
        ? 'Essa imagem já tem fundo transparente. Só recortei as margens vazias.'
        : `Fundo removido (${r.removedPct}% da imagem).`;
      let noteTone: 'info' | 'warn' = 'info';
      if (!r.alreadyTransparent && r.removedPct < 3) { note = 'Quase nada foi removido. Funciona melhor com fundo liso; aumente a sensibilidade.'; noteTone = 'warn'; }
      if (r.removedPct > 88) { note = 'Removeu demais, parte do logo pode ter sumido. Diminua a sensibilidade.'; noteTone = 'warn'; }
      setDraft(d => (d ? { ...d, current: r.dataUrl, removed: true, tolerance, note, noteTone } : d));
    } catch (e: any) {
      if (id !== reqId.current) return;
      setDraft(d => (d ? { ...d, note: e?.message || 'Não foi possível remover o fundo desta imagem.', noteTone: 'warn' } : d));
    } finally {
      if (id === reqId.current) setBusy('');
    }
  };

  // Mexeu na sensibilidade com o fundo já removido: refaz depois de um instante.
  useEffect(() => {
    if (!draft?.removed) return;
    const t = window.setTimeout(() => { void runRemove(draft.original, draft.tolerance); }, 220);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.tolerance]);

  const undoRemove = () => {
    reqId.current++;
    setBusy('');
    setDraft(d => (d ? { ...d, current: d.original, removed: false, note: '', noteTone: 'info' } : d));
  };

  /* ───────── aplicar (envia 1 vez) ───────── */
  const applyDraft = async () => {
    if (!draft || !user) return;
    setBusy('save');
    try {
      const png = await normalizeLogo(draft.current);
      const r = await uploadProfileImage(png, user.id, 'logo');
      if (!r.url) { toast.show(r.error || 'Falha ao enviar o logo.', 'error'); return; }
      patch({ __logoUrl: r.url, __logoUse: true, __logoScale: 100, __logoX: 0, __logoY: 0 });
      setDraft(null);
      toast.show('Logo adicionado! Lembre de salvar.', 'success');
    } catch (e: any) {
      toast.show(e?.message || 'Não consegui processar esse logo.', 'error');
    } finally {
      setBusy('');
    }
  };

  const cancelDraft = () => { reqId.current++; setBusy(''); setDraft(null); };

  const removeLogo = () => {
    patch({ __logoUrl: '', __logoUse: undefined, __logoScale: undefined, __logoX: undefined, __logoY: undefined, __logoFrame: undefined });
  };

  const centralize = () => patch({ __logoScale: 100, __logoX: 0, __logoY: 0 });

  /* ───────── arrastar o logo na prévia ───────── */
  const drawn: LogoAvatar | null = cfg ? { ...cfg, ...(drag || {}) } : null;
  const dragRef = useRef<{ px: number; py: number; x: number; y: number; w: number; h: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent<HTMLImageElement>) => {
    if (!cfg) return;
    const r = e.currentTarget.getBoundingClientRect();
    const k = cfg.frame ? cfg.scale / 100 : 1; // com moldura o zoom está no transform
    dragRef.current = { px: e.clientX, py: e.clientY, x: cfg.x, y: cfg.y, w: r.width / k, h: r.height / k };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLImageElement>) => {
    const s = dragRef.current;
    if (!s) return;
    const nx = s.x + ((e.clientX - s.px) / s.w) * 100;
    const ny = s.y + ((e.clientY - s.py) / s.h) * 100;
    const c = (v: number) => Math.max(-LOGO_OFFSET_MAX, Math.min(LOGO_OFFSET_MAX, Math.round(v)));
    setDrag({ x: c(nx), y: c(ny) });
  };
  const endDrag = () => {
    if (dragRef.current && drag) patch({ __logoX: drag.x, __logoY: drag.y });
    dragRef.current = null;
    setDrag(null);
  };

  /* ───────── visual ───────── */
  const frameBox = shape === 'portrait' ? 'h-36 w-28' : 'h-28 w-28';
  const radius = avatarRadius(shape, '22px');

  const preview = drawn && (
    <div className="relative mx-auto flex h-56 w-full max-w-sm items-center justify-center overflow-hidden rounded-2xl border border-white/10" style={CHECKER}>
      <div className="relative flex items-center justify-center" style={{ ['--aw' as any]: '7rem' } as CSSProperties}>
        {drawn.frame ? (
          <div
            className={`${frameBox} p-[3px] shadow-xl`}
            style={{ borderRadius: radius, background: `linear-gradient(135deg, ${primary}, ${secondary})` }}
          >
            <div className="h-full w-full overflow-hidden" style={{ borderRadius: `calc(${radius} - 3px)`, background: '#0a0a0c' }}>
              <img
                src={drawn.url} alt="Logo" draggable={false}
                onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}
                className="cursor-grab touch-none select-none active:cursor-grabbing"
                style={framed(drawn)}
              />
            </div>
          </div>
        ) : (
          <img
            src={drawn.url} alt="Logo" draggable={false}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}
            className="cursor-grab touch-none select-none drop-shadow-lg active:cursor-grabbing"
            style={frameless(drawn)}
          />
        )}
      </div>
      <span className="pointer-events-none absolute bottom-2 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-[#e4e4e7] backdrop-blur">
        <Move className="h-3 w-3" aria-hidden="true" /> Arraste para posicionar
      </span>
    </div>
  );

  return (
    <Block
      title="Logo no lugar da foto"
      hint="Use o seu logo em vez da foto de perfil. Dá para tirar o fundo, mudar o tamanho e a posição."
    >
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { void pickFile(e.target.files?.[0]); e.target.value = ''; }} />

      {/* ── editando um logo novo (ou refazendo o fundo do atual) ── */}
      {draft && (
        <div className="space-y-4">
          <div className="relative flex h-52 w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10" style={CHECKER}>
            <img src={draft.current} alt="Logo em edição" className="max-h-full max-w-full object-contain p-3" draggable={false} />
            {busy === 'bg' && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-[2px]" role="status">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-white"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Removendo fundo…</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {draft.removed ? (
              <button type="button" onClick={undoRemove} disabled={busy === 'save'} className={btnGhost}><Undo2 className="h-4 w-4" aria-hidden="true" /> Voltar ao original</button>
            ) : (
              <button type="button" onClick={() => void runRemove(draft.original, draft.tolerance)} disabled={busy !== ''} className={`${btn} border-neon-500/30 bg-neon-500/10 text-neon-300 hover:bg-neon-500/20`}>
                {busy === 'bg' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Eraser className="h-4 w-4" aria-hidden="true" />} Remover fundo
              </button>
            )}
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy === 'save'} className={btnGhost}><ImagePlus className="h-4 w-4" aria-hidden="true" /> Outra imagem</button>
          </div>

          {draft.removed && (
            <Slider label="Sensibilidade do fundo" value={draft.tolerance} min={8} max={110} onChange={v => setDraft(d => (d ? { ...d, tolerance: v } : d))} />
          )}
          {draft.note && (
            <p className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${draft.noteTone === 'warn' ? 'border-rose-500/25 bg-rose-500/10 text-rose-200' : 'border-white/10 bg-white/[0.03] text-zinc-400'}`} role="status">{draft.note}</p>
          )}
          {!draft.removed && (
            <p className="text-xs text-zinc-500">Dica: o fundo sai melhor quando é de uma cor só (branco, preto…). Se o seu logo já é PNG transparente, não precisa remover.</p>
          )}

          <div className="flex gap-2 border-t border-white/5 pt-4">
            <button type="button" onClick={cancelDraft} disabled={busy === 'save'} className={`${btnGhost} flex-1`}><X className="h-4 w-4" aria-hidden="true" /> Cancelar</button>
            <button type="button" onClick={() => void applyDraft()} disabled={busy !== ''} className={`${btnPrimary} flex-1`}>
              {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />} Usar este logo
            </button>
          </div>
        </div>
      )}

      {/* ── sem logo ── */}
      {!draft && !cfg && (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex min-h-[132px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-white/15 bg-white/[0.03] px-4 text-center transition hover:border-neon-500/50"
        >
          <Sparkles className="h-6 w-6 text-zinc-500" aria-hidden="true" />
          <span className="text-sm font-bold text-white">Enviar logo</span>
          <span className="text-[11px] text-zinc-500">PNG com fundo transparente é o ideal. Fundo liso a gente tira para você.</span>
        </button>
      )}

      {/* ── com logo: ajustes ── */}
      {!draft && cfg && drawn && (
        <div className="space-y-4">
          <Toggle
            label="Usar o logo no lugar da foto"
            hint={on ? 'O logo aparece no topo do perfil.' : 'Desligado: a foto volta a aparecer. O logo fica guardado.'}
            checked={on}
            onChange={v => patch({ __logoUse: v ? undefined : false })}
          />

          {on && (
            <>
              {preview}

              <div className="grid gap-4 min-[480px]:grid-cols-2">
                <div className="min-[480px]:col-span-2">
                  <Slider label="Tamanho" value={cfg.scale} min={LOGO_SCALE_MIN} max={LOGO_SCALE_MAX} unit="%" onChange={v => patch({ __logoScale: v })} />
                </div>
                <Slider label="Posição horizontal" value={cfg.x} min={-LOGO_OFFSET_MAX} max={LOGO_OFFSET_MAX} unit="%" onChange={v => patch({ __logoX: v })} />
                <Slider label="Posição vertical" value={cfg.y} min={-LOGO_OFFSET_MAX} max={LOGO_OFFSET_MAX} unit="%" onChange={v => patch({ __logoY: v })} />
              </div>

              <Toggle
                label="Manter a moldura da foto"
                hint="Liga a borda colorida e o formato escolhido abaixo (círculo, retrato…). Desligado, o logo fica solto, sem moldura."
                checked={cfg.frame}
                onChange={v => patch({ __logoFrame: v ? true : undefined })}
              />

              {headerStyle === 'hero' && (
                <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs leading-relaxed text-rose-200">
                  O layout “Capa” ocupa o topo com uma imagem grande. Com o logo ligado, o perfil usa o layout “Banner” para mostrar o logo.
                </p>
              )}
            </>
          )}

          <div className="flex flex-wrap gap-2 border-t border-white/5 pt-4">
            {on && <button type="button" onClick={centralize} className={btnGhost}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Centralizar</button>}
            <button
              type="button"
              onClick={() => setDraft({ original: cfg.url, current: cfg.url, removed: false, tolerance: 40, note: '', noteTone: 'info' })}
              className={btnGhost}
            >
              <Eraser className="h-4 w-4" aria-hidden="true" /> Remover fundo
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className={btnGhost}><ImagePlus className="h-4 w-4" aria-hidden="true" /> Trocar logo</button>
            <button type="button" onClick={removeLogo} className={`${btn} border-red-500/25 text-red-300 hover:bg-red-500/10`}><Trash2 className="h-4 w-4" aria-hidden="true" /> Remover</button>
          </div>
        </div>
      )}
    </Block>
  );
}
