import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Crown, MessageCircle, Minus } from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { PRO_PRICE_LABEL, isLinkBio, isProBio, proWhatsappUrl } from '../../lib/freeBio';
import { FREE_FEATURES, NFC_OPTIONAL_TEXT, PRO_FEATURES, PRO_MODULES, PRO_NFC_OFFER_TEXT, PRO_NFC_OFFER_TITLE } from '../../lib/proPlan';

interface Sub { status: string; provider: string | null; current_period_end: string | null; cancel_at_period_end: boolean | null }

/** Assinatura AirNext Pro: comparação, assinar e gerenciar. O plano só muda quando o servidor confirma o pagamento. */
export default function ProPage() {
  const { user, products } = useAuth();
  const [params] = useSearchParams();
  const bio = products.find(p => isLinkBio(p));
  const pro = isProBio(bio);
  const [sub, setSub] = useState<Sub | null>(null);
  const highlight = params.get('assinar') === '1';

  useEffect(() => {
    if (!user) return;
    void (async () => {
      const { data } = await supabase.from('subscriptions').select('status, provider, current_period_end, cancel_at_period_end').eq('user_id', user.id).eq('plan', 'PRO').maybeSingle();
      setSub((data as Sub) || null);
    })();
  }, [user, pro]);

  if (!bio) {
    return (
      <div className="mx-auto max-w-lg glass rounded-2xl p-8 text-center">
        <Crown className="mx-auto mb-3 h-10 w-10 text-[#7CC8FF]" />
        <h1 className="text-xl font-bold text-white">Primeiro, escolha o seu endereço</h1>
        <p className="mt-2 text-sm text-zinc-500">O Pro é do seu link na bio. Crie o link e depois assine.</p>
        <Link to="/comecar" className="mt-5 inline-flex min-h-[48px] items-center rounded-xl bg-brand-600 px-6 font-semibold text-white hover:bg-brand-700">Começar</Link>
      </div>
    );
  }

  const until = sub?.current_period_end ? new Date(sub.current_period_end).toLocaleDateString('pt-BR') : '';
  const legacy = sub?.provider === 'legacy';
  const wa = proWhatsappUrl({ slug: bio.slug, email: user?.email, name: user?.name });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">AirNext Pro</h1>
        <p className="mt-1 text-sm text-zinc-500">Links ilimitados, cardápio, catálogo, agendamento, leads e muito mais, por {PRO_PRICE_LABEL} ao mês.</p>
      </div>

      {!pro && (
        <ol className={`grid gap-3 rounded-2xl border p-4 text-sm sm:grid-cols-3 ${highlight ? 'border-[#4DB5FF]/40 bg-[#4DB5FF]/5' : 'border-white/10 bg-white/[0.03]'}`}>
          {['Toque em "Assinar pelo WhatsApp"', 'Combine o pagamento com a gente', 'Liberamos o Pro na sua conta em instantes'].map((t, i) => (
            <li key={t} className="flex items-start gap-3 text-zinc-300">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4DB5FF] text-xs font-bold text-zinc-900">{i + 1}</span>{t}
            </li>
          ))}
        </ol>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Plan name="Grátis" price="R$ 0" features={FREE_FEATURES} current={!pro}>
          {!pro && <p className="text-center text-xs text-zinc-500">Seu plano atual</p>}
        </Plan>
        <Plan name="Pro" price={`${PRO_PRICE_LABEL}/mês`} features={PRO_FEATURES} highlight current={pro}>
          {pro ? (
            <div className="space-y-1 text-center">
              <p className="text-sm font-semibold text-[#7CC8FF]">Seu plano atual</p>
              {legacy && <p className="text-xs text-zinc-400">Cortesia por você ter um produto AirNext NFC ativado.</p>}
              {!legacy && until && <p className="text-xs text-zinc-400">Ativo até {until}</p>}
              {!legacy && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-block pt-1 text-xs text-zinc-400 underline hover:text-white">Renovar ou falar com a AirNext</a>}
            </div>
          ) : (
            <a href={wa} target="_blank" rel="noopener noreferrer"
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#4DB5FF] font-bold text-zinc-900 transition hover:bg-[#7CC8FF]">
              <MessageCircle className="h-4 w-4" /> Assinar pelo WhatsApp
            </a>
          )}
        </Plan>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-500">O que o Pro inclui</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {PRO_MODULES.map(m => (
            <li key={m.key} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm font-bold text-white">{m.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">{m.text}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-[#4DB5FF]/30 bg-[#4DB5FF]/10 p-4">
        <p className="text-sm font-bold text-white">{PRO_NFC_OFFER_TITLE}</p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-300">{PRO_NFC_OFFER_TEXT}</p>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">{NFC_OPTIONAL_TEXT} <Link to="/loja" className="text-brand-400 hover:underline">Ver produtos NFC</Link>.</p>
      </div>
    </div>
  );
}

function Plan({ name, price, features, highlight, current, children }: {
  name: string; price: string; features: [string, boolean][]; highlight?: boolean; current?: boolean; children?: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col rounded-3xl border p-6 ${highlight ? 'border-[#4DB5FF]/40 bg-gradient-to-b from-[#4DB5FF]/10 to-transparent' : 'border-white/10 bg-white/[0.03]'} ${current ? 'ring-1 ring-white/20' : ''}`}>
      <div className="flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">{highlight && <Crown className="h-4 w-4 text-[#7CC8FF]" />}{name}</h2>
        <span className="text-xl font-extrabold text-white">{price}</span>
      </div>
      <ul className="my-5 flex-1 space-y-2.5">
        {features.map(([t, on]) => (
          <li key={t} className={`flex items-start gap-2 text-sm ${on ? 'text-zinc-200' : 'text-zinc-600'}`}>
            {on ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> : <Minus className="mt-0.5 h-4 w-4 shrink-0" />}{t}
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
