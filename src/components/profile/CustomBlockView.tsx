import { useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronRight, Link2 } from 'lucide-react';

import { parseIcon, safeHref, safeImg, visibleItems, type CBItem, type CBShadow, type CustomBlock } from '../../lib/customBlocks';
import { getEmbed } from '../../lib/mediaEmbed';
import MediaBanner from '../freebio/MediaBanner';

/**
 * Desenha UM bloco personalizado. É o mesmo componente na página pública e na prévia do editor
 * (a prévia é a própria página pública), então o resultado nunca diverge.
 */

const SHADOWS: Record<CBShadow, string> = {
  none: 'none',
  sm: '0 1px 3px rgba(0,0,0,.18)',
  md: '0 6px 16px -4px rgba(0,0,0,.28)',
  lg: '0 14px 30px -8px rgba(0,0,0,.4)',
};
const SIZES = {
  sm: { font: 13, padY: 8, padX: 12, thumb: 40, tile: 34, icon: 17 },
  md: { font: 15, padY: 12, padX: 14, thumb: 52, tile: 42, icon: 20 },
  lg: { font: 17, padY: 16, padX: 18, thumb: 68, tile: 52, icon: 24 },
} as const;
const JUSTIFY = { left: 'flex-start', center: 'center', right: 'flex-end' } as const;

function contrastText(hex: string): string {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (!Number.isFinite(n)) return '#ffffff';
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#0b0b0f' : '#ffffff';
}

function Img({ src, style }: { src: string; style: CSSProperties }) {
  const [bad, setBad] = useState(false);
  if (bad) return null;
  return <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBad(true)} style={style} />;
}

/** Ícone do bloco/item: biblioteca, emoji ou imagem enviada. */
export function IconView({ icone, size, color }: { icone?: string; size: number; color?: string }) {
  const p = parseIcon(icone);
  if (!p) return null;
  if (p.kind === 'lucide') { const I = p.Icon; return <I aria-hidden="true" style={{ width: size, height: size, color }} strokeWidth={2.1} />; }
  if (p.kind === 'img') return <Img src={p.src} style={{ width: size, height: size, objectFit: 'cover', borderRadius: size * 0.22 }} />;
  return <span aria-hidden="true" style={{ fontSize: size * 0.9, lineHeight: 1 }}>{p.text}</span>;
}

export default function CustomBlockView({ block, isLight, accent, track, sectionBg, titleAlign }: {
  block: CustomBlock;
  isLight: boolean;
  /** Fundo da seção escolhido em Estúdio → Seções. O fundo próprio do bloco (`estilo.fundo`) continua valendo por cima. */
  sectionBg?: string;
  /** Alinhamento global dos títulos (Estúdio → Seções). Sem valor, vale o alinhamento do próprio bloco. */
  titleAlign?: 'left' | 'center' | 'right';
  /** cor principal do perfil (botões) */
  accent: string;
  track?: (label: string) => void;
}) {
  const items = visibleItems(block);
  if (items.length === 0) return null;

  const { titulo: t, estilo: e } = block;
  const sz = SIZES[e.tamanho];
  const text = e.corTexto || (isLight ? '#18181b' : '#fafafa');
  const glass = isLight ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.08)';
  const edge = isLight ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.14)';
  const solid = block.layout === 'botoes' ? (e.corItem || accent) : e.corItem;
  const itemBg = solid || glass;
  const itemText = e.corTexto || (solid ? contrastText(solid) : text);
  const radius = block.layout === 'compactos' || block.layout === 'botoes' ? Math.min(e.raio * 1.5, 999) : e.raio;

  const boxStyle: CSSProperties = {
    background: itemBg,
    color: itemText,
    borderRadius: radius,
    border: e.borda ? `1px solid ${edge}` : 'none',
    boxShadow: SHADOWS[e.sombra],
    textDecoration: 'none',
  };

  const wrap = (it: CBItem, style: CSSProperties, children: ReactNode, cls = '') => {
    const href = safeHref(it.url);
    const em = href ? getEmbed(href) : null;
    if (em) {
      return (
        <div key={it.id} style={{ gridColumn: '1 / -1', width: '100%', minWidth: 'min(280px, 80vw)', flexShrink: 0 }}>
          <MediaBanner embed={em} title={it.titulo} href={href!} cover={safeImg(it.imagem) || undefined} radius="24px" fontSize={n => `${n}px`} onInteract={() => track?.(`bloco:${block.nome.slice(0, 30)}:${it.titulo.slice(0, 40)}`)} />
        </div>
      );
    }
    const common = { className: `pp-press block ${cls}`, style: { ...boxStyle, ...style } };
    if (!href) return <div key={it.id} {...common}>{children}</div>;
    const ext = it.novaAba !== false && /^https?:/i.test(href);
    return (
      <a
        key={it.id}
        href={href}
        {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        onClick={() => track?.(`bloco:${block.nome.slice(0, 30)}:${it.titulo.slice(0, 40)}`)}
        {...common}
      >
        {children}
      </a>
    );
  };

  const titleEl = (it: CBItem, big = false) => (
    <span className="block min-w-0">
      <span className="block truncate" style={{ fontSize: sz.font * (big ? 1.05 : 1), fontWeight: 600 }}>{it.titulo}</span>
      {it.descricao && <span className="mt-0.5 block text-[12px] leading-snug" style={{ opacity: 0.7, whiteSpace: 'normal' }}>{it.descricao}</span>}
    </span>
  );
  const tile = (it: CBItem, box: number) => {
    const src = safeImg(it.imagem);
    const inner = src
      ? <Img src={src} style={{ width: box, height: box, objectFit: 'cover', borderRadius: Math.max(6, e.raio * 0.5) }} />
      : (
        <span className="flex shrink-0 items-center justify-center" style={{ width: box, height: box, borderRadius: Math.max(6, e.raio * 0.5), background: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.1)' }}>
          {parseIcon(it.icone) ? <IconView icone={it.icone} size={box * 0.5} /> : <Link2 aria-hidden="true" style={{ width: box * 0.45, height: box * 0.45, opacity: 0.7 }} />}
        </span>
      );
    return <span className="shrink-0">{inner}</span>;
  };
  const align = e.alinhamento;

  let body: ReactNode;
  switch (block.layout) {
    case 'botoes':
      body = (
        <div className="flex flex-col" style={{ gap: e.gap }}>
          {items.map(it => wrap(it, { padding: `${sz.padY + 2}px ${sz.padX}px`, textAlign: 'center', fontWeight: 700, fontSize: sz.font },
            <span className="flex items-center justify-center gap-2">
              {parseIcon(it.icone) && <IconView icone={it.icone} size={sz.icon} />}
              <span className="truncate">{it.titulo}</span>
            </span>))}
        </div>
      );
      break;
    case 'cards':
      body = (
        <div className="flex flex-col" style={{ gap: e.gap }}>
          {items.map(it => {
            const src = safeImg(it.imagem);
            return wrap(it, { overflow: 'hidden', textAlign: align },
              <>
                {src ? <Img src={src} style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }} /> : null}
                <span className="flex items-center gap-3" style={{ padding: `${sz.padY}px ${sz.padX}px`, justifyContent: JUSTIFY[align] }}>
                  {!src && parseIcon(it.icone) && <IconView icone={it.icone} size={sz.icon + 4} />}
                  {titleEl(it, true)}
                </span>
              </>);
          })}
        </div>
      );
      break;
    case 'grade':
      body = (
        <div className="grid grid-cols-2" style={{ gap: e.gap }}>
          {items.map(it => {
            const src = safeImg(it.imagem);
            return wrap(it, { overflow: 'hidden', textAlign: align },
              <>
                {src
                  ? <Img src={src} style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', display: 'block' }} />
                  : <span className="flex items-center justify-center" style={{ aspectRatio: '1 / 1', background: isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)' }}>
                      {parseIcon(it.icone) ? <IconView icone={it.icone} size={sz.icon + 10} /> : <Link2 aria-hidden="true" style={{ width: 28, height: 28, opacity: 0.5 }} />}
                    </span>}
                <span className="block" style={{ padding: `${sz.padY - 2}px ${sz.padX - 2}px` }}>{titleEl(it)}</span>
              </>);
          })}
        </div>
      );
      break;
    case 'iconesLista':
    case 'miniaturas': {
      const box = block.layout === 'miniaturas' ? sz.thumb : sz.tile;
      body = (
        <div className="flex flex-col" style={{ gap: e.gap }}>
          {items.map(it => wrap(it, { padding: `${sz.padY - 2}px ${sz.padX - 2}px`, textAlign: align },
            <span className="flex items-center gap-3" style={{ flexDirection: align === 'right' ? 'row-reverse' : 'row' }}>
              {tile(it, box)}
              <span className="min-w-0 flex-1">{titleEl(it)}</span>
              {align === 'left' && safeHref(it.url) && <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0" style={{ opacity: 0.5 }} />}
            </span>))}
        </div>
      );
      break;
    }
    case 'compactos':
      body = (
        <div className="flex flex-wrap" style={{ gap: e.gap, justifyContent: JUSTIFY[align] }}>
          {items.map(it => wrap(it, { padding: `${Math.max(6, sz.padY - 4)}px ${sz.padX}px`, fontSize: sz.font - 1, fontWeight: 600 },
            <span className="flex items-center gap-1.5">
              {parseIcon(it.icone) && <IconView icone={it.icone} size={sz.icon - 3} />}
              <span>{it.titulo}</span>
            </span>))}
        </div>
      );
      break;
    default: // lista
      body = (
        <div className="flex flex-col" style={{ gap: e.gap }}>
          {items.map(it => wrap(it, { padding: `${sz.padY}px ${sz.padX}px`, textAlign: align },
            <span className="flex items-center gap-3" style={{ justifyContent: align === 'center' ? 'center' : undefined, flexDirection: align === 'right' ? 'row-reverse' : 'row' }}>
              {parseIcon(it.icone) && <IconView icone={it.icone} size={sz.icon} />}
              <span className={align === 'center' ? 'min-w-0' : 'min-w-0 flex-1'}>{titleEl(it)}</span>
              {align === 'left' && safeHref(it.url) && <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0" style={{ opacity: 0.5 }} />}
            </span>))}
        </div>
      );
  }

  const headAlign = titleAlign || t.alinhamento;
  const showHead = t.mostrar && (block.nome.trim() || parseIcon(block.icone));
  return (
    <section
      className="px-5 py-5"
      style={{ background: e.fundo || sectionBg || (isLight ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.1)'), color: text }}
      aria-label={block.nome || undefined}
    >
      {showHead && (
        <header style={{ marginBottom: t.espaco, textAlign: headAlign }}>
          <div className="flex items-center gap-2.5" style={{ justifyContent: JUSTIFY[headAlign] }}>
            <IconView icone={block.icone} size={Math.round(t.tamanho * 1.35)} color={t.cor || text} />
            {block.nome.trim() && <h3 className="min-w-0 break-words" style={{ margin: 0, fontSize: t.tamanho, fontWeight: t.peso, lineHeight: 1.2, color: t.cor || text }}>{block.nome}</h3>}
          </div>
          {block.descricao && <p style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.4, opacity: 0.7 }}>{block.descricao}</p>}
        </header>
      )}
      {body}
    </section>
  );
}
