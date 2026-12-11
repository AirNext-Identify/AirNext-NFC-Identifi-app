import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';

/**
 * Playlist do YouTube tocando dentro da própria página, com a prévia dos vídeos embaixo (miniatura + título).
 * Usa a API oficial de iframe do YouTube: ela informa os vídeos da playlist e deixa tocar qualquer um sem sair do perfil.
 * Se a API não carregar (rede bloqueada, extensão…), cai para o player simples da playlist.
 */

type YTPlayer = {
  getPlaylist: () => string[] | null;
  getPlaylistIndex: () => number;
  playVideoAt: (i: number) => void;
  destroy: () => void;
};

let ytApi: Promise<any> | null = null;
function loadYouTubeApi(): Promise<any> {
  if (ytApi) return ytApi;
  ytApi = new Promise((resolve, reject) => {
    const w = window as any;
    if (w.YT?.Player) { resolve(w.YT); return; }
    const timer = window.setTimeout(() => { ytApi = null; reject(new Error('timeout')); }, 8000);
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { try { prev?.(); } catch { /* ignora */ } window.clearTimeout(timer); resolve(w.YT); };
    const sc = document.createElement('script');
    sc.src = 'https://www.youtube.com/iframe_api';
    sc.async = true;
    sc.onerror = () => { window.clearTimeout(timer); ytApi = null; reject(new Error('script')); };
    document.body.appendChild(sc);
  });
  return ytApi;
}

const TITLE_CACHE = new Map<string, string>();
async function fetchTitle(id: string): Promise<string> {
  const hit = TITLE_CACHE.get(id);
  if (hit) return hit;
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
    if (!r.ok) return '';
    const j = await r.json();
    const t = typeof j.title === 'string' ? j.title : '';
    TITLE_CACHE.set(id, t);
    return t;
  } catch { return ''; }
}

const MAX_ITEMS = 25;

interface Props {
  listId: string;
  title: string;
  href: string;
  /** Raio externo e interno (já calculados pelo MediaBanner). */
  radius: string;
  inner: string;
  fallbackSrc: string;
  onInteract?: () => void;
}

export default function YouTubePlaylistPlayer({ listId, title, href, radius, inner, fallbackSrc, onInteract }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [ids, setIds] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let dead = false;
    let poll = 0;
    loadYouTubeApi().then(YT => {
      if (dead || !hostRef.current) return;
      const mount = document.createElement('div');
      hostRef.current.innerHTML = '';
      hostRef.current.appendChild(mount);
      playerRef.current = new YT.Player(mount, {
        width: '100%', height: '100%',
        host: 'https://www.youtube-nocookie.com',
        playerVars: { listType: 'playlist', list: listId, rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: () => {
            let tries = 0;
            poll = window.setInterval(() => {
              tries += 1;
              const list = playerRef.current?.getPlaylist?.();
              if (list && list.length) { window.clearInterval(poll); setIds(list.slice(0, MAX_ITEMS)); }
              else if (tries > 20) { window.clearInterval(poll); setFailed(true); }
            }, 400);
          },
          onStateChange: () => {
            const i = playerRef.current?.getPlaylistIndex?.();
            if (typeof i === 'number' && i >= 0) setCurrent(i);
          },
          onError: () => { /* vídeo indisponível: o YouTube já mostra o aviso no player */ },
        },
      }) as YTPlayer;
    }).catch(() => { if (!dead) setFailed(true); });
    return () => {
      dead = true;
      window.clearInterval(poll);
      try { playerRef.current?.destroy(); } catch { /* ignora */ }
      playerRef.current = null;
    };
  }, [listId]);

  // Títulos dos vídeos (opcional: a miniatura já funciona sem eles).
  useEffect(() => {
    let dead = false;
    ids.forEach(id => {
      fetchTitle(id).then(t => { if (!dead && t) setTitles(prev => (prev[id] ? prev : { ...prev, [id]: t })); });
    });
    return () => { dead = true; };
  }, [ids]);

  // Mantém o vídeo atual visível na faixa.
  useEffect(() => {
    const el = stripRef.current?.children[current] as HTMLElement | undefined;
    if (el && stripRef.current) stripRef.current.scrollTo({ left: el.offsetLeft - 16, behavior: 'smooth' });
  }, [current]);

  const playAt = (i: number) => {
    onInteract?.();
    setCurrent(i);
    try { playerRef.current?.playVideoAt(i); } catch { /* ignora */ }
  };

  return (
    <figure
      className="relative isolate m-0 overflow-hidden"
      style={{
        borderRadius: radius, padding: 1.5,
        background: 'linear-gradient(145deg, #ff0000cc 0%, rgba(255,255,255,.16) 38%, rgba(255,255,255,.06) 62%, #ff000088 100%)',
        boxShadow: '0 26px 50px -26px #ff000088, 0 16px 34px -18px rgba(0,0,0,.8)',
      }}
    >
      <div className="overflow-hidden bg-[#0b0b10] text-white" style={{ borderRadius: inner }}>
        <div className="relative aspect-video w-full bg-black">
          {failed ? (
            <iframe title={title} src={fallbackSrc} className="absolute inset-0 h-full w-full border-0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          ) : (
            <div ref={hostRef} className="absolute inset-0 h-full w-full [&_iframe]:h-full [&_iframe]:w-full" />
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3">
          <span className="min-w-0 truncate text-[13px] font-bold">
            Playlist{ids.length ? ` · ${ids.length} ${ids.length === 1 ? 'vídeo' : 'vídeos'}` : ''}
          </span>
          <a
            href={href} target="_blank" rel="noopener noreferrer nofollow" onClick={() => onInteract?.()}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ff0000] px-3 py-1.5 text-[12px] font-extrabold text-white transition hover:brightness-110 active:scale-95"
          >
            Abrir no YouTube <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>

        {/* Prévia dos vídeos: toque em qualquer um para assistir aqui mesmo */}
        {!failed && (
          <div ref={stripRef} className="flex gap-3 overflow-x-auto px-4 pb-4 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="list" aria-label="Vídeos da playlist">
            {ids.length === 0
              ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="w-[148px] shrink-0 animate-pulse" aria-hidden="true">
                  <div className="aspect-video rounded-xl bg-white/10" />
                  <div className="mt-2 h-3 w-4/5 rounded bg-white/10" />
                </div>
              ))
              : ids.map((id, i) => {
                const on = i === current;
                return (
                  <button
                    key={id} type="button" role="listitem" onClick={() => playAt(i)}
                    aria-label={`Assistir ${titles[id] || `vídeo ${i + 1}`}`} aria-current={on ? 'true' : undefined}
                    className="group w-[148px] shrink-0 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span className={`relative block aspect-video overflow-hidden rounded-xl ring-2 transition ${on ? 'ring-[#ff0000]' : 'ring-transparent group-hover:ring-white/30'}`}>
                      <img src={`https://i.ytimg.com/vi/${id}/mqdefault.jpg`} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      <span aria-hidden="true" className={`absolute inset-0 flex items-center justify-center bg-black/35 transition ${on ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'}`}>
                        <Play className="h-6 w-6 fill-white text-white" />
                      </span>
                      <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-bold">{on ? 'Tocando' : i + 1}</span>
                    </span>
                    <span className={`mt-1.5 line-clamp-2 block text-[12px] font-semibold leading-snug ${on ? 'text-white' : 'text-white/70'}`}>{titles[id] || ' '}</span>
                  </button>
                );
              })}
          </div>
        )}
      </div>
    </figure>
  );
}
