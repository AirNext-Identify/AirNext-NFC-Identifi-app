import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import MobileStudio from './MobileStudio';
import { Check, ChevronDown, ExternalLink, Eye, Loader2, Menu, Minus, Monitor, Pencil, Plus, RefreshCw, Save, Smartphone, X } from 'lucide-react';

/**
 * Quadro ÚNICO dos editores de perfil (link na bio, pessoal, business, pet, kids, senior, TEA).
 * Barra do topo com salvar, navegação por grupos (chips no celular, menu lateral no computador),
 * seção ativa, prévia ao vivo fixa (telas largas) ou sob demanda (celular/tablet).
 * Cada editor só informa SUAS seções e o conteúdo de cada uma; o resto é igual para todos.
 */

export interface FrameSection {
  id: string;
  label: string;
  hint?: string;
  icon: ElementType;
  /** Cor do ícone no menu. */
  tint: string;
  /** true = preenchida, false = falta preencher, undefined = sem critério. */
  done?: boolean;
}
export interface FrameGroup { id: string; label: string; items: FrameSection[] }
export type SaveStatus = 'saved' | 'dirty' | 'saving' | 'error';

/* ───────── Salvar (um só botão, sempre visível) ───────── */

export function SaveControl({ status, lastSavedAt, onSave }: { status: SaveStatus; lastSavedAt?: Date | null; onSave: () => void }) {
  const time = lastSavedAt ? lastSavedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  const msg = status === 'saved' ? (time ? `Salvo às ${time}` : 'Tudo salvo') : status === 'dirty' ? 'Alterações não salvas' : status === 'error' ? 'Não foi possível salvar' : 'Salvando';
  return (
    <div role="status" aria-live="polite" className="flex items-center">
      <span className="sr-only">{msg}</span>
      <button
        type="button"
        onClick={onSave}
        disabled={status === 'saving'}
        aria-label={status === 'error' ? 'Tentar salvar de novo' : 'Salvar alterações'}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-sm font-bold transition active:scale-95 disabled:opacity-60 ${
          status === 'saved' ? 'border border-white/15 text-zinc-300 hover:bg-white/10' : status === 'error' ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-white text-zinc-900 shadow-lg shadow-white/10 hover:bg-zinc-200'
        }`}
      >
        {status === 'saving' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : status === 'saved' ? <Check className="h-4 w-4" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
        {status === 'error' ? 'Tentar de novo' : status === 'saving' ? 'Salvando' : status === 'saved' ? 'Salvo' : 'Salvar'}
      </button>
    </div>
  );
}

/* ───────── Peças visuais ───────── */

function SectionIcon({ s, on, size = 36 }: { s: FrameSection; on: boolean; size?: number }) {
  const Icon = s.icon;
  return (
    <span
      aria-hidden="true"
      className="relative flex shrink-0 items-center justify-center rounded-xl transition"
      style={{
        width: size, height: size,
        background: on ? s.tint : `color-mix(in srgb, ${s.tint} 16%, transparent)`,
        color: on ? '#0b0b0f' : s.tint,
        boxShadow: on ? `0 6px 18px -6px ${s.tint}` : `inset 0 0 0 1px color-mix(in srgb, ${s.tint} 28%, transparent)`,
      }}
    >
      <Icon style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={2.2} />
    </span>
  );
}

/** Moldura de celular para a prévia. `zoom` amplia miniaturas desenhadas para telas menores. */
export function PhoneShell({ children, maxH, zoom }: { children: ReactNode; maxH: string; zoom?: number }) {
  const inner: CSSProperties | undefined = zoom ? { zoom } : undefined;
  return (
    <div className="dash-keep mx-auto w-full max-w-[340px] overflow-hidden rounded-[34px] border-[6px] border-zinc-800 shadow-2xl">
      <div className="overflow-y-auto overscroll-contain" style={{ maxHeight: maxH }}>
        <div className="min-h-full" style={inner}>{children}</div>
      </div>
    </div>
  );
}

/* ───────── Quadro ───────── */

export interface EditorFrameProps {
  title: string;
  /** Linha pequena sob o título (ex.: categoria · % preenchido). */
  subtitle?: string;
  /** Rota pública do perfil (botão "Abrir"). */
  openHref?: string;
  groups: FrameGroup[];
  active: string;
  onSelect: (id: string) => void;
  /** Botões da barra do topo (salvar, redefinir…). */
  actions: ReactNode;
  /** Conteúdo da prévia dentro da moldura do celular. */
  /** `device` só muda na prévia ao vivo ('live'): celular (padrão) ou computador. */
  renderPreview: (ctx: { device: 'mobile' | 'desktop' }) => ReactNode;
  previewZoom?: number;
  /** 'live' = `renderPreview` devolve a prévia ao vivo (<LivePreview/>), que ocupa a área toda; 'shell' = miniatura dentro da moldura. */
  previewKind?: 'shell' | 'live';
  /** Seção ativa: título e descrição. */
  children: ReactNode;
}

/** true quando a tela tem ao menos `px` de largura (acompanha redimensionar/girar). */
function useMinWidth(px: number) {
  const q = `(min-width: ${px}px)`;
  const [ok, setOk] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setOk(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [q]);
  return ok;
}


/** "Ver a página": abre o perfil publicado dentro do editor, navegável (links, abas, rolagem), em celular ou computador. */
function PageViewer({ href, onClose }: { href: string; onClose: () => void }) {
  const [dev, setDev] = useState<'mobile' | 'desktop'>('mobile');
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [onClose]);
  const src = `${href}${href.includes('?') ? '&' : '?'}preview=${nonce}`;
  return (
    <div className="fixed inset-0 z-[320] flex flex-col bg-zinc-950/95 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Ver a página">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
        <button type="button" onClick={onClose} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-bold text-white hover:bg-white/15"><X className="h-4 w-4" /> Fechar</button>
        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
          {([['mobile', 'Celular', Smartphone], ['desktop', 'Computador', Monitor]] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" onClick={() => setDev(id)} aria-pressed={dev === id} aria-label={label}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold ${dev === id ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-white'}`}>
              <Icon className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setNonce(n => n + 1)} aria-label="Recarregar" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"><RefreshCw className="h-4 w-4" /></button>
          <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#4DB5FF] px-3.5 text-sm font-bold text-zinc-950"><ExternalLink className="h-4 w-4" /> <span className="hidden sm:inline">Nova aba</span></a>
        </div>
      </div>
      <p className="shrink-0 px-3 py-1.5 text-center text-[11px] text-zinc-500">Mostra a versão salva. Salve antes para ver as últimas alterações.</p>
      <div className="flex min-h-0 flex-1 items-stretch justify-center overflow-auto p-3 pt-0">
        <iframe
          key={`${dev}-${nonce}`} src={src} title="Meu perfil publicado"
          className={`h-full rounded-[1.75rem] border border-white/15 bg-white shadow-2xl ${dev === 'mobile' ? 'w-full max-w-[420px]' : 'w-full max-w-[1280px]'}`}
        />
      </div>
    </div>
  );
}

const PREVIEW_SIZES = [280, 340, 420] as const;
const PREVIEW_SIZE_KEY = 'airnext:editor-preview-size';

export default function EditorFrame({ title, subtitle, openHref, groups, active, onSelect, actions, renderPreview, previewZoom, previewKind = 'shell', children }: EditorFrameProps) {
  const [viewOpen, setViewOpen] = useState(false);
  // Celular/tablet: alterna entre editar e visualizar (em vez de uma janela por cima).
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  // Computador: tamanho da prévia (pequeno, médio, grande), lembrado neste aparelho.
  const [sizeIdx, setSizeIdx] = useState<number>(() => {
    try { const v = Number(localStorage.getItem(PREVIEW_SIZE_KEY)); return v >= 0 && v < PREVIEW_SIZES.length ? v : 1; } catch { return 1; }
  });
  const changeSize = (d: number) => setSizeIdx(i => {
    const n = Math.max(0, Math.min(PREVIEW_SIZES.length - 1, i + d));
    try { localStorage.setItem(PREVIEW_SIZE_KEY, String(n)); } catch { /* sem storage */ }
    return n;
  });
  // Prévia no formato de celular ou de computador (só na prévia ao vivo).
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
  const previewW = device === 'desktop' ? Math.round(PREVIEW_SIZES[sizeIdx] * 1.7) : PREVIEW_SIZES[sizeIdx];
  const preview = () => renderPreview({ device });
  const deviceToggle = previewKind === 'live' ? (
    <div role="group" aria-label="Formato da prévia" className="flex items-center gap-1 rounded-full border border-white/10 p-0.5">
      {([['mobile', 'Celular', Smartphone], ['desktop', 'Computador', Monitor]] as const).map(([id, label, Icon]) => (
        <button key={id} type="button" onClick={() => setDevice(id)} aria-pressed={device === id} aria-label={label} title={label}
          className={`flex h-9 w-9 items-center justify-center rounded-full transition ${device === id ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-white'}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </button>
      ))}
    </div>
  ) : null;
  const isDesktop = useMinWidth(1024); // abaixo disso: editor de celular (prévia sempre visível + abas embaixo + folha)
  const isXl = useMinWidth(1280); // prévia fixa ao lado só em telas largas; nas outras, aba “Visualizar”
  const topRef = useRef<HTMLDivElement>(null);
  const flat = groups.flatMap(g => g.items);
  const cur = flat.find(s => s.id === active) || flat[0];

  const go = (id: string) => {
    setTab('edit');
    onSelect(id);
    topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  // Abas (grupos) e seções: a aba lembra a última seção aberta nela.
  const activeGroup = groups.find(g => g.items.some(i => i.id === cur?.id)) || groups[0];
  const lastInGroup = useRef<Record<string, string>>({});
  useEffect(() => { if (activeGroup && cur) lastInGroup.current[activeGroup.id] = cur.id; }, [activeGroup?.id, cur?.id]);
  const openGroup = (g: FrameGroup) => go(lastInGroup.current[g.id] && g.items.some(i => i.id === lastInGroup.current[g.id]) ? lastInGroup.current[g.id] : g.items[0].id);
  const onTabsKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const i = tabs.findIndex(t => t === document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    n.focus(); n.click();
  };

  const groupTarget = (g: FrameGroup) => (lastInGroup.current[g.id] && g.items.some(i => i.id === lastInGroup.current[g.id]) ? lastInGroup.current[g.id] : g.items[0].id);

  if (!isDesktop) {
    return (
      <>
        {viewOpen && openHref && <PageViewer href={openHref} onClose={() => setViewOpen(false)} />}
        <MobileStudio
          title={title}
          groups={groups}
          activeGroup={activeGroup}
          cur={cur}
          onSection={onSelect}
          groupTarget={groupTarget}
          actions={actions}
          onViewPage={openHref ? () => setViewOpen(true) : undefined}
          renderPreview={() => renderPreview({ device: 'mobile' })}
          previewKind={previewKind}
          previewZoom={previewZoom}
        >
          {children}
        </MobileStudio>
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1320px]" ref={topRef} style={{ scrollMarginTop: '4rem' }}>
      {viewOpen && openHref && <PageViewer href={openHref} onClose={() => setViewOpen(false)} />}
      {/* Barra superior: título + salvar (sempre visível) */}
      <div data-editor-bar className="sticky top-14 z-30 -mx-4 border-b border-white/5 bg-zinc-950/90 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold text-white sm:text-lg">{title}</h1>
            {subtitle && <p className="hidden truncate text-xs text-zinc-500 sm:block">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            {!isXl && (
              <button
                type="button"
                onClick={() => { setTab(t => (t === 'preview' ? 'edit' : 'preview')); topRef.current?.scrollIntoView({ block: 'start' }); }}
                aria-pressed={tab === 'preview'}
                aria-label={tab === 'preview' ? 'Voltar a editar' : 'Ver prévia da página'}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold transition active:scale-95 ${tab === 'preview' ? 'border-transparent bg-[#4DB5FF] text-zinc-900' : 'border-white/15 text-zinc-300 hover:bg-white/10'}`}
              >
                {tab === 'preview' ? <Pencil className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                {tab === 'preview' ? 'Editar' : 'Prévia'}
              </button>
            )}
            {actions}
            {openHref && (
              <button type="button" onClick={() => setViewOpen(true)} aria-label="Ver a página" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#4DB5FF]/40 bg-[#4DB5FF]/10 px-3 text-xs font-bold text-[#7CC8FF] transition hover:bg-[#4DB5FF]/20 active:scale-95">
                <Eye className="h-4 w-4" aria-hidden="true" /> <span className="hidden min-[420px]:inline">Ver página</span>
              </button>
            )}
            {openHref && (
              <Link to={openHref} target="_blank" aria-label="Abrir meu perfil em outra aba" className="hidden h-9 items-center gap-1.5 rounded-full border border-white/10 px-3 text-xs font-semibold text-zinc-300 hover:bg-white/5 sm:inline-flex">
                <ExternalLink className="h-3.5 w-3.5" /> Abrir
              </Link>
            )}
          </div>
        </div>

        {/* Abas (como no Linktree): cada aba é um grupo de seções */}
        {groups.length > 1 && (
          <div role="tablist" aria-label="Abas do editor" onKeyDown={onTabsKey} className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {groups.map(g => {
              const on = g.id === activeGroup?.id;
              return (
                <button
                  key={g.id} type="button" role="tab" aria-selected={on} tabIndex={on ? 0 : -1} onClick={() => openGroup(g)}
                  className={`relative min-h-[44px] shrink-0 px-3.5 text-[15px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7CC8FF] ${on ? 'text-white' : 'text-zinc-500 hover:text-zinc-200'}`}
                >
                  {g.label}
                  <span aria-hidden="true" className={`absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-white transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Celular e tablet: seção atual + botão que abre o menu lateral (fora da barra fixa, para não roubar altura da tela) */}
        {/* Celular e tablet: alternar entre Editar e Visualizar */}
        <div role="tablist" aria-label="Modo de edição" className="mb-3 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1 xl:hidden">
          {([['edit', 'Editar', Pencil], ['preview', 'Visualizar', Smartphone]] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => { setTab(id); topRef.current?.scrollIntoView({ block: 'start' }); }}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${tab === id ? 'bg-white text-zinc-900 shadow' : 'text-zinc-400 hover:text-white'}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>

        {activeGroup && activeGroup.items.length > 1 && (tab === 'edit' || isXl) && (
          <div role="tablist" aria-label={`Seções de ${activeGroup.label}`} className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {activeGroup.items.map(it => {
              const on = it.id === cur?.id;
              return (
                <button
                  key={it.id} type="button" role="tab" aria-selected={on} onClick={() => go(it.id)}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border pl-1.5 pr-3.5 text-sm font-semibold transition active:scale-[0.97] ${on ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-300 hover:bg-white/10'}`}
                >
                  <SectionIcon s={it} on={on} size={28} />
                  {it.label}
                  {it.done === false && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-label="falta preencher" />}
                </button>
              );
            })}
          </div>
        )}

      <div className="mt-4 grid gap-8 transition-[grid-template-columns] duration-200 lg:mt-6 xl:grid-cols-[minmax(0,1fr)_var(--pv)]" style={{ ['--pv' as any]: `${previewW}px` }}>
        {/* Conteúdo da seção */}
        <main className={`min-w-0 pb-32 lg:pb-16 ${tab === 'preview' && !isXl ? 'hidden' : ''}`} aria-label={cur?.label}>
          <div key={active}>{children}</div>

        </main>

        {/* Celular e tablet: aba Visualizar */}
        {!isXl && tab === 'preview' && (
          <section className="min-w-0 pb-24" aria-label="Prévia ao vivo">
            {previewKind === 'live'
              ? (
                <>
                  <div className="mb-2 flex justify-end">{deviceToggle}</div>
                  <div className={`mx-auto w-full ${device === 'desktop' ? 'max-w-[760px]' : 'max-w-[400px]'}`} style={{ height: device === 'desktop' ? 'min(60dvh, 480px)' : 'calc(100dvh - 17rem)', minHeight: 320 }}>{preview()}</div>
                </>
              )
              : <PhoneShell maxH="calc(100dvh - 15rem)" zoom={previewZoom}>{preview()}</PhoneShell>}
          </section>
        )}

        {/* Prévia fixa: telas largas */}
        {isXl && <aside aria-label="Prévia ao vivo">
          <div className="sticky top-[11rem]">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-bold text-zinc-500">Prévia ao vivo</p>
              <div className="flex items-center gap-1.5">
              {deviceToggle}
              <div className="flex items-center gap-1" role="group" aria-label="Tamanho da prévia">
                <button type="button" onClick={() => changeSize(-1)} disabled={sizeIdx === 0} aria-label="Diminuir a prévia" className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-300 hover:bg-white/10 disabled:opacity-30"><Minus className="h-4 w-4" /></button>
                <button type="button" onClick={() => changeSize(1)} disabled={sizeIdx === PREVIEW_SIZES.length - 1} aria-label="Aumentar a prévia" className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-300 hover:bg-white/10 disabled:opacity-30"><Plus className="h-4 w-4" /></button>
              </div>
              </div>
            </div>
            {previewKind === 'live'
              ? <div className="mx-auto w-full" style={device === 'desktop' ? { height: Math.round(previewW * 0.66) } : { height: 'calc(100dvh - 16rem)', maxHeight: previewW * 2.05, minHeight: 420 }}>{preview()}</div>
              : <PhoneShell maxH="calc(100dvh - 12rem)" zoom={previewZoom}>{preview()}</PhoneShell>}
          </div>
        </aside>}
      </div>

      {/* Botão de prévia sempre à vista (celular/tablet), acima da barra inferior */}
      {!isXl && (
        <button
          type="button"
          onClick={() => { setTab(t => (t === 'preview' ? 'edit' : 'preview')); topRef.current?.scrollIntoView({ block: 'start' }); }}
          aria-label={tab === 'preview' ? 'Voltar a editar' : 'Ver prévia da página'}
          className="fixed left-1/2 z-[47] inline-flex min-h-[48px] -translate-x-1/2 items-center gap-2 rounded-full bg-[#4DB5FF] px-5 text-sm font-bold text-zinc-900 shadow-xl shadow-black/25 transition active:scale-95"
          style={{ bottom: 'calc(var(--nav-offset, 3.25rem) + 1rem + env(safe-area-inset-bottom, 0px))' }}
        >
          {tab === 'preview' ? <Pencil className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          {tab === 'preview' ? 'Voltar a editar' : 'Ver prévia'}
        </button>
      )}


    </div>
  );
}
