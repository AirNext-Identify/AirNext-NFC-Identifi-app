import { motion } from 'framer-motion';
import { Check, Crown, MessageCircle, Minus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../contexts/AuthContext';
import { PRO_PRICE_LABEL, proWhatsappUrl } from '../../lib/freeBio';
import { FREE_FEATURES, NFC_OPTIONAL_TEXT, PRO_FEATURES, PRO_MODULES, PRO_NFC_OFFER_TEXT, PRO_NFC_OFFER_TITLE } from '../../lib/proPlan';

function PlanCard({ name, price, note, features, pro, children }: {
  name: string; price: string; note: string; features: [string, boolean][]; pro?: boolean; children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col rounded-[28px] p-6 sm:p-8 ${pro ? 'bg-black text-white ring-1 ring-white/10' : 'bg-white ring-1 ring-black/[0.06]'}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[21px] font-semibold tracking-tight">
          {pro && <Crown className="h-5 w-5 text-[#4DB5FF]" aria-hidden="true" />}{name}
        </h3>
        <p className="text-right">
          <span className="block text-[26px] font-bold leading-none tracking-tight">{price}</span>
          <span className={`text-[12px] ${pro ? 'text-white/55' : 'text-[#48484d]'}`}>{note}</span>
        </p>
      </div>
      <ul className="my-6 flex-1 space-y-2.5">
        {features.map(([t, on]) => (
          <li key={t} className={`flex items-start gap-2.5 text-[14px] leading-snug ${on ? '' : pro ? 'text-white/35' : 'text-[#636368]'}`}>
            {on
              ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#30d158]" aria-hidden="true" />
              : <Minus className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
            {t}
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}

/**
 * Assinatura do link na bio (Grátis x Pro) na loja. O fechamento é o mesmo do painel:
 * conversa no WhatsApp e a AirNext libera o Pro na conta depois do pagamento.
 */
export default function ProPlanSection() {
  const { user } = useAuth();
  const wa = proWhatsappUrl({ email: user?.email, name: user?.name });

  return (
    <section id="assinaturas" className="mx-auto mt-14 max-w-6xl scroll-mt-24 px-4 sm:px-6" aria-labelledby="assinaturas-titulo">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '0px 0px -60px 0px' }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="text-[13px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">Planos</p>
        <h2 id="assinaturas-titulo" className="mt-2 max-w-2xl text-[30px] font-bold leading-[1.08] tracking-[-0.02em] sm:text-[44px]">
          Link na bio Pro.
          <span className="block text-[#636368]">{PRO_PRICE_LABEL} por mês.</span>
        </h2>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#48484d] sm:text-[17px]">
          Links ilimitados, cardápio, catálogo e agendamento inteligentes, captação de leads, modo SOS Pet e Sênior, personalização completa e integração com o NFC. Você assina pelo WhatsApp e a AirNext libera o Pro na sua conta.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <PlanCard name="Grátis" price="R$ 0" note="para sempre" features={FREE_FEATURES}>
            <Link to="/comecar" className="flex min-h-[50px] w-full items-center justify-center rounded-full bg-[#f5f5f7] text-[16px] font-semibold text-[#1d1d1f] transition hover:bg-[#e8e8ed] active:scale-[0.98]">
              Criar meu link grátis
            </Link>
          </PlanCard>
          <PlanCard name="Pro" price={PRO_PRICE_LABEL} note="por mês" features={PRO_FEATURES} pro>
            <a
              href={user ? '/dashboard/pro?assinar=1' : wa}
              {...(user ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#4DB5FF] text-[16px] font-semibold text-black transition hover:brightness-110 active:scale-[0.98]"
            >
              <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" /> {user ? 'Pedir o Pro do meu perfil' : 'Assinar pelo WhatsApp'}
            </a>
          </PlanCard>
        </div>

        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="O que o Pro inclui">
          {PRO_MODULES.map(m => (
            <li key={m.key} className="rounded-[22px] bg-white p-5 ring-1 ring-black/[0.06]">
              <p className="text-[15px] font-semibold text-[#1d1d1f]">{m.title}</p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#48484d]">{m.text}</p>
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-[22px] bg-[#4DB5FF]/10 p-5 ring-1 ring-[#4DB5FF]/30">
          <p className="text-[15px] font-semibold text-[#1d1d1f]">{PRO_NFC_OFFER_TITLE}</p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[#515154]">{PRO_NFC_OFFER_TEXT}</p>
          <p className="mt-2 text-[13px] leading-relaxed text-[#48484d]">{NFC_OPTIONAL_TEXT}</p>
        </div>
      </motion.div>
    </section>
  );
}
