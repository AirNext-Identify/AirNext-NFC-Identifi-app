import { motion, useReducedMotion } from 'framer-motion';
import { BarChart3, Globe2, Clock, Smartphone, MousePointerClick, Users, Eye, Sparkles } from 'lucide-react';

/**
 * "Veja quantos visitam e onde cada um clica": explica as estatísticas do perfil
 * com um painel ilustrativo (SVG + CSS) ao lado. Os números do painel são apenas exemplo.
 */

const KPIS = [
  { label: 'Visitas', value: '12.480', delta: '+18%', icon: Eye },
  { label: 'Visitantes únicos', value: '8.214', delta: '+11%', icon: Users },
  { label: 'Cliques', value: '3.906', delta: '+24%', icon: MousePointerClick },
];

const BUTTONS = [
  { label: 'Chamar no WhatsApp', value: 1482, pct: 100 },
  { label: 'Instagram', value: 964, pct: 65 },
  { label: 'Como chegar', value: 733, pct: 49 },
  { label: 'Ver cardápio', value: 512, pct: 35 },
];

const BASIC = ['Últimos 30 dias', 'Total de visitas', 'Total de cliques'];
const ADVANCED = [
  { icon: Globe2, label: 'Origens e países' },
  { icon: Smartphone, label: 'Aparelhos' },
  { icon: Clock, label: 'Horários' },
  { icon: BarChart3, label: 'Até 365 dias ou todo o histórico' },
];

const AREA = 'M0,150 C40,140 70,110 110,118 C150,126 175,70 220,78 C262,86 285,40 330,48 C370,56 395,22 440,18 L440,190 L0,190 Z';
const LINE = 'M0,150 C40,140 70,110 110,118 C150,126 175,70 220,78 C262,86 285,40 330,48 C370,56 395,22 440,18';

export default function InsightsSection() {
  const reduce = useReducedMotion();

  return (
    <section id="estatisticas" className="relative overflow-hidden bg-[#172438] py-20 text-white md:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-10 h-[480px] w-[480px] rounded-full bg-[#0B5FA5]/30 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 bottom-0 h-[420px] w-[420px] rounded-full bg-[#4DB5FF]/20 blur-[120px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        {/* Texto */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="eyebrow mb-4 flex items-center gap-2 text-[#4DB5FF]">
            <Sparkles size={14} aria-hidden="true" /> Estatísticas
          </p>
          <h2 className="h2-apple">
            Veja quantos visitam e <span className="text-[#4DB5FF]">onde cada um clica.</span>
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/70">
            Veja visitas, visitantes únicos, cliques e o desempenho de cada botão. Use o que aprende para escolher o próximo destaque.
          </p>

          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-sm">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4DB5FF]/15 text-[#4DB5FF]">
                <BarChart3 size={20} aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold">Visão rápida</h3>
              <ul className="mt-3 space-y-2 text-[15px] text-white/70">
                {BASIC.map(t => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4DB5FF]" /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-[#4DB5FF]/30 bg-gradient-to-b from-[#4DB5FF]/10 to-white/[0.03] p-6 backdrop-blur-sm">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4DB5FF] text-[#041320]">
                <Globe2 size={20} aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold">Visão completa</h3>
              <ul className="mt-3 space-y-2 text-[15px] text-white/75">
                {ADVANCED.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-2">
                    <Icon size={15} className="shrink-0 text-[#4DB5FF]" aria-hidden="true" /> {label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>

        {/* Painel ilustrativo */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 40, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
          role="img"
          aria-label="Painel de estatísticas com visitas, visitantes únicos, cliques e desempenho por botão (exemplo ilustrativo)"
        >
          <div className="rounded-[32px] border border-white/10 bg-[#1b2b42]/90 p-4 shadow-[0_50px_120px_-40px_rgba(11,95,165,0.7)] backdrop-blur md:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/70">Últimos 30 dias</span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 md:gap-3">
              {KPIS.map(({ label, value, delta, icon: Icon }) => (
                <div key={label} className="rounded-2xl bg-white/[0.05] p-3 md:p-4">
                  <Icon size={14} className="text-[#4DB5FF]" aria-hidden="true" />
                  <p className="mt-2 text-lg font-bold tracking-tight md:text-2xl">{value}</p>
                  <p className="text-[10px] leading-tight text-white/55 md:text-xs">{label}</p>
                  <p className="mt-1 text-[10px] font-semibold text-emerald-400 md:text-xs">{delta}</p>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-2xl bg-white/[0.05] p-4">
              <p className="mb-2 text-xs font-semibold text-white/70">Visitas por dia</p>
              <svg viewBox="0 0 440 190" className="h-auto w-full" aria-hidden="true">
                <defs>
                  <linearGradient id="insFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4DB5FF" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#4DB5FF" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[40, 90, 140].map(y => (
                  <line key={y} x1="0" x2="440" y1={y} y2={y} stroke="white" strokeOpacity="0.07" />
                ))}
                <motion.path
                  d={AREA}
                  fill="url(#insFill)"
                  initial={reduce ? false : { opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, delay: 0.5 }}
                />
                <motion.path
                  d={LINE}
                  fill="none"
                  stroke="#4DB5FF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.6, ease: 'easeInOut' }}
                />
              </svg>
            </div>

            <div className="mt-3 rounded-2xl bg-white/[0.05] p-4">
              <p className="mb-3 text-xs font-semibold text-white/70">Desempenho de cada botão</p>
              <ul className="space-y-3">
                {BUTTONS.map((b, i) => (
                  <li key={b.label}>
                    <div className="mb-1 flex justify-between text-[13px]">
                      <span className="text-white/85">{b.label}</span>
                      <span className="font-semibold tabular-nums">{b.value.toLocaleString('pt-BR')}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-[#0B5FA5] to-[#4DB5FF]"
                        initial={reduce ? false : { width: 0 }}
                        whileInView={{ width: `${b.pct}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1, delay: 0.3 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <motion.div
            animate={reduce ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-3 top-1/3 hidden items-center gap-2 rounded-2xl border border-white/15 bg-[#1f3149]/95 px-4 py-3 text-sm shadow-2xl backdrop-blur md:flex"
          >
            <Smartphone size={16} className="text-[#4DB5FF]" aria-hidden="true" />
            <span><b>78%</b> pelo celular</span>
          </motion.div>
          <p className="mt-3 text-center text-xs text-white/40">Painel ilustrativo, com dados de exemplo.</p>
        </motion.div>
      </div>
    </section>
  );
}
