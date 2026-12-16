import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Crown, Link2, Nfc, Sparkles } from 'lucide-react';

import { PRO_PRICE_LABEL } from '../../lib/freeBio';
import { PRO_MODULES } from '../../lib/proPlan';
import CadastroCta from './CadastroCta';

interface Props { isDark: boolean }

/** Link na bio (Grátis e Pro) + NFC, em carrossel compacto. */
export default function LinkBioNfcSection({ isDark }: Props) {
  const rail = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  const cards = [
    { icon: Link2, bg: 'bg-[#0071e3] text-white', title: 'Grátis', badge: 'até 6 apps', text: 'Foto, capa, cores e seus apps: Instagram, WhatsApp, iFood…', to: '/comecar', cta: 'Criar meu link' },
    { icon: Crown, bg: 'bg-[#4DB5FF] text-zinc-900', title: 'Pro', badge: `${PRO_PRICE_LABEL}/mês`, text: 'Links ilimitados, sem a marca AirNext e com todos os recursos.', to: '/loja#assinaturas', cta: 'Ver o plano Pro' },
    { icon: Nfc, bg: 'bg-[#1d1d1f] text-white', title: 'Com NFC', badge: '1º mês Pro grátis', text: 'Aproxime o celular do cartão, tag ou pulseira e seu link abre na hora.', to: '/loja', cta: 'Ver produtos' },
    ...PRO_MODULES.filter(m => m.key !== 'nfc' && m.key !== 'links').slice(0, 5).map(m => ({ icon: Sparkles, bg: 'bg-[#e8f1ff] text-[#0071e3]', title: m.title, badge: 'Pro', text: m.text, to: '/loja#assinaturas', cta: 'Saber mais' })),
  ];

  const scrollBy = (d: number) => rail.current?.scrollBy({ left: d * (rail.current.clientWidth * 0.8), behavior: 'smooth' });
  const onScroll = () => {
    const el = rail.current; if (!el) return;
    const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth || 1;
    setActive(Math.min(cards.length - 1, Math.round(el.scrollLeft / (w + 16))));
  };

  const surface = isDark ? 'border-white/10 bg-white/[0.05]' : 'border-black/5 bg-white shadow-[0_18px_40px_-24px_rgba(0,50,120,0.35)]';
  const sub = isDark ? 'text-gray-400' : 'text-[#5b6788]';

  return (
    <section id="link-na-bio" className={`acc-blue overflow-hidden py-14 transition-colors duration-500 md:py-20 ${isDark ? 'bg-[#232326] text-white' : 'bg-[#f5f8ff] text-[#0f1b3d]'}`}>
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="eyebrow mb-2">Link na bio + NFC</p>
            <h2 className="text-[clamp(1.6rem,5.6vw,2.6rem)] font-bold leading-[1.1] tracking-[-0.03em]">Um link só seu. Um toque para abrir.</h2>
          </div>
          <div className="hidden gap-2 sm:flex">
            <button onClick={() => scrollBy(-1)} aria-label="Anterior" className={`flex h-11 w-11 items-center justify-center rounded-full border transition active:scale-90 ${isDark ? 'border-white/15 hover:bg-white/10' : 'border-black/10 bg-white hover:bg-[#eef3ff]'}`}><ChevronLeft size={18} /></button>
            <button onClick={() => scrollBy(1)} aria-label="Próximo" className={`flex h-11 w-11 items-center justify-center rounded-full border transition active:scale-90 ${isDark ? 'border-white/15 hover:bg-white/10' : 'border-black/10 bg-white hover:bg-[#eef3ff]'}`}><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>

      <ul
        ref={rail}
        onScroll={onScroll}
        className="mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-4 [scrollbar-width:none] sm:px-6 lg:px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] [&::-webkit-scrollbar]:hidden"
        aria-label="Planos e recursos do link na bio"
      >
        {cards.map(c => {
          const Icon = c.icon;
          return (
            <li key={c.title} className={`flex min-h-[210px] w-[78%] shrink-0 snap-start flex-col rounded-[26px] border p-5 sm:w-[300px] ${surface}`}>
              <div className="flex items-center justify-between">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.bg}`}><Icon size={18} /></span>
                <span className="rounded-full bg-[#0071e3]/10 px-2.5 py-1 text-[11px] font-bold text-[#0071e3]">{c.badge}</span>
              </div>
              <p className="mt-4 text-[17px] font-bold leading-tight">{c.title}</p>
              <p className={`mt-1.5 line-clamp-3 flex-1 text-[13.5px] leading-relaxed ${sub}`}>{c.text}</p>
              <Link to={c.to} className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 text-[14px] font-semibold text-[#0071e3] hover:underline">
                {c.cta} <ArrowRight size={15} />
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-2 flex items-center justify-center gap-1.5" aria-hidden="true">
        {cards.map((c, i) => <span key={c.title} className={`h-1.5 rounded-full transition-all ${i === active ? 'w-6 bg-[#0071e3]' : 'w-1.5 bg-[#0071e3]/25'}`} />)}
      </div>
      <div className="mx-auto mt-10 max-w-6xl px-5 sm:px-6">
        <CadastroCta label="Crie seu link grátis" tone={isDark ? 'dark' : 'light'} />
      </div>
    </section>
  );
}
