import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Music2, Pause, Play, Share2 } from 'lucide-react';

import { BRAND_PATHS } from '../../lib/brandGlyphs';
import { withAutoplay, type EmbedInfo } from '../../lib/mediaEmbed';
import YouTubePlaylistPlayer from './YouTubePlaylistPlayer';

interface Props {
  embed: EmbedInfo;
  title: string;
  /** Endereço original (abre o app/site oficial). */
  href: string;
  /** Capa enviada pelo cliente; sem ela usamos a do YouTube ou um degradê da cor da marca. */
  cover?: string;
  /** Raio dos cantos, igual ao dos botões da página. */
  radius: string;
  preview?: boolean;
  /** Fonte da página e escala de texto. */
  fontSize: (n: number) => string;
  /** Conta a interação nas estatísticas (toque para tocar / abrir no app). */
  onInteract?: () => void;
}

const IFRAME_ALLOW = 'autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write';
const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation';

function Glyph({ id, size, fallback }: { id: string; size: number; fallback?: boolean }) {
  const d = BRAND_PATHS[id];
  if (!d || fallback) return <Music2 width={size} height={size} aria-hidden="true" />;
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false"><path d={d} /></svg>;
}

/** Só carrega o player quando o banner chega perto da tela (economiza dados e deixa a página leve). */
function useNearViewport(disabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (disabled || near) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [disabled, near]);
  return { ref, near };
}

/* ── Metadados públicos (capa, título, autor) via oEmbed. Falha em silêncio: o banner funciona sem eles. ── */
interface Meta { thumb?: string; author?: string; title?: string }
const META_CACHE = new Map<string, Meta | null>();
const OEMBED: Record<string, (u: string) => string> = {
  spotify: u => `https://open.spotify.com/oembed?url=${encodeURIComponent(u)}`,
  youtube: u => `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(u)}`,
  vimeo: u => `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(u)}`,
  soundcloud: u => `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(u)}`,
  deezer: u => `https://api.deezer.com/oembed?format=json&url=${encodeURIComponent(u)}`,
};

function useMeta(provider: string, href: string, enabled: boolean): Meta | null {
  const key = `${provider}|${href}`;
  const [meta, setMeta] = useState<Meta | null>(META_CACHE.get(key) ?? null);
  useEffect(() => {
    if (!enabled || meta || META_CACHE.has(key) || !OEMBED[provider]) return;
    let alive = true;
    const ctrl = new AbortController();
    const t = window.setTimeout(() => ctrl.abort(), 6000);
    fetch(OEMBED[provider](href), { signal: ctrl.signal })
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        const m: Meta | null = j ? { thumb: typeof j.thumbnail_url === 'string' && /^https:\/\//.test(j.thumbnail_url) ? j.thumbnail_url : undefined, author: typeof j.author_name === 'string' ? j.author_name : undefined, title: typeof j.title === 'string' ? j.title : undefined } : null;
        META_CACHE.set(key, m);
        if (alive && m) setMeta(m);
      })
      .catch(() => { META_CACHE.set(key, null); })
      .finally(() => window.clearTimeout(t));
    return () => { alive = false; ctrl.abort(); window.clearTimeout(t); };
  }, [enabled, key, meta, provider, href]);
  return meta;
}

const CSS = `
@keyframes mbEq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
@keyframes mbPulse{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.9);opacity:0}}
@keyframes mbSheen{0%{transform:translateX(-120%)}60%,100%{transform:translateX(120%)}}
.mb-eq i{display:block;width:3px;height:14px;border-radius:2px;background:currentColor;transform-origin:bottom;animation:mbEq 1s ease-in-out infinite}
.mb-eq i:nth-child(2){animation-delay:.2s}.mb-eq i:nth-child(3){animation-delay:.4s}.mb-eq i:nth-child(4){animation-delay:.1s}
@media (prefers-reduced-motion:reduce){.mb-eq i,.mb-anim{animation:none!important}}
`;

/** Moldura fina e estática: borda em degradê na cor da marca + sombra com brilho suave. */
function Frame({ color, radius, pad, children }: { color: string; radius: string; pad: number; children: React.ReactNode }) {
  return (
    <figure
      className="relative isolate m-0 overflow-hidden"
      style={{
        borderRadius: radius,
        padding: pad,
        background: `linear-gradient(145deg, ${color}cc 0%, rgba(255,255,255,.16) 38%, rgba(255,255,255,.06) 62%, ${color}88 100%)`,
        boxShadow: `0 26px 50px -26px ${color}88, 0 16px 34px -18px rgba(0,0,0,.8)`,
      }}
    >
      <style>{CSS}</style>
      {children}
    </figure>
  );
}


/**
 * Spotify: iframe oficial completo, direto na página (sem capa, sem botão de play e sem "Abrir no Spotify").
 * Playlist, álbum, artista e podcast mostram a lista de faixas navegável; música e episódio, o player compacto.
 * Só carrega quando chega perto da tela, para a página continuar leve.
 */
function SpotifyPlayer({ embed, title, onInteract }: Pick<Props, 'embed' | 'title' | 'onInteract'>) {
  const { ref, near } = useNearViewport(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const counted = useRef(false);
  const interactRef = useRef(onInteract);
  interactRef.current = onInteract;
  const height = embed.height ?? 352;

  // Cliques dentro do iframe não chegam à página; o foco saindo da janela para o iframe conta como interação.
  useEffect(() => {
    if (!near) return;
    const onBlur = () => window.setTimeout(() => {
      if (!counted.current && document.activeElement === frameRef.current) { counted.current = true; interactRef.current?.(); }
    }, 0);
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, [near]);

  return (
    <div className="relative isolate overflow-hidden p-2 pt-0" style={{ borderRadius: 22, background: 'linear-gradient(160deg, #1ed760 0%, #1db954 55%, #148a3d 100%)', boxShadow: '0 20px 38px -22px rgba(29,185,84,0.85)' }}>
      {/* marca d'água e cabeçalho com o logo do Spotify */}
      <svg viewBox="0 0 24 24" fill="#000" aria-hidden="true" className="pointer-events-none absolute -right-5 -top-8 -z-10 h-32 w-32 opacity-[0.14]"><path d={BRAND_PATHS.spotify} /></svg>
      <div className="flex h-[52px] items-center gap-2.5 px-2.5 text-black">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-7 w-7 shrink-0"><path d={BRAND_PATHS.spotify} /></svg>
        <span className="text-[19px] font-extrabold tracking-[-0.03em]">Spotify</span>
      </div>
    <div ref={ref} className="overflow-hidden bg-[#121212]" style={{ borderRadius: 14, height }}>
      {near ? (
        <iframe
          ref={frameRef}
          title={`${title} — Spotify`}
          src={embed.src}
          width="100%"
          height={height}
          loading="lazy"
          allow={IFRAME_ALLOW}
          sandbox={IFRAME_SANDBOX}
          referrerPolicy="strict-origin-when-cross-origin"
          style={{ display: 'block', width: '100%', border: 0, colorScheme: 'normal' }}
        />
      ) : (
        <div className="h-full w-full animate-pulse bg-white/5" aria-hidden="true" />
      )}
    </div>
    </div>
  );
}

/**
 * Banner moderno de música/vídeo, com capa, autor e efeitos suaves:
 *  • YouTube/Vimeo: moldura fina, capa grande com play pulsante; toca ali mesmo.
 *  • Spotify: iframe oficial completo (SpotifyPlayer), sem botões extras.
 *  • Apple Music/SoundCloud/Deezer: cartão grande com a capa desfocada ao fundo, capa em destaque,
 *    equalizador animado e o player oficial embutido (carrega só perto da tela).
 * Na prévia do editor, YouTube/Vimeo e os cartões de áudio não carregam nada de terceiros; o Spotify carrega o iframe de verdade.
 */
export default function MediaBanner(props: Props) {
  if (props.embed.provider === 'spotify') return <SpotifyPlayer embed={props.embed} title={props.title} onInteract={props.onInteract} />;
  return <MediaBannerInner {...props} />;
}

function MediaBannerInner({ embed, title, href, cover, radius, preview = false, fontSize, onInteract }: Props) {
  const [playing, setPlaying] = useState(false);
  const ytList = embed.provider === 'youtube' && embed.kind === 'playlist' ? (embed.src.match(/[?&]list=([\w-]+)/)?.[1] ?? '') : '';
  const { ref, near } = useNearViewport(preview || (embed.facade && !ytList));
  const meta = useMeta(embed.provider, href, !preview && (embed.facade ? true : near));
  const glyphId = embed.provider;
  const poster = cover || meta?.thumb || embed.thumb;
  const r = radius === '9999px' || parseInt(radius, 10) < 28 ? '30px' : radius;
  const inner = `calc(${r} - 1.5px)`;
  const kind = embed.kind ? ` · ${embed.kind}` : '';
  const open = (e: React.MouseEvent) => { if (preview) { e.preventDefault(); return; } onInteract?.(); };

  const chip = (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold tracking-wide text-white backdrop-blur-md ring-1 ring-white/15">
      <span className="flex h-4 w-4 items-center justify-center rounded-full" style={{ background: embed.color }}><Glyph id={glyphId} size={10} fallback={!BRAND_PATHS[glyphId]} /></span>
      {embed.label}{kind}
    </span>
  );

  const openBtn = (
    <a
      href={preview ? undefined : href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      onClick={open}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-extrabold text-white shadow-lg transition hover:brightness-110 active:scale-95"
      style={{ background: embed.color, boxShadow: `0 8px 20px -8px ${embed.color}` }}
    >
      Abrir no {embed.label.replace(' Music', '')} <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  );

  /* ── Playlist do YouTube: player + prévia dos vídeos, tudo aqui dentro ── */
  if (ytList && !preview) {
    return (
      <div ref={ref}>
        {near
          ? <YouTubePlaylistPlayer listId={ytList} title={title} href={href} radius={r} inner={inner} fallbackSrc={embed.src} onInteract={onInteract} />
          : <div className="aspect-video w-full animate-pulse bg-white/5" style={{ borderRadius: r }} aria-hidden="true" />}
      </div>
    );
  }

  /* ── Vídeo (YouTube/Vimeo) ── */
  if (embed.facade) {
    return (
      <Frame color={embed.color} radius={r} pad={1.5}>
        <div className="relative overflow-hidden bg-[#0b0b10] text-white" style={{ borderRadius: inner }}>
          <div className="relative aspect-video w-full overflow-hidden">
            {playing && !preview ? (
              <iframe
                title={title}
                src={withAutoplay(embed.src)}
                className="absolute inset-0 h-full w-full border-0"
                allow={IFRAME_ALLOW}
                sandbox={IFRAME_SANDBOX}
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                onClick={() => { if (preview) return; setPlaying(true); onInteract?.(); }}
                aria-label={`${embed.verb} ${title} no ${embed.label}`}
                className="group absolute inset-0 block h-full w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
              >
                {poster ? (
                  <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-[900ms] ease-out group-hover:scale-[1.07]" loading="lazy" decoding="async" />
                ) : (
                  <span aria-hidden="true" className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${embed.color}, #0b0b10 85%)` }} />
                )}
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/20" />
                <span aria-hidden="true" className="absolute inset-0" style={{ boxShadow: 'inset 0 0 90px rgba(0,0,0,.55)' }} />
                <span aria-hidden="true" className="mb-anim pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent" style={{ animation: 'mbSheen 5s ease-in-out infinite' }} />
                <span className="absolute left-3.5 top-3.5">{chip}</span>
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <span aria-hidden="true" className="mb-anim absolute inset-0 rounded-full border border-white/50" style={{ animation: 'mbPulse 2.2s ease-out infinite' }} />
                  <span aria-hidden="true" className="relative flex h-[72px] w-[72px] items-center justify-center rounded-full border border-white/40 bg-white/20 shadow-2xl backdrop-blur-md transition duration-300 group-hover:scale-110 group-active:scale-95">
                    <Play className="ml-1 h-8 w-8 fill-white text-white" />
                  </span>
                </span>
                <span className="absolute inset-x-4 bottom-3.5 block">
                  <span className="line-clamp-2 block font-black leading-tight tracking-tight drop-shadow-lg" style={{ fontSize: fontSize(20) }}>{title}</span>
                  {meta?.author && <span className="mt-0.5 block truncate text-[12px] font-semibold text-white/75">{meta.author}</span>}
                </span>
              </button>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3" style={{ background: `linear-gradient(90deg, ${embed.color}26, transparent 70%)` }}>
            <span className="flex min-w-0 items-center gap-2 text-[12px] font-semibold text-white/65">
              <span className="mb-eq flex h-3.5 items-end gap-[3px]" style={{ color: embed.color }} aria-hidden="true"><i /><i /><i /><i /></span>
              <span className="truncate">{playing ? 'Reproduzindo aqui' : 'Toque em play para assistir aqui'}</span>
            </span>
            {openBtn}
          </div>
        </div>
      </Frame>
    );
  }

  /* ── Áudio (Spotify, Apple Music…): cartão "tocando agora" com a capa grande no centro ── */
  return <AudioCard embed={embed} title={title} href={href} poster={poster} meta={meta} r={r} inner={inner} chip={chip} preview={preview} fontSize={fontSize} onInteract={onInteract} />;
}

interface AudioProps {
  embed: EmbedInfo; title: string; href: string; poster?: string; meta: Meta | null; r: string; inner: string;
  chip: React.ReactNode; preview: boolean; fontSize: (n: number) => string; onInteract?: () => void;
}

function AudioCard({ embed, title, href, poster, meta, inner, r, chip, preview, fontSize, onInteract }: AudioProps) {
  const [open, setOpen] = useState(false);          // player oficial montado (depois do 1º toque)
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const onBtn = '#ffffff';

  const onPlay = () => {
    if (preview) return;
    onInteract?.();
    if (!open) { setOpen(true); setPlaying(true); return; }
    setPlaying(v => !v);
  };

  const share = async () => {
    if (preview) return;
    try {
      if (navigator.share) { await navigator.share({ title, url: href }); return; }
      await navigator.clipboard.writeText(href);
      setCopied(true); window.setTimeout(() => setCopied(false), 1800);
    } catch { /* cancelado */ }
  };

  const sub = meta?.author ? meta.author : `${embed.label}${embed.kind ? ` · ${embed.kind}` : ''}`;
  const circle = 'flex shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';

  return (
    <figure
      className="relative isolate m-0 overflow-hidden text-white"
      style={{
        borderRadius: r, padding: 1.5,
        background: `linear-gradient(145deg, ${embed.color}cc 0%, rgba(255,255,255,.16) 38%, rgba(255,255,255,.06) 62%, ${embed.color}88 100%)`,
        boxShadow: `0 26px 50px -26px ${embed.color}88, 0 16px 34px -18px rgba(0,0,0,.8)`,
      }}
    >
      <style>{CSS}</style>
      <div className="relative isolate overflow-hidden px-5 pb-5 pt-4" style={{ borderRadius: inner, background: '#0c0c10' }}>
        {poster && <img src={poster} alt="" aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full scale-150 object-cover opacity-50 blur-3xl saturate-150" loading="lazy" decoding="async" />}
        <span aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: `radial-gradient(120% 70% at 50% 0%, ${embed.color}55 0%, transparent 62%), linear-gradient(180deg, rgba(12,12,16,.2), rgba(12,12,16,.9) 78%)` }} />

        <div className="flex items-center justify-between">
          {chip}
          <span className="mb-eq flex h-3.5 items-end gap-[3px]" style={{ color: embed.color, opacity: playing ? 1 : 0.35 }} aria-hidden="true"><i /><i /><i /><i /></span>
        </div>

        {/* Capa grande, centralizada */}
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={onPlay}
            aria-label={playing ? `Pausar ${title}` : `Tocar ${title}`}
            className="group relative block w-[min(78%,300px)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            style={{ borderRadius: 28 }}
          >
            <span aria-hidden="true" className="absolute inset-3 rounded-[32px] blur-2xl transition-opacity duration-500" style={{ background: embed.color, opacity: playing ? 0.8 : 0.5 }} />
            <span className="relative block aspect-square w-full overflow-hidden rounded-[28px] shadow-[0_24px_50px_-16px_rgba(0,0,0,.9)] ring-1 ring-white/20 transition duration-500 group-hover:scale-[1.02]" style={{ transform: playing ? 'scale(1.03)' : undefined }}>
              {poster ? (
                <img src={poster} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
              ) : (
                <span className="flex h-full w-full items-center justify-center" style={{ background: `linear-gradient(145deg, ${embed.color}, #0c0c10 125%)` }}>
                  <Glyph id={embed.provider} size={96} fallback={!BRAND_PATHS[embed.provider]} />
                </span>
              )}
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-white/10" />
            </span>
          </button>
        </div>

        {/* Título e artista */}
        <div className="mt-5 text-center">
          <p className="line-clamp-2 font-black leading-tight tracking-tight" style={{ fontSize: fontSize(22) }}>{title}</p>
          <p className="mt-1 truncate text-[13.5px] font-semibold text-white/65">{sub}</p>
        </div>

        {/* Botões: compartilhar · play · abrir no app */}
        <div className="mt-5 flex items-center justify-center gap-5">
          <button type="button" onClick={share} aria-label={copied ? 'Link copiado' : 'Compartilhar'} className={`${circle} h-12 w-12`}>
            {copied ? <Check size={18} aria-hidden="true" /> : <Share2 size={18} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={onPlay}
            aria-label={playing ? `Pausar ${title}` : `Tocar ${title}`}
            className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full shadow-2xl transition active:scale-90 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{ background: embed.color, color: onBtn, boxShadow: `0 14px 30px -10px ${embed.color}` }}
          >
            {!playing && <span aria-hidden="true" className="mb-anim absolute inset-0 rounded-full" style={{ boxShadow: `0 0 0 0 ${embed.color}`, animation: 'mbPulse 2.4s ease-out infinite', background: `${embed.color}55` }} />}
            {playing ? <Pause className="relative h-8 w-8 fill-current" aria-hidden="true" /> : <Play className="relative ml-1 h-8 w-8 fill-current" aria-hidden="true" />}
          </button>
          <a
            href={preview ? undefined : href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            onClick={e => { if (preview) { e.preventDefault(); return; } onInteract?.(); }}
            aria-label={`Abrir no ${embed.label}`}
            className={`${circle} h-12 w-12`}
          >
            <ArrowUpRight size={19} aria-hidden="true" />
          </a>
        </div>
        <p className="mt-3 text-center text-[11.5px] font-semibold text-white/45">
          {preview ? `Aqui aparece o player do ${embed.label}` : playing ? `Tocando agora no ${embed.label}` : open ? 'Toque em ▶ para ouvir' : 'Toque em ▶ para ouvir sem sair da página'}
        </p>

        {/* Player oficial (aparece depois do 1º toque) */}
        {open && !preview && (
          <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-white/10">
            <iframe
              title={`${title} — ${embed.label}`}
              src={embed.src}
              width="100%"
              height={embed.height ?? 352}
              className="block w-full border-0"
              allow={IFRAME_ALLOW}
              sandbox={IFRAME_SANDBOX}
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        )}
      </div>
    </figure>
  );
}
