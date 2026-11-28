import { motion } from 'framer-motion';
import { Check, Crown, MessageCircle, Minus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../contexts/AuthContext';
import { PRO_PRICE_LABEL, proWhatsappUrl } from '../../lib/freeBio';
import { FREE_FEATURES, PRO_FEATURES } from '../../lib/proPlan';

function PlanCard({ name, price, note, features, pro, children }: {
  name: string; price: string; note: string; features: [string, boolean][]; pro?: boolean; children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col rounded-[28px] p-6 sm:p-8 ${pro ? 'bg-black text-white ring-1 ring-white/10' : 'bg-white ring-1 ring-black/[0.06]'}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[21px] font-semibold tracking-tight">
          {pro && <Crown className="h-5 w-5 text-[#FF8A1F]" aria-hidden="true" />}{name}
        </h3>
        <p className="text-right">
          <span className="block text-[26px] font-bold leading-none tracking-tight">{price}</span>
          <span className={`text-[12px] ${pro ? 'text-white/55' : 'text-[#6e6e73]'}`}>{note}</span>
        </p>
      </div>
      <ul className="my-6 flex-1 space-y-2.5">
        {features.map(([t, on]) => (
          <li key={t} className={`flex items-start gap-2.5 text-[14px] leading-snug ${on ? '' : pro ? 'text-white/35' : 'text-[#86868b]'}`}>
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
        <p className="text-[13px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">Assinaturas</p>
        <h2 id="assinaturas-titulo" className="mt-2 max-w-2xl text-[30px] font-bold leading-[1.08] tracking-[-0.02em] sm:text-[44px]">
          Link na bio Pro.
          <span className="block text-[#86868b]">{PRO_PRICE_LABEL} por mês.</span>
        </h2>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#6e6e73] sm:text-[17px]">
          Mais links, redes sociais com ícones, sem a marca AirNext e relatório completo de acessos. Você assina pelo WhatsApp e a AirNext libera o Pro na sua conta.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <PlanCard name="Grátis" price="R$ 0" note="para sempre" features={FREE_FEATURES}>
            <Link to="/comecar" className="flex min-h-[50px] w-full items-center justify-center rounded-full bg-[#f5f5f7] text-[16px] font-semibold text-[#1d1d1f] transition hover:bg-[#e8e8ed] active:scale-[0.98]">
              Criar meu link grátis
            </Link>
          </PlanCard>
          <PlanCard name="Pro" price={PRO_PRICE_LABEL} note="por mês" features={PRO_FEATURES} pro>
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#FF8A1F] text-[16px] font-semibold text-black transition hover:brightness-110 active:scale-[0.98]"
            >
              <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" /> Assinar pelo WhatsApp
            </a>
          </PlanCard>
        </div>

        <p className="mt-4 text-center text-[12.5px] text-[#6e6e73]">
          O Pro é só digital: não inclui NFC nem plaquinha. Para NFC, escolha um produto acima.
        </p>
      </motion.div>
    </section>
  );
}
