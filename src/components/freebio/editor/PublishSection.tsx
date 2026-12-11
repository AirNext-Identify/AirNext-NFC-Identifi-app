import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Crown, ExternalLink } from 'lucide-react';

import LinkBioStats from '../LinkBioStats';
import VerificationCard from '../../dashboard/VerificationCard';
import { PRO_PRICE_LABEL } from '../../../lib/freeBio';
import type { BioLink } from '../../../lib/appsCatalog';
import { useToast } from '../../Toast';
import type { BioDraft } from './useBioDraft';
import { Block, Panel } from './ui';

export default function PublishSection({ d, product }: { d: BioDraft; product: any }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/u/${product.slug}`;
  const links = (d.data.linksLivres || []) as BioLink[];

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { toast.show('Copie o link manualmente.', 'error'); }
  };

  return (
    <Panel title="Link e resultados" description="Copie seu link, cole no Instagram ou TikTok e acompanhe os cliques.">
      <div className="dash-light rounded-3xl p-3 shadow-sm ring-1 ring-black/5">
      <Block title="Seu link">
        <div className="flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 basis-56 truncate rounded-xl bg-white/5 px-4 py-3 text-sm text-brand-400">{url}</code>
          <button onClick={copy} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copiado' : 'Copiar'}
          </button>
          <Link to={`/u/${product.slug}`} target="_blank" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-semibold text-zinc-300 hover:bg-white/5">
            <ExternalLink className="h-4 w-4" /> Abrir
          </Link>
        </div>
      </Block>
      </div>

      <LinkBioStats productId={product.id} links={links} pro={d.pro} />

      <VerificationCard product={product} />

      {d.pro ? (
        <div className="dash-light flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-[#4DB5FF]/30 bg-[#4DB5FF]/10 p-4">
          <Crown className="h-5 w-5 shrink-0 text-[#7CC8FF]" />
          <p className="min-w-0 flex-1 basis-48 text-sm text-[#D6EDFF]">Você é <b>AirNext Pro</b>: sem marca AirNext, apps e links ilimitados, cardápio, catálogo, agendamento e mais.</p>
          <Link to="/dashboard/pro" className="text-xs font-semibold text-[#7CC8FF] hover:underline">Assinatura</Link>
        </div>
      ) : (
        <div className="dash-light overflow-hidden rounded-2xl border border-[#4DB5FF]/30 bg-gradient-to-br from-[#4DB5FF]/15 via-[#4DB5FF]/5 to-transparent p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4DB5FF] text-zinc-900"><Crown className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-white">Libere tudo com o AirNext Pro <span className="ml-1 text-sm font-semibold text-[#7CC8FF]">{PRO_PRICE_LABEL}/mês</span></p>
              <p className="mt-0.5 text-sm text-zinc-400">Você está no plano grátis. Com o Pro você ganha:</p>
            </div>
          </div>
          <ul className="mt-4 grid gap-2 text-sm text-zinc-200 sm:grid-cols-2">
            {['Review de quantos acessos você teve', 'Desempenho de cada botão (onde mais clicam)', 'Sem a marca AirNext na página', 'Apps e links ilimitados (hoje: 6)', 'Cardápio, catálogo inteligente e agendamento inteligente', 'Captação de leads', 'Modo SOS Pet e modo Sênior', 'Personalização completa', 'Aparelhos, horários e cidades dos visitantes'].map(t => (
              <li key={t} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7CC8FF]" />{t}</li>
            ))}
          </ul>
          <Link to="/dashboard/pro" className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#4DB5FF] font-bold text-zinc-900 transition hover:bg-[#7CC8FF]">
            <Crown className="h-4 w-4" /> Assinar o Pro
          </Link>
        </div>
      )}

      {!d.pro && (
        <p className="text-center text-xs text-zinc-600">
          A marca AirNext aparece no topo e no rodapé do link grátis. Quer um perfil completo com NFC?{' '}
          <Link to="/loja" className="text-brand-400 hover:underline">Conheça os produtos</Link>.
        </p>
      )}
    </Panel>
  );
}
