import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import AppleCarousel from './AppleCarousel';
import { PET_STEP_IMGS } from '../../lib/productImages';
import {
  AlertTriangle, Check, ChevronDown, ChevronLeft, ChevronRight, Droplets, Heart, MapPin, MessageCircle,
  Nfc, PawPrint, Phone, QrCode, ShieldCheck, Smartphone, Stethoscope, Syringe, X, Zap,
} from 'lucide-react';

interface Props {
  whatsapp: string;
  image: string;
  onBuy: () => void;
}

const ACCENT = '#A855F7';

/* ───────────────────────── Mockups de celular (ilustrativos, feitos em código) ───────────────────────── */
type Variant = 'profile' | 'sos' | 'health' | 'scan';

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-[216px] h-[388px] lg:w-[250px] lg:h-[450px] rounded-[34px] border-[6px] border-zinc-800 bg-zinc-800 overflow-hidden shadow-md ring-1 ring-white/10">
      <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-16 h-4 rounded-full bg-black z-20" />
      <div className="absolute inset-0 pt-7">{children}</div>
    </div>
  );
}

function Row({ icon, title, sub }: { icon: React.ReactNode; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2.5">
      <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${ACCENT}26`, color: ACCENT }}>{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-white leading-tight">{title}</p>
        <p className="text-[10px] text-gray-400 leading-tight mt-0.5">{sub}</p>
      </div>
    </div>
  );
}

function PetHeader() {
  return (
    <div className="flex items-center gap-3 px-4 pb-3">
      <span className="w-12 h-12 rounded-full flex items-center justify-center text-white" style={{ background: ACCENT }}><PawPrint size={22} /></span>
      <div>
        <p className="text-sm font-bold text-white leading-tight">Nome do pet</p>
        <p className="text-[10px] text-gray-400">Raça · idade (exemplo)</p>
      </div>
    </div>
  );
}

function PhoneMock({ variant }: { variant: Variant }) {
  if (variant === 'scan') {
    return (
      <PhoneFrame>
        <div className="h-full flex flex-col items-center justify-center gap-5 px-5 text-center">
          <div className="relative w-28 h-28 flex items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full border border-[#A855F7]/40" style={{ animationDuration: '2.4s' }} />
            <span className="absolute inset-3 rounded-full border border-[#A855F7]/50" />
            <span className="w-16 h-16 rounded-full flex items-center justify-center text-white" style={{ background: ACCENT }}><PawPrint size={28} /></span>
          </div>
          <Nfc size={26} className="text-white/80" />
          <p className="text-sm font-semibold text-white leading-snug">Aproxime o celular da tag na coleira</p>
          <p className="text-[10px] text-gray-400">Sem app. Sem bateria. Funciona em qualquer celular com NFC ou câmera.</p>
        </div>
      </PhoneFrame>
    );
  }
  if (variant === 'sos') {
    return (
      <PhoneFrame>
        <div className="mx-3 rounded-2xl p-3 bg-red-600 shadow-lg shadow-red-900/50">
          <div className="flex items-center gap-2.5">
            <span className="relative w-9 h-9 rounded-full bg-white/15 ring-1 ring-white/30 flex items-center justify-center text-white">
              <span className="absolute inset-0 rounded-full bg-white/30" style={{ animationDuration: '1.8s' }} />
              <AlertTriangle size={17} className="relative" />
            </span>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wide text-white leading-tight">Pet desaparecido</p>
              <p className="text-[9.5px] text-white/90 leading-tight mt-0.5">Ajude a reunir este pet com o tutor</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3">
            <span className="rounded-lg bg-white text-red-700 text-[10px] font-bold py-2 flex items-center justify-center gap-1"><Phone size={11} /> Ligar</span>
            <span className="rounded-lg bg-[#25d366] text-white text-[10px] font-bold py-2 flex items-center justify-center gap-1"><MessageCircle size={11} /> WhatsApp</span>
          </div>
        </div>
        <div className="mt-3"><PetHeader /></div>
        <div className="px-3 space-y-2">
          <Row icon={<Phone size={14} />} title="Contato do tutor" sub="Disponível com um toque" />
          <Row icon={<MapPin size={14} />} title="Região de moradia" sub="Para facilitar o retorno" />
        </div>
      </PhoneFrame>
    );
  }
  if (variant === 'health') {
    return (
      <PhoneFrame>
        <PetHeader />
        <div className="px-3 space-y-2">
          <Row icon={<Syringe size={14} />} title="Vacinas" sub="Carteira de vacinação" />
          <Row icon={<Heart size={14} />} title="Alergias e cuidados" sub="Informações para quem socorre" />
          <Row icon={<Stethoscope size={14} />} title="Veterinário" sub="Contato direto da clínica" />
          <Row icon={<Phone size={14} />} title="Contato de emergência" sub="Tutor e pessoa de confiança" />
        </div>
      </PhoneFrame>
    );
  }
  return (
    <PhoneFrame>
      <PetHeader />
      <div className="px-3 space-y-2">
        <Row icon={<Phone size={14} />} title="Falar com o tutor" sub="Ligação ou WhatsApp" />
        <Row icon={<Stethoscope size={14} />} title="Veterinário" sub="Dados de saúde do pet" />
        <Row icon={<ShieldCheck size={14} />} title="Perfil seguro" sub="Você controla o que aparece" />
      </div>
      <p className="absolute bottom-3 inset-x-0 text-center text-[9px] text-gray-500">Perfil digital AirNext Pet</p>
    </PhoneFrame>
  );
}

/* ───────────────────────── Conteúdo ───────────────────────── */
const CHAPTERS: { n: string; eyebrow: string; title: string; text: string; variant: Variant }[] = [
  {
    n: '01',
    eyebrow: 'A nova era',
    title: 'Plaquinha gravada é coisa do passado.',
    text: 'A coleira inteligente AirNext Pet tem chip NFC e QR Code. Quem encontrar o seu pet aproxima o celular e vê o perfil completo na hora — sem baixar app, sem cadastro, sem complicação.',
    variant: 'profile',
  },
  {
    n: '02',
    eyebrow: 'Modo SOS',
    title: 'Pet desaparecido? Ative o alerta em segundos.',
    text: 'Com o Modo SOS ligado, o perfil do seu pet ganha um aviso de destaque, "Pet desaparecido", com botões para ligar ou chamar você no WhatsApp. Quem encontrou sabe exatamente o que fazer.',
    variant: 'sos',
  },
  {
    n: '03',
    eyebrow: 'Informação que ajuda',
    title: 'Saúde, contatos e veterinário em um só lugar.',
    text: 'Contatos de emergência, dados de saúde e do veterinário ficam no perfil, e você decide o que mostrar. Em um imprevisto, cada segundo conta, e a informação certa chega a quem precisa.',
    variant: 'health',
  },
  {
    n: '04',
    eyebrow: 'Feita para a rotina',
    title: 'Sem bateria. À prova d’água. Sem app.',
    text: 'Acabamento em resina, resistência IP68 (submersível) e argola para prender na coleira. O chip NFC não usa bateria e o QR Code funciona como segunda via em qualquer celular.',
    variant: 'scan',
  },
];

const OLD = [
  'Plaquinha com espaço para poucas letras',
  'Telefone desatualizado quando você troca de número',
  'Nenhuma informação de saúde',
  'Sem aviso quando o pet desaparece',
];
const NEW = [
  'Perfil digital completo, aberto com um toque',
  'Você atualiza os contatos quando quiser, sem trocar a tag',
  'Dados de saúde e veterinário no perfil',
  'Modo SOS com destaque de "Pet desaparecido"',
];

const STEPS = [
  { icon: PawPrint, title: 'Monte o perfil', text: 'Cadastre os dados do pet, os contatos e o que você quer mostrar.' },
  { icon: ShieldCheck, title: 'Prenda na coleira', text: 'Use a argola para fixar a tag. É resistente à água e não precisa de bateria.' },
  { icon: Smartphone, title: 'Quem achar, aproxima', text: 'Pelo NFC ou pelo QR Code, qualquer pessoa abre o perfil e fala com você.' },
];

/* ───────────────────────── Seção 1 — Abertura em ilhas ───────────────────────── */
const ISLAND = 'relative h-full overflow-hidden rounded-[30px] border border-white/10 bg-white/[0.055] backdrop-blur-xl shadow-[0_30px_80px_-35px_rgba(124,58,237,0.65)] sm:rounded-[36px]';

/** Ilha com entrada suave e leve flutuação (desligada com prefers-reduced-motion). */
function Island({ children, className = '', delay = 0, float = 0 }: {
  children: React.ReactNode; className?: string; delay?: number; float?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 40, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.75, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      <motion.div
        className="h-full"
        animate={reduce || !float ? undefined : { y: [0, -float, 0] }}
        transition={{ duration: 5 + delay * 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/** Pílula estilo "Dynamic Island" que muda de estado sozinha: tag → perfil → SOS. */
const DYN = [
  { icon: Nfc, label: 'Tag detectada', w: 190, color: ACCENT },
  { icon: PawPrint, label: 'Perfil do pet aberto', w: 244, color: '#E879F9' },
  { icon: AlertTriangle, label: 'Modo SOS ativado', w: 226, color: '#FF4D5E' },
];

function DynamicIsland() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % DYN.length), 2600);
    return () => clearInterval(t);
  }, [reduce]);
  const s = DYN[i];
  return (
    <div className="flex justify-center" aria-live="polite">
      <motion.div
        animate={{ width: s.w }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="relative flex h-12 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-black px-4 shadow-[0_20px_60px_-20px_rgba(168,85,247,0.8)]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ duration: 0.28 }}
            className="flex items-center gap-2.5 whitespace-nowrap text-[13px] font-semibold text-white"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: `${s.color}2e`, color: s.color }}>
              <s.icon size={15} />
            </span>
            {s.label}
          </motion.span>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function PetHeroIslands({ image, whatsapp, onBuy }: Props) {
  const reduce = useReducedMotion();
  const msg = encodeURIComponent('Olá! Quero saber mais sobre a coleira inteligente AirNext Pet.');
  return (
    <div id="coleira-pet" className="relative overflow-hidden bg-[#201634] pb-16 pt-28 text-white sm:pb-24 sm:pt-32">
      {/* Brilhos e grade de fundo */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-[#7C3AED]/35 blur-[140px]" />
        <div className="absolute -right-32 top-1/3 h-[480px] w-[480px] rounded-full bg-[#D946EF]/25 blur-[140px]" />
        <div className="absolute bottom-0 left-1/3 h-[360px] w-[360px] rounded-full bg-[#4F46E5]/25 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.10) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage: 'radial-gradient(ellipse at 50% 35%, black 25%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 50% 35%, black 25%, transparent 75%)',
          }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mb-5 sm:mb-7"
        >
          <DynamicIsland />
        </motion.div>

        <div className="grid gap-3 sm:gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Coluna esquerda: título + ilhas menores */}
          <div className="flex flex-col gap-3 sm:gap-4 lg:col-span-7 lg:gap-5">
            <Island delay={0.05}>
              <div className={`${ISLAND} p-6 sm:p-9 lg:p-11`}>
                <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#A855F7]/30 blur-[90px]" aria-hidden="true" />
                <p className="relative mb-5 inline-flex items-center gap-2 rounded-full border border-[#A855F7]/40 bg-[#A855F7]/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D5FF]">
                  <PawPrint size={13} /> AirNext Pet · Coleira inteligente
                </p>
                <h2 className="relative text-[clamp(2.1rem,7.4vw,4.4rem)] font-bold leading-[1.02] tracking-[-0.035em]">
                  A nova era da{' '}
                  <span className="bg-gradient-to-r from-[#A78BFA] via-[#E879F9] to-[#F472B6] bg-clip-text text-transparent">identificação digital</span>{' '}
                  para pets.
                </h2>
                <p className="relative mt-6 max-w-[34ch] text-[clamp(1.1rem,4.4vw,1.6rem)] font-medium leading-snug text-gray-200 sm:max-w-xl">
                  Um toque na coleira e quem encontrou seu pet já sabe como falar com você.
                  <span className="mt-3 flex items-center gap-2.5 font-semibold text-white">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF3B4E] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider shadow-[0_8px_24px_-8px_rgba(255,59,78,0.9)]">
                      <AlertTriangle size={12} /> SOS
                    </span>
                    Com Modo SOS para emergências.
                  </span>
                </p>
                <div className="relative mt-8 flex flex-wrap items-center gap-3">
                  <button
                    onClick={onBuy}
                    className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#D946EF] px-7 text-[16px] font-semibold text-white shadow-[0_18px_50px_-14px_rgba(217,70,239,0.85)] transition hover:brightness-110 active:scale-95"
                  >
                    Quero a minha <ChevronRight size={18} />
                  </button>
                  <a
                    href={`https://wa.me/${whatsapp}?text=${msg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[52px] items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 text-[16px] font-semibold text-white transition hover:bg-white/10 active:scale-95"
                  >
                    <MessageCircle size={17} /> Falar no WhatsApp
                  </a>
                </div>
              </div>
            </Island>

            <div className="grid gap-3 sm:grid-cols-5 sm:gap-4 lg:gap-5">
              {/* Ilha SOS */}
              <Island delay={0.15} float={6} className="sm:col-span-3">
                <div className="relative h-full overflow-hidden rounded-[30px] bg-gradient-to-br from-[#FF3B4E] via-[#E11D48] to-[#9F1239] p-5 shadow-[0_30px_80px_-30px_rgba(255,59,78,0.85)] sm:rounded-[36px] sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/40">
                      {!reduce && <span className="absolute inset-0 animate-ping rounded-full bg-white/30" style={{ animationDuration: '2s' }} />}
                      <AlertTriangle size={20} className="relative" />
                    </span>
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-[0.18em] text-white/80">Modo SOS</p>
                      <p className="text-lg font-bold leading-tight">Pet desaparecido</p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <span className="flex items-center justify-center gap-1.5 rounded-2xl bg-white py-2.5 text-[13px] font-bold text-[#BE123C]"><Phone size={14} /> Ligar</span>
                    <span className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#25d366] py-2.5 text-[13px] font-bold text-white"><MessageCircle size={14} /> WhatsApp</span>
                  </div>
                </div>
              </Island>

              {/* Ilha de diferenciais */}
              <Island delay={0.25} float={8} className="sm:col-span-2">
                <div className={`${ISLAND} flex flex-col justify-center gap-3 p-5 sm:p-6`}>
                  {[
                    { icon: Zap, t: 'Sem bateria' },
                    { icon: Droplets, t: 'IP68 · à prova d’água' },
                    { icon: ShieldCheck, t: 'Funciona sem app' },
                  ].map(({ icon: Icon, t }) => (
                    <p key={t} className="flex items-center gap-2.5 text-[14px] font-semibold text-gray-100">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#A855F7]/20 text-[#D8B4FE]"><Icon size={16} /></span>
                      {t}
                    </p>
                  ))}
                </div>
              </Island>
            </div>
          </div>

          {/* Coluna direita: ilha da foto */}
          <Island delay={0.2} float={10} className="lg:col-span-5">
            <div className="h-full rounded-[34px] bg-gradient-to-br from-[#8B5CF6] via-[#D946EF] to-[#4F46E5] p-[1.5px] shadow-[0_40px_100px_-30px_rgba(168,85,247,0.8)] sm:rounded-[40px]">
              <div className="relative h-full min-h-[380px] overflow-hidden rounded-[33px] bg-[#2b1e48] sm:min-h-[460px] sm:rounded-[39px] lg:min-h-[560px]">
                <img
                  src={image}
                  alt="Pet com a coleira inteligente AirNext Pet"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#201634]/85 via-transparent to-[#201634]/20" aria-hidden="true" />

                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3.5 py-2 text-[12px] font-semibold text-white backdrop-blur-md">
                  <Nfc size={14} style={{ color: ACCENT }} /> NFC + QR Code
                </span>

                <div className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-[24px] border border-white/15 bg-black/55 p-3.5 backdrop-blur-xl">
                  <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#D946EF]">
                    <Smartphone size={20} />
                    {!reduce && <span className="absolute -right-1 -top-1 h-3 w-3 animate-ping rounded-full bg-[#4ADE80]" style={{ animationDuration: '2.2s' }} />}
                    <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-[#4ADE80] ring-2 ring-black" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold leading-tight">Perfil aberto em 1 toque</p>
                    <p className="mt-0.5 text-[12px] leading-tight text-gray-300">Sem app. Sem cadastro.</p>
                  </div>
                </div>
              </div>
            </div>
          </Island>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Abertura com scroll + ilhas que entram ao descer ─────────────────────────
   Mantém o palco fixo original (foto cresce, título troca pela frase, setinha) e faz as ilhas
   "voarem" para perto da foto conforme a rolagem. Com "reduzir movimento" usa o layout estático de ilhas. */
const GLOSS = 'pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent';

function PetHeroPinned({ image, whatsapp, onBuy }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const msg = encodeURIComponent('Olá! Quero saber mais sobre a coleira inteligente AirNext Pet.');

  const [phase, setPhase] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setPhase(v > 0.28 ? 1 : 0));
  useEffect(() => { setPhase(scrollYProgress.get() > 0.28 ? 1 : 0); }, [scrollYProgress]);

  const imgScale = useTransform(scrollYProgress, [0, 0.3], [0.84, 1]);
  const hintOpacity = useTransform(scrollYProgress, [0, 0.08], [1, 0]);
  const glowY = useTransform(scrollYProgress, [0, 1], [0, -80]);
  // Ilhas satélite: chegam de fora enquanto o título vira a frase
  const sOp = useTransform(scrollYProgress, [0.1, 0.4], [0, 1]);
  const sosX = useTransform(scrollYProgress, [0.1, 0.4], [-90, 0]);
  const profX = useTransform(scrollYProgress, [0.14, 0.44], [90, 0]);
  const featX = useTransform(scrollYProgress, [0.18, 0.48], [90, 0]);
  const featOp = useTransform(scrollYProgress, [0.18, 0.48], [0, 1]);

  const showTitle = phase === 0;
  const showCaption = phase === 1;
  const stack = '[grid-area:1/1]';

  return (
    <div id="coleira-pet" ref={ref} className="relative h-[220vh] bg-[#201634] text-white [@supports(height:100svh)]:h-[220svh]">
      <div className="sticky top-0 flex h-screen flex-col items-center overflow-hidden px-4 pb-4 pt-24 sm:px-6 sm:pt-28 [@supports(height:100svh)]:h-[100svh]">
        {/* Brilhos que acompanham a rolagem */}
        <motion.div style={{ y: glowY }} className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-[#7C3AED]/35 blur-[140px]" />
          <div className="absolute -right-32 top-1/3 h-[480px] w-[480px] rounded-full bg-[#D946EF]/25 blur-[140px]" />
          <div className="absolute bottom-0 left-1/3 h-[360px] w-[360px] rounded-full bg-[#4F46E5]/25 blur-[120px]" />
        </motion.div>

        {/* Título → frase (troca por scroll, como antes) */}
        <div className="relative z-10 grid w-full max-w-4xl shrink-0 place-items-center text-center">
          <motion.div
            initial={false}
            animate={{ opacity: showTitle ? 1 : 0, y: showTitle ? 0 : -16 }}
            transition={{ duration: 0.3, ease: 'easeOut', delay: showTitle ? 0.15 : 0 }}
            aria-hidden={!showTitle}
            className={`${stack} pointer-events-none`}
          >
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#A855F7]/40 bg-[#A855F7]/15 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#E9D5FF] sm:mb-4">
              <PawPrint size={13} /> AirNext Pet · Coleira inteligente
            </p>
            <h2 className="text-[clamp(1.8rem,7.6vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.035em]">
              A nova era da<br />
              <span className="bg-gradient-to-r from-[#A78BFA] via-[#E879F9] to-[#F472B6] bg-clip-text text-transparent">identificação digital</span>
              <br />para pets.
            </h2>
          </motion.div>

          <motion.div
            initial={false}
            animate={{ opacity: showCaption ? 1 : 0, y: showCaption ? 0 : 16 }}
            transition={{ duration: 0.3, ease: 'easeOut', delay: showCaption ? 0.15 : 0 }}
            aria-hidden={!showCaption}
            className={`${stack} ${showCaption ? '' : 'pointer-events-none'}`}
          >
            <p className="mx-auto max-w-[28ch] text-[clamp(1.05rem,4.6vw,1.75rem)] font-medium leading-snug text-gray-200 sm:max-w-2xl">
              Um toque na coleira e quem encontrou seu pet já sabe como falar com você.
              <span className="mt-2 flex items-center justify-center gap-2.5 font-semibold text-white">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF3B4E] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider shadow-[0_8px_24px_-8px_rgba(255,59,78,0.9)]">
                  <AlertTriangle size={12} /> SOS
                </span>
                Com Modo SOS para emergências.
              </span>
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={onBuy}
                className="group relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-[#7C3AED] to-[#D946EF] px-7 text-[15px] font-semibold text-white shadow-[0_16px_44px_-12px_rgba(217,70,239,0.9)] transition duration-300 hover:brightness-110 active:scale-95"
              >
                <span aria-hidden="true" className={GLOSS} />
                <span className="relative">Quero a minha</span>
                <ChevronRight size={18} className="relative transition-transform duration-300 group-hover:translate-x-1" />
              </button>
              <a
                href={`https://wa.me/${whatsapp}?text=${msg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 text-[15px] font-semibold text-white backdrop-blur transition hover:bg-white/10 active:scale-95"
              >
                <MessageCircle size={16} /> WhatsApp
              </a>
            </div>
          </motion.div>
        </div>

        {/* Palco: foto + ilhas satélite */}
        <div className="relative z-0 flex min-h-0 w-full max-w-5xl flex-1 items-center justify-center py-3 sm:py-5">
          <div className="absolute inset-x-0 top-1 z-20 sm:top-2"><DynamicIsland /></div>

          <motion.div style={{ scale: imgScale }} className="relative aspect-square w-[min(64vw,36svh,460px)] will-change-transform [@supports(height:100svh)]:w-[min(64vw,36svh,460px)]">
            <div className="h-full rounded-[30px] bg-gradient-to-br from-[#8B5CF6] via-[#D946EF] to-[#4F46E5] p-[1.5px] shadow-[0_40px_100px_-30px_rgba(168,85,247,0.85)] sm:rounded-[38px]">
              <div className="relative h-full overflow-hidden rounded-[29px] bg-[#2b1e48] sm:rounded-[37px]">
                <img src={image} alt="Pet com a coleira inteligente AirNext Pet" decoding="async" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#201634]/70 via-transparent to-transparent" aria-hidden="true" />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur">
                  <Nfc size={13} style={{ color: ACCENT }} /> NFC + QR Code
                </span>
              </div>
            </div>

            {/* Ilha SOS (esquerda) */}
            <motion.div style={{ opacity: sOp, x: sosX }} className="absolute -left-5 bottom-[16%] z-10 w-[168px] sm:-left-24 sm:w-[210px]">
              <motion.div animate={{ y: [0, -7, 0] }} transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
                className="rounded-[22px] bg-gradient-to-br from-[#FF3B4E] via-[#E11D48] to-[#9F1239] p-3 shadow-[0_24px_60px_-20px_rgba(255,59,78,0.9)] sm:rounded-[26px] sm:p-4">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/40">
                    <span className="absolute inset-0 animate-ping rounded-full bg-white/30" style={{ animationDuration: '2s' }} />
                    <AlertTriangle size={16} className="relative" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[9px] font-black uppercase tracking-[0.18em] text-white/80">Modo SOS</p>
                    <p className="text-[13px] font-bold leading-tight">Pet desaparecido</p>
                  </div>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <span className="flex items-center justify-center gap-1 rounded-xl bg-white py-1.5 text-[11px] font-bold text-[#BE123C]"><Phone size={11} /> Ligar</span>
                  <span className="flex items-center justify-center gap-1 rounded-xl bg-[#25d366] py-1.5 text-[11px] font-bold text-white"><MessageCircle size={11} /> Zap</span>
                </div>
              </motion.div>
            </motion.div>

            {/* Ilha "perfil em 1 toque" (direita) */}
            <motion.div style={{ opacity: sOp, x: profX }} className="absolute -right-5 top-[14%] z-10 w-[164px] sm:-right-24 sm:w-[208px]">
              <motion.div animate={{ y: [0, -9, 0] }} transition={{ duration: 5.4, repeat: Infinity, ease: 'easeInOut' }}
                className="flex items-center gap-2.5 rounded-[22px] border border-white/15 bg-black/60 p-3 shadow-[0_24px_60px_-20px_rgba(124,58,237,0.8)] backdrop-blur-xl sm:rounded-[26px] sm:p-3.5">
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#D946EF]">
                  <Smartphone size={18} />
                  <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-[#4ADE80] ring-2 ring-black" />
                </span>
                <div className="min-w-0">
                  <p className="text-[12px] font-bold leading-tight">Perfil aberto em 1 toque</p>
                  <p className="mt-0.5 text-[10px] leading-tight text-gray-300">Sem app. Sem cadastro.</p>
                </div>
              </motion.div>
            </motion.div>

            {/* Ilha de diferenciais (só telas maiores) */}
            <motion.div style={{ opacity: featOp, x: featX }} className="absolute -right-16 bottom-[6%] z-10 hidden w-[200px] md:block">
              <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
                className="space-y-2 rounded-[26px] border border-white/10 bg-white/[0.07] p-4 shadow-[0_24px_60px_-24px_rgba(168,85,247,0.7)] backdrop-blur-xl">
                {[{ icon: Zap, t: 'Sem bateria' }, { icon: Droplets, t: 'IP68 · à prova d’água' }, { icon: ShieldCheck, t: 'Funciona sem app' }].map(({ icon: Icon, t }) => (
                  <p key={t} className="flex items-center gap-2 text-[12px] font-semibold text-gray-100">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#A855F7]/20 text-[#D8B4FE]"><Icon size={14} /></span>
                    {t}
                  </p>
                ))}
              </motion.div>
            </motion.div>
          </motion.div>
        </div>

        <motion.div style={{ opacity: hintOpacity }} className="h-6 shrink-0 text-gray-400" aria-hidden="true">
          <ChevronDown size={22} />
        </motion.div>
      </div>
    </div>
  );
}

/** Escolhe a abertura: palco com scroll (padrão) ou ilhas estáticas para quem reduz movimento. */
function PetHero(props: Props) {
  const reduce = useReducedMotion();
  return reduce ? <PetHeroIslands {...props} /> : <PetHeroPinned {...props} />;
}

/* ───────────────────────── Seção 2 — Capítulos ───────────────────────── */
function PetChapters() {
  const [active, setActive] = useState(0);
  const card = 'relative rounded-[28px] lg:rounded-[40px] overflow-hidden ring-1 ring-white/10 bg-[#2b1e48] flex items-center justify-center';

  return (
    <section className="acc-blue on-dark relative bg-[#1d1d1f] text-white py-14 md:py-28">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 grid lg:grid-cols-2 gap-8 lg:gap-20">
        <div className="hidden lg:block lg:order-2">
          <div className="sticky top-28">
            <div className={`${card} aspect-square`}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                >
                  <PhoneMock variant={CHAPTERS[active].variant} />
                </motion.div>
              </AnimatePresence>
              <p className="absolute bottom-4 inset-x-0 text-center text-[11px] text-gray-500">Exemplo ilustrativo da tela do perfil</p>
            </div>
          </div>
        </div>

        <div className="lg:order-1 space-y-16 lg:space-y-0">
          {CHAPTERS.map((c, i) => (
            <motion.article
              key={c.n}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              onViewportEnter={() => setActive(i)}
              viewport={{ amount: 0.35, margin: '0px 0px -10% 0px' }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="lg:min-h-[85vh] flex flex-col justify-center lg:py-10"
            >
              <div className={`lg:hidden mb-6 h-[430px] ${card}`}>
                <PhoneMock variant={c.variant} />
              </div>
              <p className="text-sm font-semibold mb-2 tabular-nums" style={{ color: ACCENT }}>{c.n}</p>
              <p className="eyebrow text-gray-400 mb-3">{c.eyebrow}</p>
              <h3 className="text-[clamp(1.6rem,6.4vw,3rem)] lg:text-[clamp(1.8rem,3.6vw,3rem)] font-bold tracking-[-0.03em] leading-[1.08] mb-4">{c.title}</h3>
              <p className="text-base md:text-lg text-gray-400 leading-relaxed max-w-xl">{c.text}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Seção 3 — Modo SOS em destaque (compacto, claro, em slides) ───────────────────────── */
const SOS_SLIDES = [
  { icon: AlertTriangle, title: 'Aviso de destaque', text: 'O topo do perfil passa a mostrar "Pet desaparecido", impossível de ignorar.' },
  { icon: Phone, title: 'Ajuda com um toque', text: 'Quem encontrou liga ou chama você no WhatsApp, sem digitar nada.' },
  { icon: Check, title: 'Você no controle', text: 'Liga e desliga o modo quando quiser, pelo painel, em segundos.' },
];

function PetSOS() {
  const [i, setI] = useState(0);
  const go = (n: number) => setI((n + SOS_SLIDES.length) % SOS_SLIDES.length);
  const s = SOS_SLIDES[i];
  const Icon = s.icon;
  return (
    <section className="acc-neon on-light relative overflow-hidden bg-gradient-to-b from-[#fff4f4] via-white to-white py-12 text-[#1d1d1f] md:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-0 h-[320px] w-[320px] rounded-full bg-red-300/30 blur-[100px]" />
      <div className="relative mx-auto grid max-w-5xl items-center gap-8 px-5 sm:px-6 md:grid-cols-[1.1fr_0.9fr] md:gap-12">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6 }} className="text-center md:text-left">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-red-600 ring-1 ring-red-100"><AlertTriangle size={12} /> Modo SOS</p>
          <h2 className="text-[clamp(1.7rem,6vw,2.7rem)] font-bold leading-[1.08] tracking-[-0.03em]">Na emergência, o tempo é tudo.</h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#6e6e73] md:mx-0">Seu pet sumiu? O perfil passa a pedir ajuda por você.</p>

          <div className="mx-auto mt-6 max-w-md md:mx-0">
            <div className="relative min-h-[132px] overflow-hidden rounded-[24px] bg-white p-5 text-left shadow-[0_24px_50px_-28px_rgba(220,38,38,0.45)] ring-1 ring-red-100">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={i} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} transition={{ duration: 0.25 }}
                  drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.2}
                  onDragEnd={(_, info) => { if (info.offset.x < -50) go(i + 1); else if (info.offset.x > 50) go(i - 1); }}
                  className="touch-pan-y">
                  <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white"><Icon size={18} /></span>
                  <p className="text-[17px] font-bold leading-tight">{s.title}</p>
                  <p className="mt-1 text-[14px] leading-relaxed text-[#6e6e73]">{s.text}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-4 flex items-center justify-center gap-4 md:justify-start">
              <button onClick={() => go(i - 1)} aria-label="Anterior" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1d1d1f] shadow-sm ring-1 ring-black/5 transition active:scale-90"><ChevronLeft size={18} /></button>
              <div className="flex gap-1.5" role="tablist" aria-label="Recursos do Modo SOS">
                {SOS_SLIDES.map((x, n) => (
                  <button key={x.title} role="tab" aria-selected={n === i} aria-label={x.title} onClick={() => setI(n)} className={`h-2 rounded-full transition-all ${n === i ? 'w-6 bg-red-600' : 'w-2 bg-red-600/25'}`} />
                ))}
              </div>
              <button onClick={() => go(i + 1)} aria-label="Próximo" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1d1d1f] shadow-sm ring-1 ring-black/5 transition active:scale-90"><ChevronRight size={18} /></button>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6, delay: 0.1 }} className="flex h-[360px] items-center justify-center overflow-hidden rounded-[32px] bg-[#2b1e48] md:h-[420px]">
          <div className="origin-center scale-[0.72] md:scale-[0.82]"><PhoneMock variant="sos" /></div>
        </motion.div>
      </div>
    </section>
  );
}

/* ───────────────────────── Seção 4 — Como funciona + comparativo + CTA (estilo Apple) ───────────────────────── */
const PET_CARD = 'flex min-h-[540px] w-full flex-col rounded-[28px] p-7 sm:min-h-[640px] sm:p-9';
const STEP_COLORS = ['#8B5CF6', '#D946EF', '#6366F1'];

function PetHow({ whatsapp, onBuy }: Omit<Props, 'image'>) {
  const msg = encodeURIComponent('Olá! Quero saber mais sobre a coleira inteligente AirNext Pet.');
  return (
    <section className="relative bg-[#f5f5f7] text-[#1d1d1f] py-20 md:py-28 overflow-hidden">
      <div className="max-w-6xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7 }}
          className="mb-10 md:mb-12"
        >
          <p className="text-[19px] font-semibold text-[#6e6e73] mb-2">Como funciona</p>
          <h2 className="text-[clamp(2rem,5vw,3.5rem)] font-semibold tracking-tight leading-[1.08]">Três passos.<br />Segurança para a vida toda.</h2>
        </motion.div>
      </div>

      <AppleCarousel label="Como funciona o AirNext Pet">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="relative flex min-h-[540px] w-full flex-col overflow-hidden rounded-[28px] bg-[#1d1d1f] p-7 text-white sm:min-h-[640px] sm:p-9">
            <img
              src={PET_STEP_IMGS[i]}
              alt={title}
              width={720}
              height={1280}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/25 to-transparent" aria-hidden="true" />
            <div className="relative">
              <p className="mb-2 text-[15px] font-semibold text-white/70">Passo {i + 1}</p>
              <h3 className="text-[32px] font-semibold leading-[1.08] tracking-tight sm:text-[36px]">{title}</h3>
              <p className="mt-3 text-[17px] leading-snug text-white/80">{text}</p>
            </div>
            <span className="relative mt-auto flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ background: STEP_COLORS[i] }}><Icon size={26} /></span>
          </div>
        ))}

        <div className={`${PET_CARD} bg-white`}>
          <p className="text-[15px] font-semibold text-[#6e6e73] mb-2">Plaquinha comum</p>
          <h3 className="text-[28px] font-semibold leading-tight tracking-tight mb-8">Pouco espaço, pouca ajuda.</h3>
          <ul className="space-y-4 mt-auto">
            {OLD.map((t) => (
              <li key={t} className="flex gap-3 text-[15px] text-[#6e6e73] leading-snug">
                <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-[#ff3b30]/10 flex items-center justify-center"><X size={12} className="text-[#ff3b30]" /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className={`${PET_CARD} bg-[#1d1d1f] text-white`}>
          <p className="text-[15px] font-semibold text-[#86868b] mb-2">Coleira inteligente AirNext Pet</p>
          <h3 className="text-[28px] font-semibold leading-tight tracking-tight mb-8">Tudo sobre o seu pet, em um toque.</h3>
          <ul className="space-y-4 mt-auto">
            {NEW.map((t) => (
              <li key={t} className="flex gap-3 text-[15px] text-white leading-snug">
                <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-[#0B5FA5] flex items-center justify-center"><Check size={12} className="text-white" /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </AppleCarousel>

      <div className="max-w-6xl mx-auto px-6 mt-16 md:mt-24 text-center">
        <div className="flex items-center justify-center gap-3 mb-5" aria-hidden="true">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ap-btn text-ap-btn-fg"><Nfc size={20} /></span>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1d1d1f] text-white"><QrCode size={20} /></span>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#30b0c7] text-white"><Droplets size={20} /></span>
        </div>
        <h3 className="text-[clamp(1.9rem,4.5vw,3rem)] font-semibold tracking-tight leading-[1.1] mb-4">
          Proteja quem<br className="hidden sm:block" /> protege a sua casa.
        </h3>
        <p className="text-[19px] text-[#6e6e73] max-w-xl mx-auto mb-8 leading-snug">
          Pagamento único no produto e sem bateria. A identificação do seu pet sempre atualizada e pronta para uma emergência.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button onClick={onBuy} className="rounded-full bg-ap-btn px-7 py-3 text-[17px] font-medium text-ap-btn-fg transition-colors hover:bg-ap-btn-hover min-h-[48px]">
            Comprar
          </button>
          <a href={`https://wa.me/${whatsapp}?text=${msg}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full px-5 py-3 text-[17px] font-medium text-[var(--accent-text)] hover:underline">
            Falar no WhatsApp <ChevronRight size={18} />
          </a>
        </div>
      </div>
    </section>
  );
}

export default function PetStorySection({ whatsapp, image, onBuy }: Props) {
  return (
    <>
      <PetHero image={image} whatsapp={whatsapp} onBuy={onBuy} />
      <PetChapters />
      <PetSOS />
      <PetHow whatsapp={whatsapp} onBuy={onBuy} />
    </>
  );
}
