import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight, Camera, Check, ChevronLeft, ChevronRight, Clock, Eye, Globe, Heart,
  MapPin, MessageCircle, Navigation, Newspaper, Phone, Play, Share2, Sparkles, Star,
} from 'lucide-react';

interface Props {
  whatsapp: string;
}

/* ───────────────────────── Visuais (mockups em CSS, leves, sem imagens) ───────────────────────── */

function GoogleVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[300px] md:max-w-[360px]">
      <div className="overflow-hidden rounded-[32px] bg-white text-[#1d1d1f] shadow-[0_40px_90px_-30px_rgba(47,107,255,0.65)]">
        <div className="relative h-28 bg-gradient-to-br from-[#2F6BFF] via-[#4F8BFF] to-[#7aa7ff]">
          <div className="absolute inset-0 opacity-30 [background:radial-gradient(circle_at_20%_20%,#fff,transparent_40%)]" />
          <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#2F6BFF]">
            <Check size={12} /> Perfil verificado
          </span>
        </div>
        <div className="px-5 pb-5">
          <div className="-mt-7 flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white bg-[#232326] text-lg font-black text-white shadow">S</div>
          <h3 className="mt-3 text-xl font-bold tracking-tight">Sua Empresa</h3>
          <div className="mt-1 flex items-center gap-1.5 text-sm">
            <span className="font-bold">5,0</span>
            <span className="flex text-[#fbbc04]">{[0, 1, 2, 3, 4].map(i => <Star key={i} size={14} fill="currentColor" />)}</span>
            <span className="text-[#6e6e73]">avaliações no Google</span>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-[#6e6e73]">
            <Clock size={13} /> <span className="font-semibold text-[#188038]">Aberto agora</span> · Fecha às 19h
          </p>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {[
              { i: <Phone size={16} />, l: 'Ligar' },
              { i: <Navigation size={16} />, l: 'Rota' },
              { i: <Globe size={16} />, l: 'Site' },
              { i: <Share2 size={16} />, l: 'Enviar' },
            ].map(a => (
              <div key={a.l} className="flex flex-col items-center gap-1 rounded-2xl bg-[#eef3ff] py-2.5 text-[#2F6BFF]">
                {a.i}
                <span className="text-[11px] font-semibold">{a.l}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2">
            {['Horários e feriados', 'Fotos e vídeos', 'Serviços e produtos', 'Posts e novidades'].map(t => (
              <div key={t} className="flex items-center gap-2 text-[13px] font-medium">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0071e3] text-white"><Check size={12} /></span>
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MapVisual() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[300px] md:max-w-[360px] overflow-hidden rounded-[32px] border border-white/10 bg-[#1b2b54] shadow-[0_40px_90px_-30px_rgba(47,107,255,0.6)]">
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id="svc-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="rgba(79,139,255,0.12)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="400" height="400" fill="url(#svc-grid)" />
        <path d="M-10 300 C 90 250, 140 330, 220 250 S 360 180, 420 210" fill="none" stroke="rgba(79,139,255,0.55)" strokeWidth="10" strokeLinecap="round" />
        <path d="M60 -10 C 90 90, 40 150, 120 220 S 190 330, 170 420" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="8" strokeLinecap="round" />
        <path d="M-10 120 L 420 90" stroke="rgba(255,255,255,0.1)" strokeWidth="6" />
        <rect x="250" y="40" width="70" height="46" rx="10" fill="rgba(47,107,255,0.16)" />
        <rect x="300" y="290" width="64" height="58" rx="10" fill="rgba(47,107,255,0.16)" />
        <rect x="40" y="300" width="60" height="50" rx="10" fill="rgba(255,255,255,0.06)" />
      </svg>
      <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2">
        <span className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-[#2F6BFF]/30" />
        <span className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2F6BFF]/25" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#2F6BFF] text-white shadow-[0_0_30px_rgba(47,107,255,0.9)]">
          <MapPin size={22} />
        </div>
      </div>
      <div className="absolute left-4 top-4 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md">Visão 360°</div>
      <div className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-2xl bg-white/95 p-3 text-[#1d1d1f] shadow-xl">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2F6BFF] text-white"><Navigation size={20} /></div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">Sua loja no mapa</p>
          <p className="truncate text-xs text-[#6e6e73]">Entrada, fachada e ambiente por dentro</p>
        </div>
        <span className="ml-auto rounded-full bg-[#eef3ff] px-2.5 py-1 text-[11px] font-bold text-[#2F6BFF]">Rota</span>
      </div>
    </div>
  );
}

function PhotoVisual() {
  const tiles: { l: string; c: string; span: string }[] = [
    { l: 'Fachada', c: 'from-[#2F6BFF] to-[#1b3fb0]', span: 'col-span-2 row-span-2' },
    { l: 'Produtos', c: 'from-[#7aa7ff] to-[#2F6BFF]', span: '' },
    { l: 'Equipe', c: 'from-[#1e293b] to-[#475569]', span: '' },
    { l: 'Ambiente', c: 'from-[#4F8BFF] to-[#0f2a6b]', span: '' },
    { l: 'Detalhes', c: 'from-[#ff5a4d] to-[#a3170c]', span: '' },
    { l: 'Interior', c: 'from-[#1f2b48] to-[#2F6BFF]', span: 'col-span-2' },
  ];
  return (
    <div className="relative mx-auto w-full max-w-[300px] md:max-w-[360px]">
      <div className="grid grid-cols-3 grid-rows-4 gap-2.5">
        {tiles.map((t, i) => (
          <motion.div
            key={t.l}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.06 * i, duration: 0.45 }}
            className={`relative min-h-[84px] overflow-hidden rounded-3xl bg-gradient-to-br ${t.c} ${t.span}`}
          >
            <div className="absolute inset-0 opacity-25 [background:radial-gradient(circle_at_30%_20%,#fff,transparent_55%)]" />
            <Camera size={18} className="absolute right-3 top-3 text-white/80" />
            <span className="absolute bottom-3 left-3 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">{t.l}</span>
          </motion.div>
        ))}
      </div>
      <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-xs font-bold text-[#2F6BFF] shadow-xl">
        Fotos profissionais da sua loja
      </div>
    </div>
  );
}

function VideoVisual() {
  return (
    <div className="relative mx-auto w-[250px] sm:w-[270px]">
      <div className="relative aspect-[9/16] overflow-hidden rounded-[38px] border-[6px] border-[#1c1c1e] bg-gradient-to-b from-[#2F6BFF] via-[#1b3fb0] to-[#172350] shadow-[0_40px_90px_-30px_rgba(47,107,255,0.7)]">
        <div className="absolute inset-0 opacity-30 [background:radial-gradient(circle_at_50%_30%,#fff,transparent_55%)]" />
        <div className="absolute left-1/2 top-2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-[#2F6BFF] shadow-2xl">
            <Play size={26} fill="currentColor" className="ml-1" />
          </span>
        </div>
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 flex-col items-center gap-4 text-white">
          <Heart size={20} /><MessageCircle size={20} /><Share2 size={20} />
        </div>
        <div className="absolute inset-x-4 bottom-4">
          <p className="text-sm font-bold text-white">Tour pela loja</p>
          <p className="text-[11px] text-white/70">Vídeo curto, vertical e pronto para divulgar</p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/25">
            <motion.div className="h-full rounded-full bg-white" initial={{ width: '8%' }} animate={{ width: '72%' }} transition={{ duration: 2.4, ease: 'easeOut' }} />
          </div>
        </div>
      </div>
      <span className="absolute -left-6 top-10 hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#2F6BFF] shadow-xl sm:flex"><Eye size={13} /> Reels e Shorts</span>
    </div>
  );
}

function MediaVisual() {
  const posts = [
    { t: 'Novidade', d: 'Chegou coleção nova', c: 'from-[#2F6BFF] to-[#1b3fb0]', r: '-rotate-6', y: 'translate-y-0' },
    { t: 'Promoção', d: 'Só até domingo', c: 'from-[#ff5a4d] to-[#a3170c]', r: 'rotate-0', y: '-translate-y-3' },
    { t: 'Evento', d: 'Sábado às 15h', c: 'from-[#1f2b48] to-[#2F6BFF]', r: 'rotate-6', y: 'translate-y-1' },
  ];
  return (
    <div className="relative mx-auto flex w-full max-w-[300px] md:max-w-[360px] items-center justify-center py-6">
      <div className="grid w-full grid-cols-3 gap-3">
        {posts.map((p, i) => (
          <motion.div
            key={p.t}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * i, duration: 0.5 }}
            className={`${p.r} ${p.y}`}
          >
            <div className={`aspect-[3/4] rounded-3xl bg-gradient-to-br ${p.c} p-3 shadow-2xl`}>
              <Newspaper size={16} className="text-white/80" />
              <div className="mt-[55%]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">{p.t}</p>
                <p className="mt-0.5 text-sm font-bold leading-tight text-white">{p.d}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      <span className="absolute -top-1 right-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#2F6BFF] shadow-xl"><Sparkles size={12} /> Sempre atualizado</span>
    </div>
  );
}

/* ───────────────────────── Slides ───────────────────────── */

interface Slide {
  id: string;
  tab: string;
  eyebrow: string;
  title: string;
  text: string;
  points: string[];
  visual: ReactNode;
}

const SLIDES: Slide[] = [
  {
    id: 'google',
    tab: 'Google Meu Negócio',
    eyebrow: 'Google Meu Negócio',
    title: 'Seu perfil no Google, completo e sempre em dia.',
    text: 'Cuidamos da atualização do seu perfil para quem pesquisa o seu negócio encontrar tudo certo: horários, serviços, contatos, fotos e novidades.',
    points: ['Horários, endereço e contatos corretos', 'Descrição, serviços e categorias bem preenchidos', 'Respostas e atualizações com frequência'],
    visual: <GoogleVisual />,
  },
  {
    id: 'mapa',
    tab: 'Mapeamento da loja',
    eyebrow: 'Mapeamento de loja',
    title: 'Sua loja no mapa, da rua até o balcão.',
    text: 'Mapeamos o seu espaço para o cliente se localizar antes de chegar e conhecer o ambiente por dentro, com imagens em 360°.',
    points: ['Localização e rota conferidas no mapa', 'Imagens em 360° da fachada e do interior', 'Mais confiança antes da primeira visita'],
    visual: <MapVisual />,
  },
  {
    id: 'fotos',
    tab: 'Fotos',
    eyebrow: 'Fotos profissionais',
    title: 'Fotos que fazem o cliente querer entrar.',
    text: 'Registramos fachada, ambiente, produtos e equipe com enquadramento e iluminação cuidados, e publicamos no seu perfil.',
    points: ['Fachada, interior, produtos e equipe', 'Edição e tratamento das imagens', 'Publicação organizada no Google'],
    visual: <PhotoVisual />,
  },
  {
    id: 'videos',
    tab: 'Vídeos',
    eyebrow: 'Vídeos',
    title: 'Vídeos curtos que mostram o seu negócio em ação.',
    text: 'Gravamos e editamos vídeos verticais, prontos para o Google, Instagram e WhatsApp, com a cara da sua marca.',
    points: ['Tour pela loja e apresentação de produtos', 'Formato vertical para Reels e Shorts', 'Edição com a identidade do seu negócio'],
    visual: <VideoVisual />,
  },
  {
    id: 'midias',
    tab: 'Mídias e posts',
    eyebrow: 'Mídias e postagens',
    title: 'Novidades e promoções chegando a quem procura.',
    text: 'Criamos artes e postagens para novidades, promoções e eventos, mantendo o seu perfil sempre vivo e fácil de acompanhar.',
    points: ['Artes para novidades, ofertas e eventos', 'Calendário simples de publicações', 'Tudo alinhado com o seu visual'],
    visual: <MediaVisual />,
  },
];

const AUTOPLAY_SECONDS = 8;

export default function ServicosSection({ whatsapp }: Props) {
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { amount: 0.35 });
  const [[index, dir], setPage] = useState<[number, number]>([0, 0]);
  const [hover, setHover] = useState(false);
  const playing = inView && !hover && !reduce;

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });
  const glowY = useTransform(scrollYProgress, [0, 1], [-60, 80]);
  const glowY2 = useTransform(scrollYProgress, [0, 1], [60, -80]);

  const go = useCallback((next: number, d?: number) => {
    setPage(([cur]) => {
      const n = (next + SLIDES.length) % SLIDES.length;
      return [n, d ?? (n >= cur ? 1 : -1)];
    });
  }, []);
  const next = useCallback(() => setPage(([cur]) => [(cur + 1) % SLIDES.length, 1]), []);
  const prev = useCallback(() => setPage(([cur]) => [(cur - 1 + SLIDES.length) % SLIDES.length, -1]), []);

  const slide = SLIDES[index];
  const wa = `https://wa.me/${whatsapp}?text=${encodeURIComponent('Olá! Quero saber mais sobre o serviço de atualização do Google Meu Negócio, mapeamento de loja, fotos e vídeos para o meu negócio.')}`;

  return (
    <section
      id="servicos"
      ref={sectionRef}
      data-nofx
      className="acc-blue on-light relative overflow-hidden bg-gradient-to-b from-white to-[#f5f8ff] py-12 text-[#0f1b3d] md:py-16"
    >
      <motion.div style={{ y: reduce ? 0 : glowY }} className="pointer-events-none absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-[#2F6BFF]/12 blur-[120px]" />
      <motion.div style={{ y: reduce ? 0 : glowY2 }} className="pointer-events-none absolute -right-40 bottom-0 h-[460px] w-[460px] rounded-full bg-[#4F8BFF]/12 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-5 md:px-6">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto mb-6 max-w-2xl text-center md:mb-8"
        >
          <p className="mb-3 inline-flex rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0071e3] shadow-sm ring-1 ring-black/5">Serviços AirNext</p>
          <h2 className="text-[clamp(1.6rem,5.6vw,2.6rem)] font-bold leading-[1.1] tracking-[-0.03em]">Sua loja bem encontrada, bem vista e bem lembrada.</h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#5b6788]">
            Google, mapa, fotos, vídeos e posts do seu negócio, que cuidamos por você.
          </p>
        </motion.div>

        {/* Abas com progresso */}
        <div role="tablist" aria-label="Serviços" className="mb-6 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] md:mb-8 md:justify-center [&::-webkit-scrollbar]:hidden">
          {SLIDES.map((s, i) => {
            const active = i === index;
            return (
              <button
                key={s.id}
                role="tab"
                aria-selected={active}
                onClick={() => go(i)}
                className={`relative shrink-0 overflow-hidden rounded-full border px-4 py-2.5 text-[13px] font-semibold transition md:px-5 ${
                  active ? 'border-[#0071e3] bg-[#0071e3] text-white shadow-[0_10px_24px_-10px_rgba(0,113,227,0.9)]' : 'border-black/5 bg-white text-[#0f1b3d] hover:bg-[#eef3ff]'
                }`}
              >
                {s.tab}
                {active && (
                  <span
                    key={`${index}-${playing ? 'p' : 's'}`}
                    onAnimationEnd={next}
                    className="svc-progress absolute inset-x-0 bottom-0 h-[3px] origin-left bg-white/70"
                    style={{ animationDuration: `${AUTOPLAY_SECONDS}s`, animationPlayState: playing ? 'running' : 'paused' }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Palco do slide */}
        <div
          className="relative"
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
        >
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={slide.id}
              custom={dir}
              initial={reduce ? false : { opacity: 0, x: dir >= 0 ? 80 : -80 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: dir >= 0 ? -80 : 80 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              drag={reduce ? false : 'x'}
              dragDirectionLock
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70) next();
                else if (info.offset.x > 70) prev();
              }}
              className="grid touch-pan-y items-center gap-6 rounded-[32px] border border-white bg-white p-5 shadow-[0_40px_80px_-40px_rgba(0,60,160,0.4)] ring-1 ring-black/5 sm:p-8 lg:grid-cols-2 lg:gap-12"
            >
              <div className="order-2 text-center lg:order-1 lg:text-left">
                <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-[#0071e3]">{slide.eyebrow}</p>
                <h3 className="text-2xl font-bold leading-[1.12] tracking-tight md:text-4xl">{slide.title}</h3>
                <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-[#5b6788] lg:mx-0">{slide.text}</p>
                <ul className="mx-auto mt-4 hidden max-w-xl space-y-2.5 text-left sm:block lg:mx-0">
                  {slide.points.map(p => (
                    <li key={p} className="flex items-start gap-3 text-[15px] text-[#0f1b3d]">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0071e3] text-white"><Check size={12} /></span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="order-1 lg:order-2">{slide.visual}</div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Controles + CTA */}
        <div className="mt-8 flex flex-col items-center gap-5 md:mt-10">
          <div className="flex items-center gap-4">
            <button onClick={prev} aria-label="Slide anterior" className="flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-[#0f1b3d] transition hover:bg-[#eef3ff] active:scale-95"><ChevronLeft size={20} /></button>
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {SLIDES.map((s, i) => (
                <span key={s.id} className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-[#0071e3]' : 'w-1.5 bg-[#0071e3]/25'}`} />
              ))}
            </div>
            <button onClick={next} aria-label="Próximo slide" className="flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-[#0f1b3d] transition hover:bg-[#eef3ff] active:scale-95"><ChevronRight size={20} /></button>
          </div>
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-gradient-to-r from-[#0066ff] to-[#00a2ff] px-8 text-[15px] font-bold text-white shadow-[0_14px_40px_-12px_rgba(0,102,255,0.8)] transition hover:bg-[#4F8BFF] active:scale-95"
            >
              <MessageCircle size={18} /> Quero esse serviço
            </a>
            <Link to="/contato" className="inline-flex min-h-[52px] items-center gap-2 rounded-full border border-black/10 bg-white px-7 text-[15px] font-semibold text-[#0f1b3d] transition hover:bg-[#eef3ff]">
              Falar com a equipe <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
