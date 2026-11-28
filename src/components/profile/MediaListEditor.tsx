import { ChevronDown, ChevronUp, Play, X } from 'lucide-react';
import { videoPosterOf, type ProfileMediaItem } from '../../lib/profileMedia';

interface MediaListEditorProps {
  items: ProfileMediaItem[];
  onChange: (next: ProfileMediaItem[]) => void;
  captionPlaceholder: string;
  /** Proporção da miniatura. */
  thumbAspect?: string;
}

const iconBtn = 'flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.07] text-zinc-300 transition-colors active:bg-white/15 disabled:opacity-25';

/** Lista de fotos e vídeos com legenda, reordenar (subir/descer) e remover. */
export function MediaListEditor({ items, onChange, captionPlaceholder, thumbAspect = 'aspect-[4/3]' }: MediaListEditorProps) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    onChange(next);
  };
  const patch = (id: string, p: Partial<ProfileMediaItem>) => onChange(items.map(x => (x.id === id ? { ...x, ...p } : x)));

  return (
    <div className="space-y-2.5">
      {items.map((m, i) => {
        const poster = m.type === 'video' ? videoPosterOf(m) : undefined;
        return (
          <div key={m.id} className="flex gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-2.5">
            <div className={`relative w-24 shrink-0 overflow-hidden rounded-xl bg-zinc-900 ${thumbAspect}`}>
              {m.type === 'image' && <img src={m.url} alt="" className="h-full w-full object-cover" />}
              {m.type === 'video' && (
                <>
                  {poster && <img src={poster} alt="" className="h-full w-full object-cover" />}
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/45 backdrop-blur"><Play className="ml-0.5 h-4 w-4 fill-white text-white" /></span>
                  </span>
                </>
              )}
              <span className="absolute bottom-1 left-1.5 text-[10px] font-bold text-white/70 drop-shadow">{i + 1}</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
              <input
                value={m.caption || ''}
                onChange={e => patch(m.id, { caption: e.target.value })}
                placeholder={captionPlaceholder}
                className="w-full rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-[15px] text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-ap-btn/50"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{m.type === 'video' ? 'Vídeo' : 'Foto'}</span>
                <div className="flex items-center gap-1.5">
                  <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Mover para cima"><ChevronUp className="h-4 w-4" /></button>
                  <button type="button" className={iconBtn} disabled={i === items.length - 1} onClick={() => move(i, i + 1)} aria-label="Mover para baixo"><ChevronDown className="h-4 w-4" /></button>
                  <button type="button" className={`${iconBtn} hover:text-red-300`} onClick={() => onChange(items.filter(x => x.id !== m.id))} aria-label="Remover"><X className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
