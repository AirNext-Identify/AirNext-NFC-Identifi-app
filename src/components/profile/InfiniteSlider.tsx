import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';

export interface SlideItem {
  id?: string | number;
  url: string;
  caption?: string;
  type?: string;
}

interface InfiniteSliderProps {
  items: SlideItem[];
  onOpen: (index: number) => void;
  /** Cor do indicador ativo. */
  accent: string;
  /** Classes de proporção de cada slide (Tailwind aspect-*). */
  aspect?: string;
  /** Largura de cada slide, relativa à tela. Slides colados, sem margem entre eles. */
  slideClass?: string;
  /** Pixels por frame (60fps). 0 desliga o movimento automático. */
  speed?: number;
}

/**
 * Slider de imagens de ponta a ponta (sem margens, sem espaço entre as fotos),
 * com movimento contínuo e loop infinito nos dois sentidos.
 *
 * Como funciona: a lista é repetida 3 vezes e o scroll fica sempre na cópia do
 * meio; ao chegar no fim/começo da cópia, volta uma cópia (imperceptível).
 * O cliente pode arrastar com o dedo; o movimento pausa ao tocar e retoma depois.
 * Respeita "reduzir movimento" do sistema e pausa fora da tela.
 */
export function InfiniteSlider({
  items,
  onOpen,
  accent,
  aspect = 'aspect-[4/3] sm:aspect-[16/9]',
  slideClass = 'w-[88%] sm:w-[52%]',
  speed = 0.6,
}: InfiniteSliderProps) {
  const ref = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const paused = useRef(false);
  const resumeTimer = useRef<number>();
  const [active, setActive] = useState(0);
  const n = items.length;
  const loop = n > 1;
  const list = loop ? [...items, ...items, ...items] : items;

  const setWidth = () => (ref.current ? ref.current.scrollWidth / 3 : 0);

  useEffect(() => {
    const el = ref.current;
    if (!el || !loop) return;
    // começa na cópia do meio
    el.scrollLeft = pos.current = setWidth();

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let visible = true;
    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.1 })
      : null;
    io?.observe(el);

    let raf = 0;
    const tick = () => {
      const w = setWidth();
      if (w > 0 && speed > 0 && !reduce && !paused.current && visible) {
        if (Math.abs(el.scrollLeft - pos.current) > 2) pos.current = el.scrollLeft; // o cliente arrastou
        pos.current += speed;
        if (pos.current >= 2 * w) pos.current -= w;
        el.scrollLeft = pos.current;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io?.disconnect(); window.clearTimeout(resumeTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop, n, speed]);

  const onScroll = () => {
    const el = ref.current;
    if (!el || !loop) return;
    const w = setWidth();
    if (el.scrollLeft >= 2 * w) el.scrollLeft -= w;
    else if (el.scrollLeft < w) el.scrollLeft += w;
    const slideW = w / n;
    setActive(((Math.round(el.scrollLeft / slideW) % n) + n) % n);
  };

  const pause = () => { paused.current = true; window.clearTimeout(resumeTimer.current); };
  const resumeSoon = (ms = 2500) => {
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => { paused.current = false; pos.current = ref.current?.scrollLeft ?? pos.current; }, ms);
  };
  const nudge = (dir: 1 | -1) => {
    const el = ref.current; if (!el) return;
    pause();
    el.scrollBy({ left: dir * (setWidth() / n), behavior: 'smooth' });
    resumeSoon(3500);
  };

  const renderSlide = (m: SlideItem, i: number) => (
    <button
      key={`${m.id ?? m.url}-${i}`}
      type="button"
      onClick={() => onOpen(i % n)}
      aria-label={m.caption || `Foto ${(i % n) + 1} de ${n}`}
      className={`relative block shrink-0 overflow-hidden bg-zinc-900 active:opacity-90 transition-opacity ${loop ? slideClass : 'w-full'} ${aspect}`}
    >
      {m.type === 'image' || !m.type ? (
        <img src={m.url} alt={m.caption || ''} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" draggable={false}
          className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur"><Play className="ml-0.5 h-8 w-8" /></span>
          <span className="text-xs text-white/70">Ver vídeo</span>
        </span>
      )}
      {m.caption && (
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 pb-9 pt-12 text-left">
          <span className="block text-sm font-semibold leading-snug text-white line-clamp-2 drop-shadow">{m.caption}</span>
        </span>
      )}
    </button>
  );

  return (
    <div className="relative w-full">
      <div
        ref={ref}
        onScroll={onScroll}
        onTouchStart={pause}
        onTouchEnd={() => resumeSoon()}
        onMouseEnter={pause}
        onMouseLeave={() => resumeSoon(800)}
        className="flex w-full overflow-x-auto overscroll-x-contain hide-scrollbar select-none"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {list.map(renderSlide)}
      </div>

      {loop && (
        <>
          <button type="button" onClick={() => nudge(-1)} aria-label="Foto anterior"
            className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur hover:bg-black/65 sm:flex">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => nudge(1)} aria-label="Próxima foto"
            className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur hover:bg-black/65 sm:flex">
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {items.map((_, i) => (
              <span key={i} className="h-1.5 rounded-full transition-all duration-300"
                style={{ width: i === active ? 22 : 6, backgroundColor: i === active ? accent : 'rgba(255,255,255,0.55)' }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
