import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Eye, X } from 'lucide-react';
import type { FrameGroup, FrameSection } from './EditorFrame';

/**
 * Editor de celular no estilo Linktree:
 *  1. A prévia (mockup do celular) fica SEMPRE visível no topo — nunca some atrás de uma aba.
 *  2. Embaixo, uma barra de abas (Tema, Cabeçalho, Fundo, Texto, Botões…) com miniaturas.
 *  3. Tocar numa aba abre uma folha por baixo (meia altura); arrastar/tocar na alça expande ou fecha.
 *  4. Com a folha aberta o mockup encolhe um pouco e continua à vista, atualizando ao vivo.
 *
 * Só monta abaixo de 1024 px. De 1024 px para cima o EditorFrame mantém o layout de computador.
 */

export interface MobileStudioProps {
  title: string;
  groups: FrameGroup[];
  activeGroup?: FrameGroup;
  cur?: FrameSection;
  /** Troca a seção atual. */
  onSection: (id: string) => void;
  /** Id da seção a abrir ao tocar numa aba (lembra a última usada nela). */
  groupTarget: (g: FrameGroup) => string;
  actions: ReactNode;
  onViewPage?: () => void;
  renderPreview: () => ReactNode;
  previewKind: 'shell' | 'live';
  previewZoom?: number;
  children: ReactNode;
}

const PHONE_MAX_W = 440;
const OPEN_SCALE = 0.8;

function tabTile(s: FrameSection, on: boolean) {
  const Icon = s.icon;
  return (
    <span
      aria-hidden="true"
      className="relative flex h-[52px] w-[52px] items-center justify-center rounded-2xl transition-transform duration-200 group-active:scale-90"
      style={{
        background: on ? s.tint : `color-mix(in srgb, ${s.tint} 16%, transparent)`,
        color: on ? '#0b0b0f' : s.tint,
        boxShadow: on ? `0 8px 20px -8px ${s.tint}` : `inset 0 0 0 1px color-mix(in srgb, ${s.tint} 30%, transparent)`,
      }}
    >
      <Icon className="h-6 w-6" strokeWidth={2.1} />
    </span>
  );
}

export default function MobileStudio({
  title, groups, activeGroup, cur, onSection, groupTarget, actions, onViewPage, renderPreview, previewKind, previewZoom, children,
}: MobileStudioProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [dy, setDy] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState({ w: 360, h: 560 });
  const stageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; moved: boolean } | null>(null);

  // Tela cheia: trava a rolagem da página de trás e avisa os painéis internos (VisualStudio) para não escurecerem a prévia.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.dataset.studio = '1';
    return () => { document.body.style.overflow = prev; delete document.body.dataset.studio; };
  }, []);

  // O palco (área da prévia) não muda de tamanho quando a folha abre: ela flutua por cima.
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width > 0 && height > 0) setStage({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  // Ao trocar de aba/seção, o conteúdo volta ao topo.
  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }); }, [cur?.id]);

  const close = () => { setOpen(false); setFull(false); setDy(0); };
  const openGroup = (g: FrameGroup) => { onSection(groupTarget(g)); setOpen(true); };

  const back = () => {
    const idx = (window.history.state && typeof window.history.state.idx === 'number') ? window.history.state.idx : 0;
    if (idx > 0) navigate(-1); else navigate('/dashboard');
  };

  /* Alça: arrastar para baixo fecha/recolhe, para cima expande, toque alterna. */
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    drag.current = { y: e.clientY, moved: false };
    setDragging(true);
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ok */ }
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d0 = drag.current; if (!d0) return;
    const d = e.clientY - d0.y;
    if (Math.abs(d) > 6) d0.moved = true;
    setDy(d);
  };
  const onUp = () => {
    const d0 = drag.current; drag.current = null; setDragging(false);
    const d = dy; setDy(0);
    if (!d0) return;
    if (!d0.moved) { setFull(f => !f); return; }
    if (d > 90) { if (full) setFull(false); else close(); }
    else if (d < -40) setFull(true);
  };

  // Mockup: grande com a folha fechada; um pouco menor, alinhado ao topo, com ela aberta.
  const phoneW = Math.max(220, Math.min(stage.w - 24, PHONE_MAX_W));
  const phoneH = Math.max(320, stage.h - 8);
  const sheetH = full ? 'calc(100dvh - 4.25rem - env(safe-area-inset-top, 0px))' : 'min(54dvh, 520px)';
  const lift = dragging && dy > 0 ? dy : 0;

  const preview = previewKind === 'live'
    ? renderPreview()
    : (
      <div className="dash-keep h-full w-full overflow-hidden rounded-[34px] border-[6px] border-zinc-800 shadow-2xl">
        <div className="h-full overflow-y-auto overscroll-contain">
          <div className="min-h-full" style={previewZoom ? { zoom: previewZoom } : undefined}>{renderPreview()}</div>
        </div>
      </div>
    );

  return (
    <div className="fixed inset-0 z-[200] flex flex-col overflow-hidden bg-surface" role="region" aria-label={`Editor: ${title}`}>
      {/* Topo: voltar, título, salvar, ver página */}
      <header data-editor-bar className="flex shrink-0 items-center gap-2 border-b border-white/5 bg-surface px-3 pb-2 pt-[calc(env(safe-area-inset-top,0px)+0.5rem)]">
        <button type="button" onClick={back} aria-label="Voltar" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/10 active:scale-90">
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-lg font-extrabold tracking-tight text-white">{title}</h1>
        <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
        {onViewPage && (
          <button type="button" onClick={onViewPage} aria-label="Ver a página publicada" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/15 active:scale-90">
            <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        )}
      </header>

      {/* Palco: o mockup fica aqui o tempo todo */}
      <div ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
        <div
          className="mx-auto pt-2 motion-reduce:transition-none"
          style={{
            width: phoneW, height: phoneH,
            transform: open ? `scale(${OPEN_SCALE})` : 'scale(1)',
            transformOrigin: 'top center',
            transition: 'transform 320ms cubic-bezier(.2,.8,.2,1)',
          }}
        >
          <div className="h-full w-full drop-shadow-[0_18px_30px_rgba(0,0,0,0.28)]">{preview}</div>
        </div>
      </div>

      {/* Barra de abas (fica sob a folha quando ela abre) */}
      <nav aria-label="Abas do editor" className="shrink-0 border-t border-white/5 bg-surface pb-[env(safe-area-inset-bottom,0px)]">
        <div className="flex gap-1 overflow-x-auto px-2 pb-2 pt-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {groups.map(g => {
            const lead = g.items[0];
            const on = open && g.id === activeGroup?.id;
            const missing = g.items.some(i => i.done === false);
            return (
              <button
                key={g.id} type="button" onClick={() => openGroup(g)} aria-expanded={on} aria-label={g.label}
                className="group relative flex w-[78px] shrink-0 flex-col items-center gap-1.5 rounded-2xl px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CC8FF]"
              >
                <span className="relative">
                  {tabTile(lead, on)}
                  {missing && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-amber-400" aria-label="falta preencher" />}
                </span>
                <span className={`line-clamp-2 text-center text-[12px] font-semibold leading-tight ${on ? 'text-white' : 'text-zinc-400'}`}>{g.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Folha inferior */}
      <section
        role="dialog" aria-modal="false" aria-label={activeGroup?.label || title} aria-hidden={!open}
        className="absolute inset-x-0 bottom-0 z-20 mx-auto flex w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-white/10 bg-surface-900 shadow-[0_-14px_40px_-14px_rgba(0,0,0,0.4)] motion-reduce:transition-none"
        style={{
          height: sheetH,
          transform: open ? `translateY(${lift}px)` : 'translateY(104%)',
          visibility: open ? 'visible' : 'hidden',
          transition: dragging
            ? 'none'
            : `transform 320ms cubic-bezier(.2,.8,.2,1), height 280ms cubic-bezier(.2,.8,.2,1), visibility 0s linear ${open ? '0s' : '320ms'}`,
        }}
      >
        <div
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          className="shrink-0 cursor-grab touch-none select-none active:cursor-grabbing"
        >
          <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-white/20" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-3">
            <h2 className="min-w-0 truncate text-[22px] font-extrabold tracking-tight text-white">{activeGroup?.label || cur?.label}</h2>
            <button
              type="button" onClick={close} onPointerDown={e => e.stopPropagation()} aria-label="Fechar"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/15 active:scale-90"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {activeGroup && activeGroup.items.length > 1 && (
          <div role="tablist" aria-label={`Seções de ${activeGroup.label}`} className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {activeGroup.items.map(it => {
              const on = it.id === cur?.id;
              return (
                <button
                  key={it.id} type="button" role="tab" aria-selected={on} onClick={() => onSection(it.id)}
                  className={`inline-flex min-h-[40px] shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition active:scale-[0.97] ${on ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-300 hover:bg-white/10'}`}
                >
                  {it.label}
                  {it.done === false && <span className="ml-2 h-1.5 w-1.5 rounded-full bg-amber-400" aria-label="falta preencher" />}
                </button>
              );
            })}
          </div>
        )}

        <div
          ref={bodyRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-white/5 px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] pt-4"
        >
          <div key={cur?.id}>{children}</div>
        </div>
      </section>
    </div>
  );
}
