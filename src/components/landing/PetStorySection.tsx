import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle, ChevronLeft, ChevronRight, Droplets, Heart, MapPin, MessageCircle, Nfc, PawPrint, Phone,
  ShieldCheck, Stethoscope, Syringe, Zap,
} from 'lucide-react';

interface Props {
  whatsapp: string;
  image: string;
  onBuy: () => void;
}

/* ───────── celular de exemplo (claro, azul AirNext; vermelho só no alerta SOS) ───────── */
type Variant = 'scan' | 'profile' | 'sos' | 'health' | 'tag';

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-[340px] w-[200px] overflow-hidden rounded-[32px] border-[6px] border-[#1d1d1f] bg-white shadow-[0_30px_60px_-24px_rgba(0,60,160,0.55)]">
      <div className="absolute left-1/2 top-1.5 z-10 h-3.5 w-14 -translate-x-1/2 rounded-full bg-[#1d1d1f]" />
      <div className="absolute inset-0 pt-7">{children}</div>
    </div>
  );
}

function Row({ icon, title, sub }: { icon: React.ReactNode; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-[#f1f5fd] px-2.5 py-2">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0071e3] text-white">{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-[10.5px] font-semibold leading-tight text-[#0f1b3d]">{title}</p>
        <p className="truncate text-[9px] leading-tight text-[#5b6788]">{sub}</p>
      </div>
    </div>
  );
}

function Pet() {
  return (
    <div className="flex items-center gap-2.5 px-3 pb-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#0071e3] to-[#4DB5FF] text-white"><PawPrint size={18} /></span>
      <div>
        <p className="text-[12px] font-bold leading-tight text-[#0f1b3d]">Nome do pet</p>
        <p className="text-[9px] text-[#5b6788]">Raça · idade (exemplo)</p>
      </div>
    </div>
  );
}

function Mock({ v }: { v: Variant }) {
  if (v === 'scan') {
    return (
      <Shell>
        <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
          <div className="relative flex h-24 w-24 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full border border-[#0071e3]/40" style={{ animationDuration: '2.4s' }} />
            <span className="absolute inset-3 rounded-full border border-[#0071e3]/40" />
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0071e3] text-white"><Nfc size={26} /></span>
          </div>
          <p className="text-[12px] font-bold leading-snug text-[#0f1b3d]">Aproxime o celular da tag na coleira</p>
          <p className="text-[9.5px] text-[#5b6788]">Sem app. Sem bateria. NFC ou câmera.</p>
        </div>
      </Shell>
    );
  }
  if (v === 'sos') {
    return (
      <Shell>
        <div className="mx-2.5 rounded-2xl bg-blue-600 p-2.5 shadow-lg shadow-blue-600/30">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white"><AlertTriangle size={15} /></span>
            <div>
              <p className="text-[10.5px] font-black uppercase leading-tight text-white">Pet desaparecido</p>
              <p className="text-[8.5px] leading-tight text-white/90">Ajude a reunir com o tutor</p>
            </div>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <span className="flex items-center justify-center gap-1 rounded-lg bg-white py-1.5 text-[9.5px] font-bold text-blue-700"><Phone size={10} /> Ligar</span>
            <span className="flex items-center justify-center gap-1 rounded-lg bg-[#25d366] py-1.5 text-[9.5px] font-bold text-white"><MessageCircle size={10} /> WhatsApp</span>
          </div>
        </div>
        <div className="mt-2.5"><Pet /></div>
        <div className="space-y-1.5 px-2.5">
          <Row icon={<Phone size={12} />} title="Contato do tutor" sub="Um toque" />
          <Row icon={<MapPin size={12} />} title="Região de moradia" sub="Facilita o retorno" />
        </div>
      </Shell>
    );
  }
  if (v === 'health') {
    return (
      <Shell>
        <Pet />
        <div className="space-y-1.5 px-2.5">
          <Row icon={<Syringe size={12} />} title="Vacinas" sub="Carteira de vacinação" />
          <Row icon={<Heart size={12} />} title="Alergias e cuidados" sub="Para quem socorre" />
          <Row icon={<Stethoscope size={12} />} title="Veterinário" sub="Contato da clínica" />
          <Row icon={<Phone size={12} />} title="Emergência" sub="Tutor e pessoa de confiança" />
        </div>
      </Shell>
    );
  }
  if (v === 'tag') {
    return (
      <Shell>
        <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#0071e3] to-[#4DB5FF] text-white shadow-lg shadow-[#0071e3]/30"><Nfc size={34} /></span>
          <p className="text-[12px] font-bold text-[#0f1b3d]">Tag para coleira</p>
          <div className="grid w-full gap-1.5 text-left">
            <Row icon={<Droplets size={12} />} title="À prova d’água" sub="IP68, submersível" />
            <Row icon={<Zap size={12} />} title="Sem bateria" sub="Chip NFC + QR Code" />
          </div>
        </div>
      </Shell>
    );
  }
  return (
    <Shell>
      <Pet />
      <div className="space-y-1.5 px-2.5">
        <Row icon={<Phone size={12} />} title="Falar com o tutor" sub="Ligação ou WhatsApp" />
        <Row icon={<Stethoscope size={12} />} title="Veterinário" sub="Dados de saúde" />
        <Row icon={<ShieldCheck size={12} />} title="Perfil seguro" sub="Você controla o que aparece" />
      </div>
    </Shell>
  );
}

const SLIDES: { id: string; tab: string; v: Variant; title: string; text: string }[] = [
  { id: 'toque', tab: 'Um toque', v: 'scan', title: 'Aproximou, abriu.', text: 'A coleira tem chip NFC e QR Code. Quem achar seu pet encosta o celular e vê o perfil, sem app e sem cadastro.' },
  { id: 'perfil', tab: 'Perfil', v: 'profile', title: 'Fale com o tutor na hora.', text: 'Ligação ou WhatsApp com um toque, e você decide o que fica visível.' },
  { id: 'sos', tab: 'Modo SOS', v: 'sos', title: 'Pet sumiu? Alerta em segundos.', text: 'O perfil ganha o aviso “Pet desaparecido” com botões de ligar e WhatsApp. Você liga e desliga pelo painel.' },
  { id: 'saude', tab: 'Saúde', v: 'health', title: 'Saúde e veterinário num só lugar.', text: 'Vacinas, alergias e contatos de emergência à mão de quem socorrer.' },
  { id: 'rotina', tab: 'Resistente', v: 'tag', title: 'Feita para a rotina.', text: 'Resina com resistência IP68, argola para a coleira, sem bateria. O QR Code é a segunda via.' },
];

function useWide() {
  const [w, setW] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(min-width: 768px)');
    const on = () => setW(m.matches);
    on(); m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return w;
}

export default function PetStorySection({ whatsapp, onBuy }: Props) {
  const reduce = !!useReducedMotion();
  const wide = useWide();
  const [i, setI] = useState(0);
  const n = SLIDES.length;
  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);
  const slide = SLIDES[i];
  const step = wide ? 190 : 112;
  const wa = `https://wa.me/${whatsapp}?text=${encodeURIComponent('Olá! Quero saber mais sobre a coleira inteligente AirNext Pet.')}`;

  return (
    <section className="acc-blue on-light relative overflow-hidden bg-gradient-to-b from-[#f5f8ff] to-white py-12 text-[#0f1b3d] md:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-10 h-[320px] w-[620px] -translate-x-1/2 rounded-full bg-[#0071e3]/10 blur-[100px]" />
      <div className="relative mx-auto max-w-5xl px-5 text-center sm:px-6">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0071e3] shadow-sm ring-1 ring-black/5">
          <PawPrint size={12} aria-hidden="true" /> AirNext Pet
        </p>
        <h2 className="mx-auto max-w-2xl text-[clamp(1.6rem,5.6vw,2.6rem)] font-bold leading-[1.1] tracking-[-0.03em]">
          Um toque na coleira e quem achou já sabe falar com você.
        </h2>

        {/* palco 3D */}
        <div
          className="relative mx-auto mt-6 h-[372px] w-full max-w-[640px] touch-pan-y select-none"
          style={{ perspective: 1100 }}
          role="group"
          aria-label="Carrossel AirNext Pet"
        >
          <motion.div
            className="absolute inset-0"
            drag={reduce ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.15}
            onDragEnd={(_, info) => { if (info.offset.x < -50) go(i + 1); else if (info.offset.x > 50) go(i - 1); }}
          >
            {SLIDES.map((s, k) => {
              let o = k - i;
              if (o > n / 2) o -= n;
              if (o < -n / 2) o += n;
              const abs = Math.abs(o);
              return (
                <motion.button
                  key={s.id}
                  type="button"
                  onClick={() => go(k)}
                  aria-label={s.tab}
                  aria-current={o === 0}
                  tabIndex={abs > 1 ? -1 : 0}
                  className="absolute left-1/2 top-3 -ml-[100px] cursor-pointer rounded-[32px] outline-none focus-visible:ring-4 focus-visible:ring-[#0071e3]/40"
                  style={{ zIndex: 10 - abs, pointerEvents: abs > 1 ? 'none' : 'auto', transformStyle: 'preserve-3d' }}
                  initial={false}
                  animate={{
                    x: o * step,
                    scale: 1 - abs * 0.16,
                    rotateY: reduce ? 0 : -o * 32,
                    opacity: abs > 1 ? 0 : 1 - abs * 0.35,
                    filter: abs === 0 ? 'blur(0px)' : 'blur(1px)',
                  }}
                  transition={{ type: 'spring', stiffness: 220, damping: 26 }}
                >
                  <div className={abs === 0 && !reduce ? 'pet-float' : ''}><Mock v={s.v} /></div>
                </motion.button>
              );
            })}
          </motion.div>
          <button onClick={() => go(i - 1)} aria-label="Anterior" className="absolute left-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#0f1b3d] shadow-md ring-1 ring-black/5 transition active:scale-90"><ChevronLeft size={19} /></button>
          <button onClick={() => go(i + 1)} aria-label="Próximo" className="absolute right-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#0f1b3d] shadow-md ring-1 ring-black/5 transition active:scale-90"><ChevronRight size={19} /></button>
        </div>

        {/* legenda do slide ativo */}
        <div className="mx-auto mt-2 min-h-[104px] max-w-md">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={slide.id} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
              <h3 className="text-[19px] font-bold tracking-tight">{slide.title}</h3>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#5b6788]">{slide.text}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div role="tablist" aria-label="Recursos do AirNext Pet" className="mt-4 flex flex-wrap justify-center gap-2">
          {SLIDES.map((s, k) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={k === i}
              onClick={() => go(k)}
              className={`min-h-[38px] rounded-full px-3.5 text-[12.5px] font-semibold transition active:scale-95 ${k === i ? (s.v === 'sos' ? 'bg-blue-600 text-white' : 'bg-[#0071e3] text-white') : 'bg-white text-[#0f1b3d] ring-1 ring-black/5 hover:bg-[#eef3ff]'}`}
            >
              {s.tab}
            </button>
          ))}
        </div>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-gradient-to-r from-[#0066ff] to-[#00a2ff] px-7 text-[15px] font-bold text-white shadow-[0_14px_34px_-12px_rgba(0,102,255,0.8)] transition hover:brightness-110 active:scale-95">
            <MessageCircle size={17} /> Quero a minha
          </a>
          <button onClick={onBuy} className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-white px-7 text-[15px] font-semibold text-[#0f1b3d] ring-1 ring-black/10 transition hover:bg-[#eef3ff] active:scale-95">
            Ver coleira
          </button>
        </div>
      </div>

      <style>{`@keyframes petFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}.pet-float{animation:petFloat 5s ease-in-out infinite}`}</style>
    </section>
  );
}
