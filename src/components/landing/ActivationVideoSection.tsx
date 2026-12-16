import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';

import ativarVideo from '../../assets/airnext/ativar-airnext.mp4';
import ativarPoster from '../../assets/airnext/ativar-airnext-poster-v.jpg';
import CadastroCta from './CadastroCta';

interface Props { isDark: boolean }

/** Etapas do vídeo (legendas gravadas nele) e o segundo em que cada uma começa. */
const STEPS = [
  { at: 0, title: 'Aproxime o celular', text: 'Encoste no produto AirNext ou escaneie o QR Code.' },
  { at: 6, title: 'Digite o código', text: 'No painel, toque em Ativar produto e informe o código.' },
  { at: 12, title: 'Escolha a categoria', text: 'Aguarde a validação e diga se o perfil é pessoal, de negócio ou pet.' },
  { at: 18, title: 'Gere o perfil', text: 'Preencha os dados, revise e toque em Gerar perfil.' },
  { at: 24, title: 'Pronto para usar', text: 'Quem aproximar o celular ou escanear o QR Code abre o seu perfil.' },
];

/**
 * Vídeo "Como ativar" na landing. O celular toca sem som e em loop quando entra na tela,
 * pausa quando sai (economiza bateria e dados) e a lista de etapas acompanha o tempo do vídeo.
 * Tocar em uma etapa leva o vídeo até ela.
 */
export default function ActivationVideoSection({ isDark }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  // Toca só enquanto está visível (e se o visitante não pediu menos movimento).
  useEffect(() => {
    const el = wrap.current, v = video.current;
    if (!el || !v || reduced || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => { /* o navegador pode bloquear; o botão de play continua disponível */ });
      else v.pause();
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  const onTime = () => {
    const v = video.current; if (!v || !v.duration) return;
    setProgress(v.currentTime / v.duration);
    let idx = 0;
    STEPS.forEach((s, i) => { if (v.currentTime >= s.at) idx = i; });
    setStep(idx);
  };

  const toggle = () => {
    const v = video.current; if (!v) return;
    if (v.paused) v.play().catch(() => undefined); else v.pause();
  };
  const toggleSound = () => {
    const v = video.current; if (!v) return;
    v.muted = !v.muted; setMuted(v.muted);
  };
  const seek = (t: number) => {
    const v = video.current; if (!v) return;
    v.currentTime = t; v.play().catch(() => undefined);
  };

  const ink = isDark ? 'text-white' : 'text-[#14161a]';
  const sub = isDark ? 'text-zinc-400' : 'text-zinc-600';

  return (
    <section
      id="como-ativar"
      className={`overflow-hidden py-16 transition-colors duration-500 md:py-24 ${isDark ? 'bg-[#1d1d1f] text-white' : 'bg-white text-[#14161a]'}`}
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-6 lg:grid-cols-[1fr_auto] lg:gap-20">
        {/* Texto + etapas */}
        <div className="order-2 lg:order-1">
          <h2 className="max-w-lg text-[clamp(1.8rem,5.4vw,3rem)] font-bold leading-[1.06] tracking-[-0.035em]">
            Do toque ao perfil publicado em menos de um minuto.
          </h2>
          <p className={`mt-4 max-w-md text-[15px] leading-relaxed md:text-base ${sub}`}>
            Veja na prática como ativar seu produto AirNext. Sem instalar app, sem cadastro demorado.
          </p>

          <ol className="mt-8 space-y-1.5">
            {STEPS.map((s, i) => {
              const on = i === step;
              return (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => seek(s.at)}
                    aria-current={on ? 'step' : undefined}
                    className={`group relative flex w-full items-start gap-4 rounded-2xl px-4 py-3.5 text-left transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3] ${
                      on ? (isDark ? 'bg-white/[0.08]' : 'bg-[#f3f4f7]') : (isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-[#f8f8fa]')
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums transition-colors duration-300 ${
                        on ? 'bg-[#0071e3] text-white' : isDark ? 'bg-white/10 text-zinc-400' : 'bg-zinc-200 text-zinc-600'
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-[16px] font-semibold leading-snug ${on ? ink : sub}`}>{s.title}</span>
                      <span
                        className={`grid transition-all duration-300 ${on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                        aria-hidden={!on}
                      >
                        <span className={`overflow-hidden text-[14px] leading-relaxed ${sub}`}>
                          <span className="block pt-1">{s.text}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/ativar"
              className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#14161a] px-6 text-[15px] font-semibold text-white transition active:scale-[0.97] hover:bg-black"
              style={isDark ? { background: '#fff', color: '#14161a' } : undefined}
            >
              Ativar meu produto
            </Link>
            <Link
              to="/suporte"
              className={`inline-flex min-h-[48px] items-center justify-center rounded-full px-5 text-[15px] font-semibold transition hover:underline ${ink}`}
            >
              Mais tutoriais
            </Link>
          </div>
        </div>

        {/* Celular */}
        <div ref={wrap} className="order-1 mx-auto lg:order-2">
          <div className="relative">
            {/* brilho atrás do aparelho, sem animação */}
            <div
              aria-hidden="true"
              className="absolute -inset-10 -z-10 rounded-full opacity-70 blur-3xl"
              style={{ background: isDark ? 'radial-gradient(closest-side, rgba(0,113,227,0.22), transparent)' : 'radial-gradient(closest-side, rgba(0,113,227,0.14), transparent)' }}
            />
            <div className="relative w-[236px] rounded-[44px] bg-[#0b0b0d] p-[9px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.55),0_0_0_1.5px_rgba(255,255,255,0.12)_inset] sm:w-[272px] md:w-[300px]">
              <div className="relative aspect-[720/1560] overflow-hidden rounded-[36px] bg-black">
                <video
                  ref={video}
                  src={ativarVideo}
                  poster={ativarPoster}
                  muted
                  loop
                  playsInline
                  preload="none"
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onTimeUpdate={onTime}
                  onClick={toggle}
                  aria-label="Vídeo mostrando como ativar um produto AirNext"
                  className="absolute inset-0 h-full w-full cursor-pointer object-cover"
                />
                {/* ilha dinâmica */}
                <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-2.5 h-[22px] w-[74px] -translate-x-1/2 rounded-full bg-black" />

                {/* controles */}
                <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-10">
                  <button
                    type="button"
                    onClick={toggle}
                    aria-label={playing ? 'Pausar vídeo' : 'Reproduzir vídeo'}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition active:scale-90"
                  >
                    {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="translate-x-px" />}
                  </button>
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label="Progresso do vídeo">
                    <div className="h-full rounded-full bg-white" style={{ width: `${progress * 100}%` }} />
                  </div>
                  <button
                    type="button"
                    onClick={toggleSound}
                    aria-label={muted ? 'Ativar som' : 'Desativar som'}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition active:scale-90"
                  >
                    {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-6xl px-5 sm:px-6">
        <CadastroCta label="Cadastre-se grátis" tone={isDark ? 'dark' : 'light'} />
      </div>
    </section>
  );
}
