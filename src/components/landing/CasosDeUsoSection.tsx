import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle, ArrowRight, Briefcase, CalendarCheck, Camera, ChevronLeft, ChevronRight, Clock, Droplet, HeartPulse,
  Link2, MapPin, MessageCircle, Palette, PawPrint, Phone, Scissors, Smile, Star, UserPlus, UtensilsCrossed, Wifi,
  type LucideIcon,
} from 'lucide-react';

/* Perfis de exemplo por área. Cada um tem sua própria paleta, para mostrar que o perfil muda com o negócio. */

interface Theme { bg: string; text: string; sub: string; card: string; accent: string; onAccent: string }
interface Model {
  id: string; tab: string; icon: LucideIcon; title: string; text: string;
  theme: Theme; name: string; role: string; avatar: LucideIcon; badge?: string;
  rows: { icon: LucideIcon; label: string; sub?: string; primary?: boolean }[];
  gallery?: string[];
  alert?: { title: string; sub: string };
}

const MODELS: Model[] = [
  {
    id: 'dentista', tab: 'Dentista', icon: Smile, title: 'Dentista e clínicas',
    text: 'Agenda, convênios e endereço num toque. O paciente marca a consulta sem ligar.',
    theme: { bg: '#f4fbff', text: '#0b2a3d', sub: '#4d6b7d', card: '#ffffff', accent: '#00a6c8', onAccent: '#ffffff' },
    name: 'Dra. Marina Lopes', role: 'Odontologia · Implantes', avatar: Smile, badge: 'CRO 12.345',
    rows: [
      { icon: CalendarCheck, label: 'Agendar consulta', primary: true },
      { icon: MessageCircle, label: 'WhatsApp da clínica' },
      { icon: MapPin, label: 'Como chegar' },
      { icon: Star, label: 'Convênios aceitos' },
    ],
  },
  {
    id: 'artista', tab: 'Artista', icon: Palette, title: 'Artistas e criadores',
    text: 'Portfólio, orçamento e redes sociais em uma página que combina com o seu trabalho.',
    theme: { bg: '#14101f', text: '#ffffff', sub: '#b9aedd', card: 'rgba(255,255,255,0.08)', accent: '#a78bfa', onAccent: '#14101f' },
    name: 'Léo Prado', role: 'Tatuador · Ilustrador', avatar: Palette,
    gallery: ['#7c3aed', '#ec4899', '#f59e0b'],
    rows: [
      { icon: CalendarCheck, label: 'Pedir orçamento', primary: true },
      { icon: Camera, label: 'Portfólio completo' },
      { icon: Link2, label: 'Loja de prints' },
    ],
  },
  {
    id: 'pet', tab: 'Pet', icon: PawPrint, title: 'Pet perdido na rua',
    text: 'Quem achar encosta o celular na coleira e liga direto para você, sem app.',
    theme: { bg: '#f3f8ff', text: '#0f1b3d', sub: '#5b6788', card: '#ffffff', accent: '#0071e3', onAccent: '#ffffff' },
    name: 'Thor', role: 'Golden · 3 anos', avatar: PawPrint,
    alert: { title: 'Pet desaparecido', sub: 'Ajude a reunir com o tutor' },
    rows: [
      { icon: Phone, label: 'Ligar para o tutor', primary: true },
      { icon: MessageCircle, label: 'WhatsApp' },
      { icon: MapPin, label: 'Região de moradia' },
    ],
  },
  {
    id: 'restaurante', tab: 'Restaurante', icon: UtensilsCrossed, title: 'Mesa de restaurante',
    text: 'Cardápio, Wi-Fi e avaliação num toque. Sem chamar o garçom para perguntar.',
    theme: { bg: '#fff7ed', text: '#3b1d0a', sub: '#8a5a3b', card: '#ffffff', accent: '#ea580c', onAccent: '#ffffff' },
    name: 'Cantina Bella', role: 'Italiana · Aberto agora', avatar: UtensilsCrossed, badge: 'Até 23h',
    rows: [
      { icon: UtensilsCrossed, label: 'Ver cardápio', primary: true },
      { icon: Wifi, label: 'Senha do Wi-Fi', sub: 'Copiar com um toque' },
      { icon: MessageCircle, label: 'Pedir no WhatsApp' },
      { icon: Star, label: 'Avaliar no Google' },
    ],
  },
  {
    id: 'barbearia', tab: 'Barbearia', icon: Scissors, title: 'Barbearia e beleza',
    text: 'Horários, preços e fotos dos cortes. O cliente agenda direto no seu WhatsApp.',
    theme: { bg: '#0d0d0f', text: '#ffffff', sub: '#a1a1aa', card: 'rgba(255,255,255,0.07)', accent: '#d4a64a', onAccent: '#0d0d0f' },
    name: 'Barbearia Navalha', role: 'Cortes · Barba · Sobrancelha', avatar: Scissors, badge: 'Seg a sáb',
    rows: [
      { icon: CalendarCheck, label: 'Agendar horário', primary: true },
      { icon: Clock, label: 'Tabela de preços' },
      { icon: Camera, label: 'Galeria de cortes' },
    ],
  },
  {
    id: 'networking', tab: 'Networking', icon: Briefcase, title: 'Networking no evento',
    text: 'Portfólio, LinkedIn e contato para o cliente salvar na agenda na hora.',
    theme: { bg: '#f5f7fb', text: '#0f172a', sub: '#64748b', card: '#ffffff', accent: '#1d4ed8', onAccent: '#ffffff' },
    name: 'Ana Souza', role: 'Product Designer · SP', avatar: Briefcase,
    rows: [
      { icon: UserPlus, label: 'Salvar contato', primary: true },
      { icon: Link2, label: 'LinkedIn' },
      { icon: MessageCircle, label: 'WhatsApp' },
    ],
  },
  {
    id: 'saude', tab: 'Saúde', icon: HeartPulse, title: 'Emergência de saúde',
    text: 'Pulseira com tipo sanguíneo, alergias e contatos, disponível para quem socorrer.',
    theme: { bg: '#f2f7ff', text: '#0a1f44', sub: '#4b5f8a', card: '#ffffff', accent: '#0071e3', onAccent: '#ffffff' },
    name: 'Carlos Mendes', role: 'Ficha de emergência', avatar: HeartPulse,
    rows: [
      { icon: Droplet, label: 'Tipo sanguíneo', sub: 'O positivo', primary: true },
      { icon: AlertTriangle, label: 'Alergias', sub: 'Penicilina' },
      { icon: Phone, label: 'Contato de emergência' },
    ],
  },
];

function Screen({ m }: { m: Model }) {
  const t = m.theme;
  const Av = m.avatar;
  return (
    <div className="relative h-[372px] w-[210px] overflow-hidden rounded-[34px] border-[6px] border-[#1d1d1f] shadow-[0_30px_60px_-24px_rgba(0,40,120,0.55)]" style={{ background: t.bg, color: t.text }}>
      <div className="absolute left-1/2 top-1.5 z-10 h-3.5 w-14 -translate-x-1/2 rounded-full bg-[#1d1d1f]" />
      <div className="absolute inset-0 overflow-hidden px-3 pt-8">
        {m.alert && (
          <div className="mb-2 flex items-center gap-2 rounded-xl bg-blue-600 px-2.5 py-2 text-white shadow-lg shadow-blue-600/30">
            <AlertTriangle size={14} />
            <div><p className="text-[10px] font-black uppercase leading-tight">{m.alert.title}</p><p className="text-[8.5px] leading-tight opacity-90">{m.alert.sub}</p></div>
          </div>
        )}
        <div className="flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full shadow-md" style={{ background: t.accent, color: t.onAccent }}><Av size={24} /></span>
          <p className="mt-2 text-[13px] font-extrabold leading-tight">{m.name}</p>
          <p className="text-[9.5px] leading-tight" style={{ color: t.sub }}>{m.role}</p>
          {m.badge && <span className="mt-1.5 rounded-full px-2 py-0.5 text-[8.5px] font-bold" style={{ background: `${t.accent}26`, color: t.accent }}>{m.badge}</span>}
        </div>
        {m.gallery && (
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {m.gallery.map((c, i) => <span key={i} className="aspect-square rounded-lg" style={{ background: `linear-gradient(135deg, ${c}, ${t.bg})` }} />)}
          </div>
        )}
        <div className="mt-3 space-y-1.5">
          {m.rows.map(r => {
            const I = r.icon;
            return (
              <div key={r.label} className="flex items-center gap-2 rounded-xl px-2.5 py-2" style={r.primary ? { background: t.accent, color: t.onAccent } : { background: t.card, boxShadow: '0 0 0 1px rgba(127,127,127,0.12)' }}>
                <I size={13} style={{ color: r.primary ? t.onAccent : t.accent }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10.5px] font-semibold leading-tight">{r.label}</p>
                  {r.sub && <p className="truncate text-[8.5px] leading-tight opacity-70">{r.sub}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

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

export default function CasosDeUsoSection({ isDark = false }: { isDark?: boolean }): ReactNode {
  const reduce = !!useReducedMotion();
  const wide = useWide();
  const [i, setI] = useState(0);
  const n = MODELS.length;
  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);
  const m = MODELS[i];
  const step = wide ? 200 : 118;

  const ink = isDark ? 'text-white' : 'text-[#0f1b3d]';
  const sub = isDark ? 'text-gray-400' : 'text-[#5b6788]';

  return (
    <section id="casos-uso" className={`acc-blue relative overflow-hidden py-12 md:py-16 ${isDark ? 'bg-[#1d1d1f]' : 'bg-gradient-to-b from-white to-[#f5f8ff]'} ${ink}`}>
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-8 h-[320px] w-[640px] -translate-x-1/2 rounded-full bg-[#0071e3]/10 blur-[100px]" />
      <div className="relative mx-auto max-w-5xl px-5 text-center sm:px-6">
        <p className="mb-3 inline-flex rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#0071e3] shadow-sm ring-1 ring-black/5">Casos de uso</p>
        <h2 className="mx-auto max-w-2xl text-[clamp(1.6rem,5.6vw,2.6rem)] font-bold leading-[1.1] tracking-[-0.03em]">Um perfil com a cara de cada negócio.</h2>
        <p className={`mx-auto mt-3 max-w-md text-[15px] ${sub}`}>Escolha uma área e veja um modelo de perfil.</p>

        {/* abas */}
        <div role="tablist" aria-label="Áreas" className="mt-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:justify-center [&::-webkit-scrollbar]:hidden">
          {MODELS.map((x, k) => {
            const I = x.icon;
            return (
              <button key={x.id} role="tab" aria-selected={k === i} onClick={() => go(k)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition active:scale-95 ${k === i ? 'bg-[#0071e3] text-white shadow-[0_10px_24px_-10px_rgba(0,113,227,0.9)]' : 'bg-white text-[#0f1b3d] ring-1 ring-black/5 hover:bg-[#eef3ff]'}`}>
                <I size={14} aria-hidden="true" /> {x.tab}
              </button>
            );
          })}
        </div>

        {/* palco 3D */}
        <div className="relative mx-auto mt-5 h-[396px] w-full max-w-[680px] touch-pan-y select-none" style={{ perspective: 1100 }} role="group" aria-label="Modelos de perfil">
          <motion.div className="absolute inset-0" drag={reduce ? false : 'x'} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.15}
            onDragEnd={(_, info) => { if (info.offset.x < -50) go(i + 1); else if (info.offset.x > 50) go(i - 1); }}>
            {MODELS.map((x, k) => {
              let o = k - i;
              if (o > n / 2) o -= n;
              if (o < -n / 2) o += n;
              const abs = Math.abs(o);
              return (
                <motion.button key={x.id} type="button" onClick={() => go(k)} aria-label={x.tab} aria-current={o === 0} tabIndex={abs > 1 ? -1 : 0}
                  className="absolute left-1/2 top-3 -ml-[105px] cursor-pointer rounded-[34px] outline-none focus-visible:ring-4 focus-visible:ring-[#0071e3]/40"
                  style={{ zIndex: 10 - abs, pointerEvents: abs > 1 ? 'none' : 'auto', transformStyle: 'preserve-3d' }}
                  initial={false}
                  animate={{ x: o * step, scale: 1 - abs * 0.16, rotateY: reduce ? 0 : -o * 32, opacity: abs > 1 ? 0 : 1 - abs * 0.35, filter: abs === 0 ? 'blur(0px)' : 'blur(1px)' }}
                  transition={{ type: 'spring', stiffness: 220, damping: 26 }}>
                  <div className={abs === 0 && !reduce ? 'caso-float' : ''}><Screen m={x} /></div>
                </motion.button>
              );
            })}
          </motion.div>
          <button onClick={() => go(i - 1)} aria-label="Anterior" className="absolute left-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#0f1b3d] shadow-md ring-1 ring-black/5 transition active:scale-90"><ChevronLeft size={19} /></button>
          <button onClick={() => go(i + 1)} aria-label="Próximo" className="absolute right-0 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#0f1b3d] shadow-md ring-1 ring-black/5 transition active:scale-90"><ChevronRight size={19} /></button>
        </div>

        <div className="mx-auto mt-1 min-h-[96px] max-w-md">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={m.id} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
              <h3 className="text-[19px] font-bold tracking-tight">{m.title}</h3>
              <p className={`mt-1.5 text-[14.5px] leading-relaxed ${sub}`}>{m.text}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <Link to="/comecar" className="mt-6 inline-flex min-h-[50px] items-center gap-2 rounded-full bg-gradient-to-r from-[#0066ff] to-[#00a2ff] px-7 text-[15px] font-bold text-white shadow-[0_14px_34px_-12px_rgba(0,102,255,0.8)] transition hover:brightness-110 active:scale-95">
          Criar link grátis <ArrowRight size={16} />
        </Link>
      </div>
      <style>{`@keyframes casoFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}.caso-float{animation:casoFloat 5s ease-in-out infinite}`}</style>
    </section>
  );
}
