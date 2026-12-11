import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { getVideoSource, videoPosterOf } from '../../lib/profileMedia';
import type { SlideItem } from './SnapCarousel';

interface MediaLightboxProps {
  items: SlideItem[];
  index: number;
  onChange: (i: number) => void;
  onClose: () => void;
}

/** Tela cheia para fotos e vídeos: setas, teclado, deslizar com o dedo e trava a rolagem da página. */
export function MediaLightbox({ items, index, onChange, onClose }: MediaLightboxProps) {
  const n = items.length;
  const item = items[index];
  const touchX = useRef<number | null>(null);
  const go = (d: number) => onChange((index + d + n) % n);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (n > 1 && e.key === 'ArrowLeft') onChange((index - 1 + n) % n);
      else if (n > 1 && e.key === 'ArrowRight') onChange((index + 1) % n);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [index, n, onChange, onClose]);

  if (!item) return null;
  const isVideo = item.type === 'video';
  const src = isVideo ? getVideoSource(item.url) : null;
  const btn = 'flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xl active:opacity-70';

  return (
    <div
      role="dialog" aria-modal="true" aria-label={isVideo ? 'Vídeo' : 'Foto em tela cheia'}
      className="dash-keep fixed inset-0 z-[300] flex flex-col items-center justify-center bg-black/90 backdrop-blur-2xl animate-in fade-in duration-200"
      onClick={onClose}
      onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        if (touchX.current === null || n < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        {n > 1
          ? <span className="rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-semibold tabular-nums text-white backdrop-blur-xl">{index + 1} / {n}</span>
          : <span />}
        <button type="button" autoFocus onClick={e => { e.stopPropagation(); onClose(); }} aria-label="Fechar" className={btn}><X className="h-5 w-5" /></button>
      </div>

      <div className="flex w-full max-w-5xl flex-col items-center gap-4 px-4" onClick={e => e.stopPropagation()}>
        {!isVideo && (
          <img key={item.url} src={item.url} alt={item.caption || ''} className="max-h-[78vh] max-w-full rounded-2xl object-contain" />
        )}
        {isVideo && src && (src.kind === 'youtube' || src.kind === 'vimeo') && (
          <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
            <iframe key={item.url} src={src.embed} title={item.caption || 'Vídeo'} className="h-full w-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          </div>
        )}
        {isVideo && src?.kind === 'file' && (
          <video key={item.url} src={src.src} poster={videoPosterOf(item)} controls autoPlay playsInline preload="metadata"
            className="max-h-[78vh] max-w-full rounded-2xl bg-black" />
        )}
        {isVideo && src?.kind === 'link' && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[50px] items-center gap-2 rounded-[14px] bg-white px-6 text-[17px] font-semibold text-black">
            <ExternalLink className="h-5 w-5" />Abrir vídeo
          </a>
        )}
        {item.caption && <p className="max-w-xl text-center text-[15px] leading-snug text-white/80">{item.caption}</p>}
      </div>

      {n > 1 && (
        <>
          <button type="button" onClick={e => { e.stopPropagation(); go(-1); }} aria-label="Anterior" className={`${btn} absolute left-3 top-1/2 hidden -translate-y-1/2 sm:flex`}><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" onClick={e => { e.stopPropagation(); go(1); }} aria-label="Próximo" className={`${btn} absolute right-3 top-1/2 hidden -translate-y-1/2 sm:flex`}><ChevronRight className="h-5 w-5" /></button>
        </>
      )}
    </div>
  );
}
