import { useEffect, useId, useState, type ComponentType } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { sanitizeSlug } from '../../lib/freeBio';
import { setWantedSlug } from '../../lib/wantedSlug';
import { ArrowRight, Briefcase, ChevronRight, Eye, Link2, Lock, MapPin, MessageCircle, Nfc, Play, PawPrint, ShoppingBag, User } from 'lucide-react';
import CadastroCta from './CadastroCta';
import InstagramIcon from '../InstagramIcon';

/**
 * Hero da landing — título direto, benefício claro e cadastro na primeira dobra.
 * O celular ao lado espelha ao vivo o endereço que a pessoa digita (a demonstração é o próprio produto).
 * A mensagem é de vantagem competitiva: conteúdo + loja + compartilhamento em um só link.
 * (NFC e QR Code são explicados mais abaixo, na seção "Entenda", então não se repetem aqui.)
 */

const QUEM_USA = [
  'influenciadores', 'criadores', 'restaurantes', 'bares', 'barbearias', 'nail designers',
  'pizzarias', 'hamburguerias', 'professores', 'profissionais', 'empresas', 'artistas',
];

const QUEM_CHIPS = ['Criadores', 'Artistas', 'Empresas', 'Restaurantes', 'Professores', 'Barbearias', 'Profissionais'];

/** Seção logo abaixo do hero: a palavra troca sozinha, com espaço para respirar. */
export function QuemJaUsaSection() {
  const reduce = !!useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setI(n => (n + 1) % QUEM_USA.length), 2200);
    return () => window.clearInterval(t);
  }, [reduce]);

  return (
    <section aria-label="Quem já usa" className="relative bg-[#fbfbfd] px-6 py-16 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6e6e73] lg:text-xs">Quem já usa</p>
        {/* Leitores de tela recebem a frase inteira; a palavra animada fica escondida deles. */}
        <p className="sr-only">
          O link na bio de criadores, artistas, empresas, restaurantes, professores e de quem mais tiver algo para mostrar.
        </p>
        <h2 aria-hidden className="mt-4 text-[clamp(1.75rem,6.4vw,3.25rem)] font-bold leading-[1.1] tracking-[-0.035em] text-[#1d1d1f]">
          O link na bio de
          <span className="relative mt-1 block h-[1.18em] overflow-hidden text-[#0071e3]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={QUEM_USA[i]}
                className="absolute inset-x-0 top-0 block"
                initial={reduce ? false : { y: '70%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { y: '-70%', opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                {QUEM_USA[i]}
              </motion.span>
            </AnimatePresence>
          </span>
        </h2>
        <div aria-hidden className="mx-auto mt-8 flex max-w-xl flex-wrap items-center justify-center gap-2 sm:mt-10 sm:gap-2.5">
          {QUEM_CHIPS.map(c => (
            <span key={c} className="rounded-full border border-black/10 bg-[#f5f5f7] px-3.5 py-1.5 text-[13px] font-medium text-[#424245] sm:text-sm">{c}</span>
          ))}
        </div>
        <CadastroCta label="Crie seu link grátis" className="mt-10" />
      </div>
    </section>
  );
}

/* ───────────── Celular ao vivo: reflete o endereço digitado no formulário ───────────── */
const DEMO_HOST = 'airnext.com.br';

const prettyName = (slug: string) =>
  slug
    ? slug.split('-').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    : 'Seu nome';

const DEMO_LINKS: { Icon: ComponentType<{ size?: number }>; label: string }[] = [
  { Icon: MessageCircle, label: 'Chamar no WhatsApp' },
  { Icon: InstagramIcon, label: 'Instagram' },
  { Icon: ShoppingBag, label: 'Ver cardápio e loja' },
  { Icon: MapPin, label: 'Como chegar' },
];

function PhoneLive({ slug }: { slug: string }) {
  const reduce = !!useReducedMotion();
  const shown = slug || 'seu-nome';
  const name = prettyName(slug);
  const enter = (delay: number, from: 'up' | 'side') =>
    reduce
      ? {}
      : {
          initial: from === 'up' ? { opacity: 0, y: 48 } : { opacity: 0, scale: 0.9 },
          animate: from === 'up' ? { opacity: 1, y: 0 } : { opacity: 1, scale: 1 },
          transition: { duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <div
      aria-hidden
      className="relative mx-auto h-[400px] w-full max-w-[420px] overflow-hidden [mask-image:linear-gradient(to_bottom,#000_72%,transparent)] sm:h-[460px] lg:h-auto lg:max-w-none lg:overflow-visible lg:[mask-image:none]"
    >
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[75%] w-[85%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(closest-side, rgba(0,113,227,.28), rgba(90,200,250,.12) 60%, transparent)' }}
      />

      <motion.div {...enter(0.15, 'up')} className="relative mx-auto w-[248px] sm:w-[272px] lg:w-[300px]">
        {/* moldura */}
        <div className="rounded-[44px] bg-[#0b0f1a] p-[9px] shadow-[0_50px_90px_-35px_rgba(0,45,130,0.65)] ring-1 ring-black/70">
          <div className="relative aspect-[9/18.6] overflow-hidden rounded-[35px] bg-[#f5f8ff]">
            <div className="absolute left-1/2 top-2 z-20 h-[20px] w-[78px] -translate-x-1/2 rounded-full bg-black" />

            {/* capa + barra de endereço */}
            <div className="relative h-[34%] bg-gradient-to-br from-[#0a2a6e] via-[#0071e3] to-[#5ac8fa]">
              <div
                className="absolute inset-0 opacity-60"
                style={{ background: 'radial-gradient(70% 90% at 85% 0%, rgba(255,255,255,.35), transparent 60%)' }}
              />
              <div className="absolute inset-x-3 top-9 flex items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1.5 text-[10px] text-white backdrop-blur-md ring-1 ring-white/20">
                <Lock size={10} className="shrink-0 text-white/80" />
                <span className="shrink-0 text-white/70">{DEMO_HOST}/u/</span>
                <span className={`min-w-0 truncate font-semibold ${slug ? 'text-white' : 'text-white/60'}`}>{shown}</span>
              </div>
            </div>

            {/* perfil */}
            <div className="relative -mt-10 flex flex-col items-center px-3.5">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#0071e3] to-[#5ac8fa] text-[32px] font-bold text-white shadow-lg ring-4 ring-[#f5f8ff]">
                {shown.charAt(0).toUpperCase()}
              </div>
              <p className="mt-2.5 max-w-full truncate text-[17px] font-bold tracking-[-0.02em] text-[#0f1b3d]">{name}</p>
              <p className="max-w-full truncate text-[11.5px] font-medium text-[#5b6788]">@{shown}</p>

              <ul className="mt-3.5 w-full space-y-2">
                {DEMO_LINKS.map(({ Icon, label }) => (
                  <li key={label} className="flex items-center gap-2.5 rounded-2xl bg-white px-2.5 py-2 shadow-[0_8px_18px_-12px_rgba(0,50,120,0.45)] ring-1 ring-black/5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e8f1ff] text-[#0071e3]"><Icon size={16} /></span>
                    <span className="flex-1 truncate text-[12.5px] font-semibold text-[#0f1b3d]">{label}</span>
                    <ChevronRight size={14} className="shrink-0 text-[#a1a1a6]" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* o que o NFC e as estatísticas entregam */}
        <motion.span
          {...enter(0.7, 'side')}
          className="absolute -left-4 top-[24%] inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[12px] font-semibold text-[#0f1b3d] shadow-[0_14px_30px_-14px_rgba(0,50,120,0.55)] ring-1 ring-black/5 sm:-left-10"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0071e3] text-white"><Nfc size={13} /></span>
          Toque para abrir
        </motion.span>
        <motion.span
          {...enter(0.9, 'side')}
          className="absolute -right-4 top-[56%] inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[12px] font-semibold text-[#0f1b3d] shadow-[0_14px_30px_-14px_rgba(0,50,120,0.55)] ring-1 ring-black/5 sm:-right-10"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e8f1ff] text-[#0071e3]"><Eye size={13} /></span>
          Veja quem acessa
        </motion.span>
      </motion.div>
    </div>
  );
}

/* ───────────── Cadastro direto no hero: escolhe o endereço e segue ───────────── */
function ClaimAddress({ slug, setSlug }: { slug: string; setSlug: (v: string) => void }) {
  const nav = useNavigate();
  const { user } = useAuth();
  const uid = useId();

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    // O endereço escolhido acompanha a pessoa até o cadastro e o assistente (/comecar).
    setWantedSlug(slug);
    nav(user ? '/comecar' : '/register');
  };

  return (
    <form onSubmit={go} className="mx-auto mt-7 w-full max-w-md lg:mx-0 lg:mt-8 lg:max-w-xl" aria-label="Criar meu link grátis">
      <label htmlFor={uid} className="mb-1.5 block text-center text-[12px] font-semibold text-[#6e6e73] sm:text-left lg:text-sm">
        Seu próximo endereço
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <div className="flex min-h-[48px] flex-1 items-center rounded-full border border-black/10 bg-white pl-4 pr-3 shadow-sm focus-within:border-[#0071e3] focus-within:ring-2 focus-within:ring-[#0071e3]/25">
          <span className="select-none text-[15px] font-medium text-[#6e6e73]">{typeof window !== 'undefined' ? window.location.host : ''}/u/</span>
          <input
            id={uid}
            value={slug}
            onChange={(e) => setSlug(sanitizeSlug(e.target.value))}
            placeholder="seu-nome"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={30}
            className="min-w-0 flex-1 bg-transparent py-3 text-[15px] font-semibold text-[#1d1d1f] placeholder:font-normal placeholder:text-[#a1a1a6] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#0071e3] px-6 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(0,113,227,0.8)] transition hover:bg-[#0077ed] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3]"
        >
          Criar link grátis
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}


export default function HeroSection({ isDark: _isDark }: { isDark?: boolean }) {
  const reduce = useReducedMotion();
  const [slug, setSlug] = useState('');
  const fade = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: d, ease: [0.22, 1, 0.36, 1] as const } });

  return (
    <section id="top" aria-label="AirNext: seu conteúdo e sua loja em um só link, para pessoas, pets e negócios" className="acc-neon relative overflow-hidden bg-[#fbfbfd] text-[#1d1d1f]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(60% 45% at 50% 0%, rgba(0,113,227,.10) 0%, rgba(0,113,227,0) 70%), radial-gradient(40% 30% at 90% 40%, rgba(90,200,250,.10) 0%, rgba(90,200,250,0) 70%)' }}
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 pb-8 pt-[112px] sm:pt-[128px] lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:pb-24 lg:pt-[148px]">
        <div className="text-center lg:text-left">
          <motion.p {...fade(0)} className="mx-auto mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1d1d1f] shadow-sm lg:mx-0 lg:text-sm">
            <Link2 size={14} className="text-ap-link" aria-hidden="true" />
            Grátis para começar · Sem app
          </motion.p>

          <motion.h1 {...fade(0.05)} className="text-[clamp(2.1rem,7.4vw,4.25rem)] font-bold leading-[1.04] tracking-[-0.04em] lg:text-[clamp(2.6rem,4.4vw,4rem)]">
            Saia na frente com
            <span className="block bg-gradient-to-r from-[#0071e3] to-[#2997ff] bg-clip-text text-transparent">tudo em um só link.</span>
          </motion.h1>

          <motion.p {...fade(0.12)} className="mx-auto mt-5 max-w-xl text-[16px] font-medium leading-relaxed text-[#424245] lg:mx-0 lg:mt-6 lg:text-lg">
            Conteúdo, loja e contatos em uma única página. Crie em minutos e compartilhe onde quiser. <strong className="font-bold text-[#1d1d1f]">Atendemos Balneário Camboriú, Itajaí e região.</strong>
          </motion.p>

          <motion.div {...fade(0.18)}>
            <ClaimAddress slug={slug} setSlug={setSlug} />
          </motion.div>

          <motion.ul {...fade(0.24)} className="mx-auto mt-5 flex flex-wrap justify-center gap-2 lg:justify-start" aria-label="Para quem é">
            {([[User, 'Pessoa'], [PawPrint, 'Pet'], [Briefcase, 'Negócios']] as const).map(([I, t]) => (
              <li key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-[#1d1d1f] shadow-sm ring-1 ring-black/10 lg:text-sm">
                <I size={14} className="text-ap-link" aria-hidden="true" />{t}
              </li>
            ))}
          </motion.ul>

          <a href="#entenda" className="mx-auto mt-5 inline-flex min-h-[44px] w-fit items-center gap-1.5 text-[13px] font-semibold text-[#0066cc] hover:underline lg:mx-0 lg:text-sm">
            <Play size={13} aria-hidden="true" /> Ver como funciona
          </a>
        </div>

        <PhoneLive slug={slug} />
      </div>
    </section>
  );
}
