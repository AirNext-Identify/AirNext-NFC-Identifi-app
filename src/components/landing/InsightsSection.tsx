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
    <section id="estatisticas" className="relative overflow-hidden bg-gradient-to-b from-white to-[#eef5ff] py-16 text-[#1d1d1f] sm:py-20 md:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-10 h-[420px] w-[420px] rounded-full bg-[#2997ff]/20 blur-[110px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 bottom-0 h-[380px] w-[380px] rounded-full bg-[#0071e3]/10 blur-[110px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        {/* Texto */}
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="mb-4 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#0071e3]">
            <Sparkles size={14} aria-hidden="true" /> Estatísticas
          </p>
          <h2 className="text-[1.75rem] font-extrabold leading-[1.1] tracking-tight sm:text-4xl md:text-5xl">
            Veja quantos visitam e <span className="text-[#0071e3]">onde cada um clica.</span>
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#6e6e73] sm:text-lg">
            Veja visitas, visitantes únicos, cliques e o desempenho de cada botão. Use o que aprende para escolher o próximo destaque.
          </p>

          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-black/[0.06] sm:p-6">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3]">
                <BarChart3 size={20} aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold">Visão rápida</h3>
              <ul className="mt-3 space-y-2 text-[15px] text-[#515154]">
                {BASIC.map(t => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0071e3]" /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl bg-gradient-to-b from-[#e8f2ff] to-white p-5 shadow-sm ring-1 ring-[#0071e3]/25 sm:p-6">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0071e3] text-white">
                <Globe2 size={20} aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold">Visão completa</h3>
              <ul className="mt-3 space-y-2 text-[15px] text-[#515154]">
                {ADVANCED.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-2">
                    <Icon size={15} className="shrink-0 text-[#0071e3]" aria-hidden="true" /> {label}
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
          <div className="rounded-[28px] bg-white p-4 shadow-[0_40px_100px_-40px_rgba(0,113,227,0.45)] ring-1 ring-black/[0.06] sm:rounded-[32px] md:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-black/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-black/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-black/15" />
              </div>
              <span className="rounded-full bg-[#f5f5f7] px-3 py-1 text-[11px] font-semibold text-[#6e6e73]">Últimos 30 dias</span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 md:gap-3">
              {KPIS.map(({ label, value, delta, icon: Icon }) => (
                <div key={label} className="min-w-0 rounded-2xl bg-[#f5f8fd] p-3 md:p-4">
                  <Icon size={14} className="text-[#0071e3]" aria-hidden="true" />
                  <p className="mt-2 truncate text-base font-bold tracking-tight sm:text-lg md:text-2xl">{value}</p>
                  <p className="text-[10px] leading-tight text-[#6e6e73] md:text-xs">{label}</p>
                  <p className="mt-1 text-[10px] font-semibold text-emerald-600 md:text-xs">{delta}</p>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-2xl bg-[#f5f8fd] p-4">
              <p className="mb-2 text-xs font-semibold text-[#6e6e73]">Visitas por dia</p>
              <svg viewBox="0 0 440 190" className="h-auto w-full" aria-hidden="true">
                <defs>
                  <linearGradient id="insFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2997ff" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#2997ff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[40, 90, 140].map(y => (
                  <line key={y} x1="0" x2="440" y1={y} y2={y} stroke="#0071e3" strokeOpacity="0.12" />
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
                  stroke="#0071e3"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.6, ease: 'easeInOut' }}
                />
              </svg>
            </div>

            <div className="mt-3 rounded-2xl bg-[#f5f8fd] p-4">
              <p className="mb-3 text-xs font-semibold text-[#6e6e73]">Desempenho de cada botão</p>
              <ul className="space-y-3">
                {BUTTONS.map((b, i) => (
                  <li key={b.label}>
                    <div className="mb-1 flex justify-between text-[13px]">
                      <span className="truncate pr-2 text-[#1d1d1f]">{b.label}</span>
                      <span className="font-semibold tabular-nums">{b.value.toLocaleString('pt-BR')}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#dbe9fb]">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-[#0071e3] to-[#2997ff]"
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
            className="absolute -left-4 top-1/3 hidden items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm shadow-xl ring-1 ring-black/[0.06] xl:flex"
          >
            <Smartphone size={16} className="text-[#0071e3]" aria-hidden="true" />
            <span><b>78%</b> pelo celular</span>
          </motion.div>
          <p className="mt-3 text-center text-xs text-[#86868b]">Painel ilustrativo, com dados de exemplo.</p>
        </motion.div>
      </div>
    </section>
  );
}
