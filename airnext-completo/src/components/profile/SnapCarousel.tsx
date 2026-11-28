import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { videoPosterOf } from '../../lib/profileMedia';

export interface SlideItem {
  id?: string | number;
  url: string;
  caption?: string;
  type?: string;
  poster?: string;
}

interface SnapCarouselProps {
  items: SlideItem[];
  onOpen: (index: number) => void;
  accent?: string;
  /** edge = de ponta a ponta, colado nas bordas · large = cartões grandes com cantos arredondados e vizinhos esmaecidos */
  variant?: 'edge' | 'large';
  /** Classes de proporção (Tailwind aspect-*). */
  aspect?: string;
  /** Raio dos cartões na variante large. */
  radius?: number | string;
}

/**
 * Carrossel estático: só se move quando o cliente arrasta ou toca nas setas.
 * Usa scroll-snap nativo (para sempre num slide), sem movimento automático.
 */
export function SnapCarousel({
  items, onOpen, variant = 'edge', radius = 26,
  aspect = variant === 'large' ? 'aspect-[4/5]' : 'aspect-square sm:aspect-[4/3]',
}: SnapCarouselProps) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const [active, setActive] = useState(0);
  const n = items.length;
  const large = variant === 'large';

  const padLeft = () => (ref.current ? parseFloat(getComputedStyle(ref.current).paddingLeft) || 0 : 0);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) { setActive(n - 1); return; }
    const pl = padLeft();
    let best = 0, bestDist = Infinity;
    Array.from(el.children).forEach((c, i) => {
      const dist = Math.abs((c as HTMLElement).offsetLeft - pl - el.scrollLeft);
      if (dist < bestDist) { bestDist = dist; best = i; }
    });
    setActive(best);
  }, [n]);

  const onScroll = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(measure);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const goTo = (i: number) => {
    const el = ref.current;
    const target = el?.children[Math.max(0, Math.min(n - 1, i))] as HTMLElement | undefined;
    if (!el || !target) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: target.offsetLeft - padLeft(), behavior: reduce ? 'auto' : 'smooth' });
  };

  const arrowCls = 'h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-xl transition-opacity active:opacity-70 disabled:opacity-30';

  const largeArrow = 'flex h-10 w-10 items-center justify-center rounded-full bg-zinc-500/20 text-current transition-opacity active:opacity-70 disabled:opacity-30';

  const dots = (
    <div className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-2 backdrop-blur-xl" role="tablist" aria-label="Posição na galeria">
      {items.map((_, i) => (
        <button
          key={i} type="button" role="tab" aria-selected={i === active} aria-label={`Ir para o item ${i + 1}`}
          onClick={() => goTo(i)}
          className="h-1.5 rounded-full bg-white transition-all duration-300"
          style={{ width: i === active ? 18 : 6, opacity: i === active ? 1 : 0.5 }}
        />
      ))}
    </div>
  );

  return (
    <div className="relative w-full">
      <div
        ref={ref}
        onScroll={onScroll}
        className={`relative flex w-full overflow-x-auto overscroll-x-contain hide-scrollbar snap-x snap-mandatory ${large ? 'gap-3 px-4 scroll-pl-4' : ''}`}
        style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}
      >
        {items.map((m, i) => {
          const isVideo = m.type === 'video';
          const poster = isVideo ? videoPosterOf({ url: m.url, poster: m.poster }) : undefined;
          return (
            <button
              key={`${m.id ?? m.url}-${i}`}
              type="button"
              onClick={() => onOpen(i)}
              aria-label={m.caption || (isVideo ? `Reproduzir vídeo ${i + 1} de ${n}` : `Abrir foto ${i + 1} de ${n}`)}
              className={`relative block shrink-0 snap-start overflow-hidden bg-zinc-900 transition-all duration-500 ease-out active:scale-[0.985] ${aspect} ${n === 1 || !large ? 'w-full' : 'w-[84%] sm:w-[64%]'}`}
              style={{
                borderRadius: large ? radius : 0,
                opacity: large && n > 1 && i !== active ? 0.55 : 1,
                transform: large && n > 1 && i !== active ? 'scale(0.96)' : undefined,
              }}
            >
              {!isVideo ? (
                <img src={m.url} alt={m.caption || ''} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" draggable={false}
                  className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <>
                  {poster
                    ? <img src={poster} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
                    : <span className="absolute inset-0 bg-zinc-800" />}
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-white/25 text-white backdrop-blur-xl">
                      <Play className="ml-1 h-7 w-7 fill-white" aria-hidden />
                    </span>
                  </span>
                </>
              )}
              {m.caption && (
                <span className="absolute inset-x-3 bottom-3 rounded-2xl bg-black/35 px-4 py-3 text-left backdrop-blur-xl" style={{ marginBottom: !large && n > 1 ? 36 : 0 }}>
                  <span className="block text-[15px] font-semibold leading-snug text-white line-clamp-2">{m.caption}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {n > 1 && (large ? (
        <div className="mt-4 flex items-center justify-center gap-3 px-4">
          {dots}
          <div className="hidden gap-2 sm:flex">
            <button type="button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Anterior" className={largeArrow}><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={() => goTo(active + 1)} disabled={active === n - 1} aria-label="Próximo" className={largeArrow}><ChevronRight className="h-5 w-5" /></button>
          </div>
        </div>
      ) : (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center"><div className="pointer-events-auto">{dots}</div></div>
          <button type="button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Anterior" className={`absolute left-3 top-1/2 hidden -translate-y-1/2 sm:flex ${arrowCls}`}><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" onClick={() => goTo(active + 1)} disabled={active === n - 1} aria-label="Próximo" className={`absolute right-3 top-1/2 hidden -translate-y-1/2 sm:flex ${arrowCls}`}><ChevronRight className="h-5 w-5" /></button>
        </>
      ))}
    </div>
  );
}
