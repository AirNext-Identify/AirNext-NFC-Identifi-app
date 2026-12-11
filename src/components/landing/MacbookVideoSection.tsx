import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Maximize, Pause, Play, Volume2, VolumeX } from 'lucide-react';

import painelVideo from '../../assets/airnext/painel-airnext.mp4';
import painelPoster from '../../assets/airnext/painel-airnext-poster.jpg';

interface Props { isDark: boolean }

/** Capítulos do tour pelo painel e o segundo em que cada um começa no vídeo. */
export const PAINEL_CHAPTERS = [
  { at: 0, label: 'Visão geral' },
  { at: 13, label: 'Início' },
  { at: 26, label: 'Ativar produto' },
  { at: 39, label: 'Meus perfis' },
  { at: 52, label: 'Editar perfil' },
  { at: 65, label: 'Planos' },
  { at: 78, label: 'Minha conta' },
  { at: 91, label: 'Suporte' },
  { at: 104, label: 'Compartilhar' },
  { at: 117, label: 'Estatísticas' },
];

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Moldura de MacBook em CSS puro (sem imagem), com o vídeo na tela. */
export function MacbookPlayer({ className = '', isDark = false }: { className?: string; isDark?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(130);

  const chapter = PAINEL_CHAPTERS.reduce((acc, c, i) => (time >= c.at ? i : acc), 0);

  const toggle = () => {
    const v = video.current; if (!v) return;
    if (v.paused) v.play().catch(() => undefined); else v.pause();
  };
  const seek = (t: number) => {
    const v = video.current; if (!v) return;
    v.currentTime = t; v.play().catch(() => undefined);
  };
  const onBar = (e: React.MouseEvent<HTMLDivElement>) => {
    const v = video.current; if (!v || !v.duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    v.currentTime = ((e.clientX - r.left) / r.width) * v.duration;
  };
  const fullscreen = () => {
    const el = screen.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => undefined);
    else if (v?.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone
  };

  // Pausa se o visitante rolar a página para longe do vídeo.
  useEffect(() => {
    const el = screen.current, v = video.current;
    if (!el || !v || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting && !document.fullscreenElement) v.pause(); }, { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className={className}>
      {/* Tampa */}
      <div className="relative mx-auto w-full rounded-t-[18px] bg-[#1a1a1d] p-[2.2%] pb-0 shadow-[0_0_0_1.5px_rgba(255,255,255,0.14)_inset,0_50px_90px_-40px_rgba(0,0,0,0.6)] sm:rounded-t-[26px]">
        <div ref={screen} className="group relative aspect-video overflow-hidden rounded-t-[8px] bg-black sm:rounded-t-[12px]">
          <video
            ref={video}
            src={painelVideo}
            poster={painelPoster}
            playsInline
            preload="none"
            onPlay={() => { setPlaying(true); setStarted(true); }}
            onPause={() => setPlaying(false)}
            onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={e => setDuration(e.currentTarget.duration || 130)}
            onClick={toggle}
            aria-label="Vídeo: tour pelo painel AirNext"
            className="absolute inset-0 h-full w-full cursor-pointer bg-black object-contain"
          />
          {/* câmera */}
          <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 z-10 h-[2.2%] min-h-[5px] w-[9%] -translate-x-1/2 rounded-b-[6px] bg-[#1a1a1d]" />

          {!started && (
            <button
              type="button"
              onClick={toggle}
              aria-label="Assistir ao tour pelo painel"
              className="absolute inset-0 flex items-center justify-center bg-black/25 transition hover:bg-black/15"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#14161a] shadow-[0_18px_40px_-10px_rgba(0,0,0,0.6)] transition group-hover:scale-105 sm:h-20 sm:w-20">
                <Play className="ml-1 h-7 w-7 sm:h-8 sm:w-8" fill="currentColor" />
              </span>
            </button>
          )}

          {started && (
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/75 to-transparent px-3 pb-2 pt-10 text-white opacity-100 transition-opacity sm:px-4 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
              <button type="button" onClick={toggle} aria-label={playing ? 'Pausar' : 'Reproduzir'} className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-90">
                {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="translate-x-px" />}
              </button>
              <span className="w-[84px] shrink-0 text-[12px] tabular-nums text-white/85">{fmt(time)} / {fmt(duration)}</span>
              <div onClick={onBar} role="progressbar" aria-label="Progresso do vídeo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((time / duration) * 100)} className="flex h-6 flex-1 cursor-pointer items-center">
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white" style={{ width: `${(time / duration) * 100}%` }} /></div>
              </div>
              <button type="button" onClick={() => { const v = video.current; if (v) { v.muted = !v.muted; setMuted(v.muted); } }} aria-label={muted ? 'Ativar som' : 'Desativar som'} className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-90">
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <button type="button" onClick={fullscreen} aria-label="Tela cheia" className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-90"><Maximize size={17} /></button>
            </div>
          )}
        </div>
      </div>

      {/* Base */}
      <div aria-hidden="true" className="relative -mx-[6%] h-[10px] w-[112%] rounded-b-[18px] bg-gradient-to-b from-[#d9dadf] via-[#c3c4ca] to-[#9c9da4] shadow-[0_22px_30px_-18px_rgba(0,0,0,0.55)] sm:h-[14px]">
        <span className="absolute left-1/2 top-0 h-[5px] w-[16%] -translate-x-1/2 rounded-b-[8px] bg-[#8d8e95] sm:h-[6px]" />
      </div>

      {/* Capítulos */}
      <ul className="mt-6 flex snap-x gap-2 overflow-x-auto pb-2 [scrollbar-width:none] sm:flex-wrap sm:justify-center [&::-webkit-scrollbar]:hidden" aria-label="Capítulos do vídeo">
        {PAINEL_CHAPTERS.map((c, i) => (
          <li key={c.label} className="snap-start">
            <button
              type="button"
              onClick={() => seek(c.at)}
              aria-current={i === chapter && started ? 'true' : undefined}
              className={`min-h-[40px] whitespace-nowrap rounded-full px-4 text-[13px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3] ${
                i === chapter && started
                  ? (isDark ? 'bg-white text-[#14161a]' : 'bg-[#14161a] text-white')
                  : (isDark ? 'bg-white/10 text-zinc-300 hover:bg-white/15' : 'bg-black/[0.06] text-zinc-700 hover:bg-black/10')
              }`}
            >
              {c.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Seção da landing: tour de 2 minutos pelo painel, dentro de um MacBook. */
export default function MacbookVideoSection({ isDark }: Props) {
  return (
    <section
      id="painel-em-video"
      className={`overflow-hidden py-16 transition-colors duration-500 md:py-24 ${isDark ? 'bg-[#232326] text-white' : 'bg-[#f5f5f7] text-[#14161a]'}`}
    >
      <div className="mx-auto max-w-5xl px-5 text-center sm:px-6">
        <h2 className="mx-auto max-w-2xl text-[clamp(1.8rem,5.4vw,3rem)] font-bold leading-[1.06] tracking-[-0.035em]">
          Conheça o painel por dentro, em 2 minutos.
        </h2>
        <p className={`mx-auto mt-4 max-w-xl text-[15px] leading-relaxed md:text-base ${isDark ? 'text-zinc-400' : 'text-zinc-600'}`}>
          Perfis, planos, estatísticas e suporte num só lugar. Escolha um capítulo para pular direto para o que importa.
        </p>

        <div className="mx-auto mt-10 max-w-[860px] px-3 md:mt-14">
          <MacbookPlayer isDark={isDark} />
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/comecar" className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#0071e3] px-6 text-[15px] font-semibold text-white transition hover:bg-[#c8182a] active:scale-[0.97]">
            Criar meu perfil grátis
          </Link>
          <Link to="/suporte?video=painel" className={`inline-flex min-h-[48px] items-center justify-center rounded-full px-5 text-[15px] font-semibold hover:underline ${isDark ? 'text-white' : 'text-[#14161a]'}`}>
            Ver na página de suporte
          </Link>
        </div>
      </div>
    </section>
  );
}
