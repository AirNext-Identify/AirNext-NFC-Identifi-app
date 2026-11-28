import { Link } from 'react-router-dom';
import { ArrowRight, Check, Crown, Link2, Nfc, Sparkles } from 'lucide-react';

import { PRO_PRICE_LABEL } from '../../lib/freeBio';
import { NFC_OPTIONAL_TEXT, PRO_MODULES, PRO_NFC_OFFER_TEXT, PRO_NFC_OFFER_TITLE } from '../../lib/proPlan';

interface Props { isDark: boolean }

/** Destaque do link na bio (Grátis e Pro) e da integração com os produtos NFC. */
export default function LinkBioNfcSection({ isDark }: Props) {
  const card = isDark ? 'border-white/10 bg-white/[0.04]' : 'border-gray-100 bg-[#f5f5f7]';
  const sub = isDark ? 'text-gray-400' : 'text-gray-600';

  return (
    <section
      id="link-na-bio"
      className={`acc-blue py-20 md:py-28 overflow-hidden transition-colors duration-500 ${isDark ? 'bg-[#232326] text-white' : 'bg-white text-gray-900'}`}
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-3xl">
          <p className="eyebrow mb-3">Link na bio + NFC</p>
          <h2 className="h2-apple mb-5">Um link só seu, com todos os seus apps. E um toque para abrir.</h2>
          <p className={`text-lg leading-relaxed ${sub}`}>
            Comece grátis com até 6 apps e links de qualquer tipo. No Pro, os links são ilimitados e você ganha cardápio, catálogo
            inteligente, agendamento inteligente, captação de leads, modo SOS Pet, modo Sênior e personalização completa.
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          <div className={`rounded-3xl border p-6 ${card}`}>
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0071e3] text-white"><Link2 size={19} /></span>
            <p className="text-lg font-semibold">Grátis</p>
            <p className={`mt-1 text-[14px] leading-relaxed ${sub}`}>Foto, capa, cores e até 6 apps e links. Busque o seu app (Instagram, WhatsApp, iFood…) ou escolha um ícone no Estúdio.</p>
            <Link to="/comecar" className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-[#0071e3] hover:underline">
              Criar meu link grátis <ArrowRight size={16} />
            </Link>
          </div>
          <div className={`rounded-3xl border p-6 ${card}`}>
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#4DB5FF] text-zinc-900"><Crown size={19} /></span>
            <p className="text-lg font-semibold">Pro <span className="text-[15px] font-medium text-[#0071e3]">{PRO_PRICE_LABEL}/mês</span></p>
            <p className={`mt-1 text-[14px] leading-relaxed ${sub}`}>Apps e links ilimitados, sem a marca AirNext e com todos os recursos abaixo.</p>
            <Link to="/loja#assinaturas" className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-[#0071e3] hover:underline">
              Ver o plano Pro <ArrowRight size={16} />
            </Link>
          </div>
          <div className={`rounded-3xl border p-6 ${card}`}>
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#1d1d1f] text-white"><Nfc size={19} /></span>
            <p className="text-lg font-semibold">Integração com NFC</p>
            <p className={`mt-1 text-[14px] leading-relaxed ${sub}`}>Aproximou o celular do cartão, tag, pulseira ou plaquinha AirNext e o seu link abre na hora.</p>
            <Link to="/loja" className="mt-5 inline-flex min-h-[44px] items-center gap-2 text-[15px] font-semibold text-[#0071e3] hover:underline">
              Conhecer os produtos <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="O que o Pro inclui">
          {PRO_MODULES.filter(m => m.key !== 'nfc').map(m => (
            <li key={m.key} className={`flex gap-3 rounded-2xl border p-4 ${card}`}>
              <Check size={18} className="mt-0.5 shrink-0 text-[#30d158]" aria-hidden="true" />
              <div>
                <p className="text-[14.5px] font-semibold">{m.title}</p>
                <p className={`mt-0.5 text-[13px] leading-relaxed ${sub}`}>{m.text}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col gap-2 rounded-3xl bg-[#4DB5FF]/10 p-6 ring-1 ring-[#4DB5FF]/30 md:flex-row md:items-center md:justify-between md:gap-8">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[16px] font-semibold"><Sparkles size={18} className="text-[#0071e3]" aria-hidden="true" />{PRO_NFC_OFFER_TITLE}</p>
            <p className={`mt-1 text-[14px] leading-relaxed ${sub}`}>{PRO_NFC_OFFER_TEXT}</p>
            <p className={`mt-1.5 text-[13px] leading-relaxed ${sub}`}>{NFC_OPTIONAL_TEXT}</p>
          </div>
          <Link to="/loja" className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#0071e3] px-6 text-[15px] font-semibold text-white hover:bg-[#0077ed]">
            Ver produtos NFC <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
