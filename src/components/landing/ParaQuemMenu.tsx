import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

/**
 * Aba "Para quem" do menu da landing.
 *  - <ParaQuemDropdown/>: painel suspenso no menu do desktop (abre por clique, por foco ou ao passar o mouse).
 *  - <ParaQuemAccordion/>: a mesma lista, sanfonada, para o menu mobile.
 * Para incluir ou tirar um público, edite só PARA_QUEM.
 */

export const PARA_QUEM: { title: string; desc: string; slug: string }[] = [
  { title: 'Comediantes e humoristas', desc: 'Agenda por cidade, ingresso e contratação', slug: 'comediantes' },
  { title: 'Criadores de conteúdo', desc: 'Redes, mídia kit e parcerias', slug: 'criadores' },
  { title: 'Restaurantes e confeitarias', desc: 'Cardápio, encomendas e reservas', slug: 'restaurantes' },
  { title: 'Lojas e marcas', desc: 'Vitrine, cupom e WhatsApp da equipe', slug: 'lojas' },
  { title: 'Pequenas e médias empresas', desc: 'WhatsApp da equipe, unidades e orçamento', slug: 'pequenas-e-medias-empresas' },
  { title: 'Eventos e produtoras', desc: 'Ingressos, datas, provas e público', slug: 'eventos' },
  { title: 'Professores e escolas', desc: 'Materiais, aulas, matrículas e e-mails', slug: 'professores' },
  { title: 'Músicos e bandas', desc: 'Lançamentos, shows e apoio por Pix', slug: 'musicos' },
  { title: 'Saúde e bem-estar', desc: 'Consultas, planos e materiais', slug: 'saude-e-bem-estar' },
  { title: 'Salões e beleza', desc: 'Serviços, horários e localização', slug: 'beleza' },
  { title: 'Corretores de imóveis', desc: 'Imóveis, visitas e captação', slug: 'corretores-de-imoveis' },
  { title: 'Fotógrafos', desc: 'Portfólio, orçamento e guias', slug: 'fotografos' },
  { title: 'Podcasts e escritores', desc: 'Episódios, textos e lista de e-mails', slug: 'podcasts' },
  { title: 'Ateliês e artesanato', desc: 'Peças, encomendas e Pix', slug: 'ateliers' },
  { title: 'Modelos e atores', desc: 'Fotos, composite e agência', slug: 'modelos' },
  { title: 'Arquitetos e designers', desc: 'Portfólio, formulário e consultoria', slug: 'arquitetos' },
];

// Nada aqui leva para fora do site: os itens só rolam até a seção de recursos da própria landing.
const SEE_ALL_HREF = '#para-todos';
const hrefOf = (_slug: string) => '#para-todos';

/* ───────────── desktop ───────────── */
export function ParaQuemDropdown({ dark }: { dark: boolean }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const openNow = () => { window.clearTimeout(closeTimer.current); setOpen(true); };
  const closeSoon = () => { window.clearTimeout(closeTimer.current); closeTimer.current = window.setTimeout(() => setOpen(false), 120); };

  return (
    <div ref={wrap} className="relative" onMouseEnter={openNow} onMouseLeave={closeSoon}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(o => !o)}
        className={`relative inline-flex items-center gap-1 px-3.5 py-2 text-[12.5px] font-semibold tracking-tight rounded-full transition-colors ${
          dark ? 'text-gray-400 hover:text-white hover:bg-white/[0.06]' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-900/[0.04]'
        } ${open ? (dark ? 'text-white bg-white/[0.06]' : 'text-gray-900 bg-gray-900/[0.04]') : ''}`}
      >
        Para quem
        <ChevronDown size={13} aria-hidden="true" className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute left-1/2 top-full z-[70] w-[min(720px,92vw)] -translate-x-1/2 pt-3"
        >
          <div
            className={`max-h-[min(70vh,560px)] overflow-y-auto rounded-3xl border p-3 shadow-2xl backdrop-blur-2xl ${
              dark ? 'border-white/10 bg-[#121212]/95 text-white' : 'border-gray-200 bg-white/95 text-gray-900'
            }`}
          >
            <ul className="grid grid-cols-2 gap-1">
              {PARA_QUEM.map(item => (
                <li key={item.slug}>
                  <a
                    href={hrefOf(item.slug)}
                    onClick={() => setOpen(false)}
                    className={`block rounded-2xl px-3.5 py-2.5 transition-colors ${dark ? 'hover:bg-white/[0.07]' : 'hover:bg-gray-900/[0.05]'}`}
                  >
                    <span className="block text-[13.5px] font-semibold leading-tight">{item.title}</span>
                    <span className={`mt-0.5 block text-[12px] leading-snug ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{item.desc}</span>
                  </a>
                </li>
              ))}
            </ul>
            <div className={`mt-2 flex flex-wrap items-center justify-between gap-2 border-t px-3.5 pt-3 pb-1 text-[12.5px] ${dark ? 'border-white/10 text-gray-400' : 'border-gray-100 text-gray-500'}`}>
              <span>Não achou o seu?</span>
              <a href={SEE_ALL_HREF} onClick={() => setOpen(false)} className="inline-flex items-center gap-1 font-semibold text-[#0071e3] hover:underline">
                Veja tudo o que dá para fazer <ChevronRight size={13} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────── mobile (sanfona dentro do menu) ───────────── */
export function ParaQuemAccordion({ dark, onNavigate }: { dark: boolean; onNavigate?: () => void }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const line = dark ? 'border-white/10' : 'border-gray-100';

  return (
    <div className={`border-b ${line}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(o => !o)}
        className={`flex w-full items-center justify-between py-3 text-lg font-semibold ${dark ? 'text-white' : 'text-gray-900'}`}
      >
        Para quem
        <ChevronDown size={18} aria-hidden="true" className={`transition-transform duration-200 ${open ? 'rotate-180' : ''} ${dark ? 'text-gray-500' : 'text-gray-400'}`} />
      </button>
      {open && (
        <div id={panelId} className="pb-3">
          <ul className="flex flex-col">
            {PARA_QUEM.map(item => (
              <li key={item.slug}>
                <a href={hrefOf(item.slug)} onClick={onNavigate} className={`block rounded-xl px-2 py-2.5 ${dark ? 'active:bg-white/[0.07]' : 'active:bg-gray-900/[0.05]'}`}>
                  <span className={`block text-[15px] font-semibold ${dark ? 'text-white' : 'text-gray-900'}`}>{item.title}</span>
                  <span className={`block text-[13px] ${dark ? 'text-gray-400' : 'text-gray-500'}`}>{item.desc}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className={`px-2 pt-2 text-[13px] ${dark ? 'text-gray-400' : 'text-gray-500'}`}>
            Não achou o seu?{' '}
            <a href={SEE_ALL_HREF} onClick={onNavigate} className="font-semibold text-[#0071e3]">Veja tudo o que dá para fazer</a>
          </p>
        </div>
      )}
    </div>
  );
}
