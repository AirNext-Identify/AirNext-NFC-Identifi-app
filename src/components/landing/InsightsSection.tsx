import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import {
  BarChart3, ChevronLeft, ChevronRight, Clock, Eye, Globe2, MousePointerClick, Smartphone, Sparkles, Users,
} from 'lucide-react';
import CadastroCta from './CadastroCta';

/**
 * Estatísticas: carrossel clicável com um painel ilustrativo que flutua em 3D
 * (inclina com o mouse/dedo). Os números são apenas exemplo.
 */

const KPIS = [
  { label: 'Visitas', value: '12.480', delta: '+18%', icon: Eye },
  { label: 'Únicos', value: '8.214', delta: '+11%', icon: Users },
  { label: 'Cliques', value: '3.906', delta: '+24%', icon: MousePointerClick },
];
const BUTTONS = [
  { label: 'Chamar no WhatsApp', value: 1482, pct: 100 },
  { label: 'Instagram', value: 964, pct: 65 },
  { label: 'Como chegar', value: 733, pct: 49 },
  { label: 'Ver cardápio', value: 512, pct: 35 },
];
const COUNTRIES = [
  { label: 'Brasil', pct: 82 },
  { label: 'Portugal', pct: 9 },
  { label: 'Estados Unidos', pct: 5 },
  { label: 'Outros', pct: 4 },
];
const HOURS = [12, 18, 26, 34, 48, 62, 78, 100, 84, 66, 52, 40];
const LINE = 'M0,96 C28,90 48,70 76,74 C104,78 120,44 150,48 C180,52 196,26 226,30 C256,34 272,12 300,8';
const AREA = `${LINE} L300,120 L0,120 Z`;

const SLIDES = [
  { id: 'visitas', tab: 'Visitas', icon: Eye, title: 'Quem visita seu perfil', text: 'Visitas, visitantes únicos e cliques dos últimos 30 dias.' },
  { id: 'botoes', tab: 'Botões', icon: MousePointerClick, title: 'O que mais é clicado', text: 'O desempenho de cada botão, para escolher o próximo destaque.' },
  { id: 'origem', tab: 'Origem', icon: Globe2, title: 'De onde vêm e em quê', text: 'Países, origens e aparelhos de quem abre o seu link.' },
  { id: 'horarios', tab: 'Horários', icon: Clock, title: 'Quando chamam mais', text: 'Os horários de pico, de 30 dias até todo o histórico.' },
] as const;

function SlideBody({ id, reduce }: { id: (typeof SLIDES)[number]['id']; reduce: boolean }) {
  if (id === 'visitas') {
    return (
      <div>
        <div className="grid grid-cols-3 gap-2">
          {KPIS.map(({ label, value, delta, icon: Icon }) => (
            <div key={label} className="rounded-2xl bg-[#f1f5fd] p-3">
              <Icon size={13} className="text-[#2f5bff]" aria-hidden="true" />
              <p className="mt-1.5 text-[19px] font-bold tracking-tight text-[#0f1b3d] sm:text-[22px]">{value}</p>
              <p className="text-[10.5px] text-[#5b6788]">{label}</p>
              <p className="mt-0.5 text-[10.5px] font-bold text-[#2f5bff]">{delta}</p>
            </div>
          ))}
        </div>
        <div className="mt-2.5 rounded-2xl bg-[#f1f5fd] p-3">
          <p className="mb-1 text-[11px] font-semibold text-[#5b6788]">Visitas por dia</p>
          <svg viewBox="0 0 300 120" className="h-auto w-full" aria-hidden="true">
            <defs>
              <linearGradient id="insA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2f5bff" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#2f5bff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={AREA} fill="url(#insA)" />
            <motion.path d={LINE} fill="none" stroke="#2f5bff" strokeWidth="3" strokeLinecap="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, ease: 'easeInOut' }} />
          </svg>
        </div>
      </div>
    );
  }
  if (id === 'botoes') {
    return (
      <ul className="space-y-3.5 rounded-2xl bg-[#f1f5fd] p-4">
        {BUTTONS.map((b, i) => (
          <li key={b.label}>
            <div className="mb-1 flex justify-between text-[13px] text-[#0f1b3d]">
              <span className="font-medium">{b.label}</span>
              <span className="font-bold tabular-nums">{b.value.toLocaleString('pt-BR')}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#dbe4fb]">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-[#2f5bff] to-[#7aa2ff]" initial={reduce ? false : { width: 0 }} animate={{ width: `${b.pct}%` }} transition={{ duration: 0.8, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }} />
            </div>
          </li>
        ))}
      </ul>
    );
  }
  if (id === 'origem') {
    return (
      <div className="grid gap-2.5 sm:grid-cols-[1.2fr_1fr]">
        <ul className="space-y-3 rounded-2xl bg-[#f1f5fd] p-4">
          {COUNTRIES.map((c, i) => (
            <li key={c.label}>
              <div className="mb-1 flex justify-between text-[12.5px] text-[#0f1b3d]"><span>{c.label}</span><b>{c.pct}%</b></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#dbe4fb]">
                <motion.div className="h-full rounded-full bg-[#2f5bff]" initial={reduce ? false : { width: 0 }} animate={{ width: `${c.pct}%` }} transition={{ duration: 0.8, delay: i * 0.08 }} />
              </div>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3 rounded-2xl bg-[#0f1b3d] p-4 text-white sm:flex-col sm:items-start sm:justify-center">
          <Smartphone size={20} className="text-[#7aa2ff]" aria-hidden="true" />
          <div>
            <p className="text-3xl font-bold leading-none">78%</p>
            <p className="mt-1 text-[12px] text-white/65">acessam pelo celular</p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-[#f1f5fd] p-4">
      <div className="flex h-[132px] items-end gap-1.5">
        {HOURS.map((h, i) => (
          <motion.span key={i} className={`flex-1 rounded-t-md ${h === 100 ? 'bg-[#2f5bff]' : 'bg-[#b9c9f7]'}`} initial={reduce ? false : { height: 0 }} animate={{ height: `${h}%` }} transition={{ duration: 0.7, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }} />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10.5px] text-[#5b6788]"><span>8h</span><span>14h</span><span>20h</span></div>
    </div>
  );
}

export default function InsightsSection() {
  const reduce = !!useReducedMotion();
  const [[index, dir], setPage] = useState<[number, number]>([0, 0]);
  const stageRef = useRef<HTMLDivElement>(null);

  const go = useCallback((n: number) => setPage(([cur]) => { const m = (n + SLIDES.length) % SLIDES.length; return [m, m >= cur ? 1 : -1]; }), []);
  const slide = SLIDES[index];

  // inclinação 3D com o ponteiro
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 140, damping: 18 });
  const rotX = useSpring(useTransform(my, [-0.5, 0.5], [8, -8]), { stiffness: 140, damping: 18 });
  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType === 'touch') return;
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return;
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => { mx.set(0); my.set(0); };

  return (
    <section id="estatisticas" className="relative overflow-hidden bg-[#eef3ff] py-14 text-[#0f1b3d] md:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-0 h-[360px] w-[360px] rounded-full bg-[#2f5bff]/15 blur-[110px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 h-[320px] w-[320px] rounded-full bg-[#7aa2ff]/25 blur-[110px]" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        {/* texto + abas */}
        <div className="text-center lg:text-left">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#2f5bff] shadow-sm">
            <Sparkles size={12} aria-hidden="true" /> Estatísticas
          </p>
          <h2 className="text-[clamp(1.7rem,6vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em]">
            Veja quem visita e <span className="text-[#2f5bff]">onde cada um clica.</span>
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#5b6788] lg:mx-0">
            Dados claros para escolher o próximo destaque.
          </p>

          <div role="tablist" aria-label="Estatísticas" className="mt-6 flex flex-wrap justify-center gap-2 lg:justify-start">
            {SLIDES.map((s, i) => {
              const Icon = s.icon;
              const active = i === index;
              return (
                <button
                  key={s.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => go(i)}
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition active:scale-95 ${active ? 'bg-[#2f5bff] text-white shadow-[0_10px_24px_-10px_rgba(47,91,255,0.9)]' : 'bg-white text-[#0f1b3d] hover:bg-[#f6f8ff]'}`}
                >
                  <Icon size={14} aria-hidden="true" /> {s.tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* palco 3D */}
        <div className="mx-auto w-full max-w-[460px]">
          <div ref={stageRef} onPointerMove={onMove} onPointerLeave={onLeave} className="relative px-2 py-4" style={{ perspective: 1100 }}>
            <motion.div style={{ rotateX: reduce ? 0 : rotX, rotateY: reduce ? 0 : rotY, transformStyle: 'preserve-3d' }} className="relative">
              <motion.div
                animate={reduce ? undefined : { y: [0, -8, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <motion.div
                  drag={reduce ? false : 'x'}
                  dragDirectionLock
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.2}
                  onDragEnd={(_, i) => { if (i.offset.x < -60) go(index + 1); else if (i.offset.x > 60) go(index - 1); }}
                  className="touch-pan-y rounded-[28px] border border-white bg-white p-4 shadow-[0_40px_80px_-30px_rgba(47,91,255,0.55),0_12px_24px_-12px_rgba(15,27,61,0.18)] sm:p-5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="text-[15px] font-bold leading-tight">{slide.title}</p>
                      <p className="mt-0.5 text-[12px] leading-snug text-[#5b6788]">{slide.text}</p>
                    </div>
                    <span className="ml-2 shrink-0 rounded-full bg-[#eef3ff] px-2.5 py-1 text-[10.5px] font-bold text-[#2f5bff]">30 dias</span>
                  </div>
                  <div className="min-h-[210px]">
                    <AnimatePresence mode="wait" initial={false} custom={dir}>
                      <motion.div
                        key={slide.id}
                        initial={reduce ? false : { opacity: 0, x: dir >= 0 ? 36 : -36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={reduce ? undefined : { opacity: 0, x: dir >= 0 ? -36 : 36 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <SlideBody id={slide.id} reduce={reduce} />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </motion.div>
              </motion.div>

              {/* cartões flutuando à frente */}
              <motion.div
                aria-hidden="true"
                style={{ translateZ: 60 }}
                animate={reduce ? undefined : { y: [0, 6, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-1 -top-3 flex items-center gap-1.5 rounded-2xl bg-[#0f1b3d] px-3 py-2 text-[12px] font-semibold text-white shadow-xl sm:-right-4"
              >
                <BarChart3 size={14} className="text-[#7aa2ff]" /> +24% cliques
              </motion.div>
              <motion.div
                aria-hidden="true"
                style={{ translateZ: 80 }}
                animate={reduce ? undefined : { y: [0, -6, 0] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
                className="absolute -bottom-3 -left-1 flex items-center gap-1.5 rounded-2xl bg-white px-3 py-2 text-[12px] font-semibold shadow-xl ring-1 ring-black/5 sm:-left-4"
              >
                <Smartphone size={14} className="text-[#2f5bff]" /> 78% pelo celular
              </motion.div>
            </motion.div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-4">
            <button onClick={() => go(index - 1)} aria-label="Anterior" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0f1b3d] shadow-sm transition hover:bg-[#f6f8ff] active:scale-90"><ChevronLeft size={18} /></button>
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {SLIDES.map((s, i) => <span key={s.id} className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-[#2f5bff]' : 'w-1.5 bg-[#2f5bff]/25'}`} />)}
            </div>
            <button onClick={() => go(index + 1)} aria-label="Próximo" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0f1b3d] shadow-sm transition hover:bg-[#f6f8ff] active:scale-90"><ChevronRight size={18} /></button>
          </div>
          <p className="mt-3 text-center text-[11px] text-[#5b6788]/80">Painel ilustrativo, com dados de exemplo.</p>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-6xl px-5 sm:px-6">
        <CadastroCta label="Cadastre-se grátis" tone={'light'} />
      </div>
    </section>
  );
}
