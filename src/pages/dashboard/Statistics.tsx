import { TrendBadge, trendColor } from '@/components/ui/Trend';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { profileLabels } from '../../lib/profileLabel';
import { BarChart3, Eye, TrendingUp, Smartphone, Monitor, Link2, Wifi, Zap, Calendar, Layers, ExternalLink } from 'lucide-react';

function StatRow({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <p className="text-xs text-zinc-400 w-24 shrink-0 truncate">{label}</p>
      <div className="flex-1 bg-white/5 rounded-full h-2 overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs font-bold text-white w-8 text-right shrink-0">{value}</p>
    </div>
  );
}

export default function Statistics({ productId, embedded = false }: { productId?: string; embedded?: boolean } = {}) {
  const { products, visits: allRows } = useAuth();
  // Cada visita e cada clique em botão ficam na mesma tabela: acessos = linhas sem ação; cliques = linhas com ação.
  const allVisits = allRows.filter(v => !v.action);
  const allClicks = allRows.filter(v => !!v.action);

  // Estatísticas separadas por perfil: ?perfil=ID filtra tudo da página; sem ele, mostra todos os perfis juntos.
  const [params, setParams] = useSearchParams();
  const activeProducts = products.filter(p => p.status === 'ATIVO');
  const labelMap = profileLabels(products);
  const profileName = (p: { id: string }) => labelMap[p.id]?.title || 'Perfil';
  const wanted = productId ?? params.get('perfil');
  const selected = (embedded ? products.find(p => p.id === wanted) : activeProducts.find(p => p.id === wanted)) || null;
  const selectProfile = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('perfil', id); else next.delete('perfil');
    setParams(next, { replace: true });
  };
  const visits = selected ? allVisits.filter(v => v.productId === selected.id) : allVisits;
  const clicks = selected ? allClicks.filter(v => v.productId === selected.id) : allClicks;
  const ctr = visits.length > 0 ? Math.round((clicks.length / visits.length) * 100) : 0;

  const totalViews = visits.length;

  const now = new Date();
  const today = visits.filter(v => new Date(v.createdAt).toDateString() === now.toDateString()).length;
  const week = visits.filter(v => {
    const d = new Date(v.createdAt);
    return (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24) <= 7;
  }).length;
  const month = visits.filter(v => {
    const d = new Date(v.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  // Períodos anteriores (para mostrar alta/queda)
  const DAY = 1000 * 60 * 60 * 24;
  const ageDays = (v: { createdAt: string }) => (now.getTime() - new Date(v.createdAt).getTime()) / DAY;
  const yesterday = visits.filter(v => { const d = new Date(now); d.setDate(d.getDate() - 1); return new Date(v.createdAt).toDateString() === d.toDateString(); }).length;
  const prevWeek = visits.filter(v => ageDays(v) > 7 && ageDays(v) <= 14).length;
  const prevMonth = visits.filter(v => { const d = new Date(v.createdAt); const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1); return d.getMonth() === pm.getMonth() && d.getFullYear() === pm.getFullYear(); }).length;
  const last30 = visits.filter(v => ageDays(v) <= 30).length;
  const prev30 = visits.filter(v => ageDays(v) > 30 && ageDays(v) <= 60).length;

  const mobileVisits = visits.filter(v => v.device === 'mobile').length;
  const desktopVisits = visits.filter(v => v.device !== 'mobile').length;

  const byType = {
    nfc: visits.filter(v => v.type === 'nfc').length,
    qr: visits.filter(v => v.type === 'qr').length,
    link: visits.filter(v => v.type === 'link').length,
  };

  // Cliques por ação
  const actionLabels: Record<string, string> = {
    whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook',
    tiktok: 'TikTok', linkedin: 'LinkedIn', youtube: 'YouTube',
    twitter: 'X / Twitter', telegram: 'Telegram', github: 'GitHub',
    phone: 'Telefone', email: 'E-mail', site: 'Site', share: 'Compartilhar',
    save_contact: 'Salvar Contato',
  };
  const clicksByAction = Array.from(new Set(clicks.map(v => v.action as string)))
    .map(key => ({
      key,
      label: actionLabels[key] || key.replace(/[_-]+/g, ' ').replace(/^\w/, c => c.toUpperCase()),
      value: clicks.filter(v => v.action === key).length,
    }))
    .filter(r => r.value > 0)
    .sort((a, b) => b.value - a.value);
  const maxAction = Math.max(...clicksByAction.map(r => r.value), 1);

  // Last 7 days chart data
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const label = d.toLocaleDateString('pt-BR', { weekday: 'short' });
    const count = visits.filter(v => new Date(v.createdAt).toDateString() === d.toDateString()).length;
    return { label, count };
  });
  const maxDay = Math.max(...last7Days.map(d => d.count), 1);

  // Per product
  const productStats = activeProducts.map(p => ({
    id: p.id,
    name: profileName(p),
    views: allVisits.filter(v => v.productId === p.id).length,
    category: p.category || 'PERSONAL',
  }));
  const maxProd = Math.max(...productStats.map(p => p.views), 1);

  const catColors: Record<string, string> = {
    PERSONAL: 'bg-neon-500',
    BUSINESS: 'bg-zinc-400',
    PET: 'bg-orange-500',
    KIDS: 'bg-red-400',
    SENIOR: 'bg-teal-400',
    TEA: 'bg-white',
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-10">
      {!embedded && <div>
        <h1 className="text-xl font-black text-white">Estatísticas</h1>
        <p className="text-zinc-500 text-sm mt-0.5">{selected ? <>Acessos de <strong className="text-zinc-300">{profileName(selected)}</strong></> : 'Acompanhe os acessos aos seus perfis'}</p>
      </div>}

      {/* Seletor de perfil: analisa cada perfil separadamente ou todos juntos */}
      {!embedded && activeProducts.length > 1 && (
        <div role="tablist" aria-label="Escolher perfil" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button type="button" role="tab" aria-selected={!selected} onClick={() => selectProfile(null)}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${!selected ? 'border-[#4DB5FF] bg-[#4DB5FF]/15 text-white' : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'}`}>
            <Layers className="h-4 w-4" aria-hidden="true" /> Todos os perfis
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">{allVisits.length}</span>
          </button>
          {activeProducts.map(p => {
            const on = selected?.id === p.id;
            const n = allVisits.filter(v => v.productId === p.id).length;
            return (
              <button key={p.id} type="button" role="tab" aria-selected={on} onClick={() => selectProfile(p.id)}
                className={`flex min-h-[44px] max-w-[220px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${on ? 'border-[#4DB5FF] bg-[#4DB5FF]/15 text-white' : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'}`}>
                <span className="truncate">{profileName(p)}</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px]">{n}</span>
              </button>
            );
          })}
        </div>
      )}
      {selected && !embedded && (
        <a href={selected.slug ? `/u/${selected.slug}` : `/dashboard/perfil/${selected.id}`} target={selected.slug ? '_blank' : undefined} rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7CC8FF] hover:underline">
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> {selected.slug ? `Abrir /u/${selected.slug}` : 'Abrir perfil'}
        </a>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Acessos', value: totalViews, icon: Eye, color: 'bg-[#4DB5FF]/15 ring-[#4DB5FF]/30', fg: 'text-[#7CC8FF]', sub: selected ? 'este perfil' : 'todos os perfis', trend: [last30, prev30, 'últ. 30 dias'] },
          { label: 'Cliques', value: clicks.length, icon: Zap, color: 'bg-white/10 ring-white/15', fg: 'text-white', sub: `${ctr}% dos acessos clicam` },
          { label: 'Hoje', value: today, icon: Calendar, color: 'bg-white/10 ring-white/15', fg: 'text-white', sub: 'visualizações hoje', trend: [today, yesterday, 'vs. ontem'] },
          { label: 'Última Semana', value: week, icon: TrendingUp, color: 'bg-[#2997ff]/15 ring-[#2997ff]/30', fg: 'text-[#9fd2ff]', sub: '7 dias', trend: [week, prevWeek, 'vs. 7 dias antes'] },
          { label: 'Este Mês', value: month, icon: BarChart3, color: 'bg-[#0071e3]/20 ring-[#0071e3]/40', fg: 'text-[#7CC8FF]', sub: new Date().toLocaleString('pt-BR', { month: 'long' }), trend: [month, prevMonth, 'vs. mês anterior'] },
        ].map(card => (
          <div key={card.label} className="glass rounded-2xl p-3 sm:p-4 flex items-center gap-3 min-w-0">
            <div className={`h-10 w-10 rounded-xl ring-1 ${card.color} flex items-center justify-center shrink-0`}>
              <card.icon className={`h-5 w-5 ${(card as any).fg || 'text-white'}`} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider truncate">{card.label}</p>
              <p className="text-2xl font-black text-white leading-tight">{card.value}</p>
              <p className="text-[10px] text-zinc-400">{card.sub}</p>
              {(card as any).trend && <TrendBadge cur={(card as any).trend[0]} prev={(card as any).trend[1]} label={(card as any).trend[2]} className="mt-0.5 !text-[10px]" />}
            </div>
          </div>
        ))}
      </div>

      {/* Daily chart - last 7 days */}
      <div className="glass rounded-2xl p-4 sm:p-6">
        <p className="text-xs font-bold text-white mb-4">Acessos — Últimos 7 dias <span className="ml-2 font-normal text-[10px] text-zinc-500"><span style={{ color: '#3B9EFF' }}>■</span> subiu · <span style={{ color: '#FF453A' }}>■</span> caiu vs. dia anterior</span></p>
        {visits.length === 0 ? (
          <div className="h-28 sm:h-40 lg:h-48 flex items-end justify-around gap-1.5 sm:gap-3 mb-2">
            {last7Days.map(d => (
              <div key={d.label} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full bg-white/5 rounded-t-lg" style={{ height: '80px' }} />
                <span className="text-[8px] text-zinc-700">{d.label}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="h-28 sm:h-40 lg:h-48 flex items-end justify-around gap-1.5 sm:gap-3 mb-2">
            {last7Days.map((d, di) => {
              const prevCount = di === 0 ? d.count : last7Days[di - 1].count;
              const barColor = trendColor(d.count, prevCount);
              const pct = Math.max((d.count / maxDay) * 100, d.count > 0 ? 8 : 4);
              return (
                <div key={d.label} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[8px] text-zinc-500 font-bold">{d.count || ''}</span>
                  <div className="w-full rounded-t-lg transition-all"
                    style={{ height: `${pct}%`, minHeight: d.count > 0 ? '8px' : '4px', opacity: d.count > 0 ? 1 : 0.3, background: `linear-gradient(to top, ${barColor}99, ${barColor})` }} />
                  <span className="text-[8px] text-zinc-600 capitalize">{d.label}</span>
                </div>
              );
            })}
          </div>
        )}
        {visits.length === 0 && (
          <p className="text-center text-xs text-zinc-600 py-2">Nenhum acesso registrado ainda</p>
        )}
      </div>

      {/* Device & Type breakdown */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
        <div className="glass rounded-2xl p-4 space-y-3">
          <p className="text-xs font-bold text-white">Dispositivos</p>
          <div className="flex items-end gap-3">
            <div className="flex-1 text-center">
              <div className="h-16 bg-white/[0.07] rounded-xl flex items-end justify-center pb-2 mb-1" style={{ background: `linear-gradient(to top, rgba(77,181,255,0.4) ${mobileVisits/(mobileVisits+desktopVisits||1)*100}%, transparent 0)` }}>
                <Smartphone className="h-5 w-5 text-zinc-300" />
              </div>
              <p className="text-lg font-black text-white">{mobileVisits}</p>
              <p className="text-[9px] text-zinc-600">Mobile</p>
            </div>
            <div className="flex-1 text-center">
              <div className="h-16 bg-white/10 rounded-xl flex items-end justify-center pb-2 mb-1" style={{ background: `linear-gradient(to top, rgba(245,245,247,0.35) ${desktopVisits/(mobileVisits+desktopVisits||1)*100}%, transparent 0)` }}>
                <Monitor className="h-5 w-5 text-zinc-200" />
              </div>
              <p className="text-lg font-black text-white">{desktopVisits}</p>
              <p className="text-[9px] text-zinc-600">Desktop</p>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-4 space-y-3">
          <p className="text-xs font-bold text-white">Tipo de Acesso</p>
          <div className="space-y-2">
            {[
              { label: 'NFC', value: byType.nfc, icon: Wifi, color: 'text-neon-400' },
              { label: 'QR Code', value: byType.qr, icon: Zap, color: 'text-[#7CC8FF]' },
              { label: 'Link', value: byType.link, icon: Link2, color: 'text-zinc-200' },
            ].map(t => (
              <div key={t.label} className="flex items-center gap-2">
                <t.icon className={`h-3.5 w-3.5 shrink-0 ${t.color}`} />
                <div className="flex-1 bg-white/5 rounded-full h-1.5">
                  <div className={`h-full rounded-full bg-gradient-to-r ${t.label === 'NFC' ? 'from-neon-500 to-neon-500' : t.label === 'QR Code' ? 'from-orange-500 to-orange-500' : 'from-zinc-300 to-white'}`}
                    style={{ width: `${visits.length > 0 ? (t.value / visits.length) * 100 : 0}%` }} />
                </div>
                <span className="text-xs font-bold text-white w-6 text-right">{t.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-2">
        {/* Clicks by action */}
        {clicksByAction.length > 0 && (
          <div className="glass rounded-2xl p-4">
            <p className="text-xs font-bold text-white mb-4">Cliques por Canal</p>
            <div className="space-y-3">
              {clicksByAction.map(r => (
                <StatRow key={r.key} label={r.label} value={r.value} max={maxAction} color="bg-neon-500" />
              ))}
            </div>
          </div>
        )}

        {/* Per profile stats */}
        {!embedded && productStats.length > 0 && (
          <div className="glass rounded-2xl p-4">
            <p className="text-xs font-bold text-white mb-4">Acessos por Perfil</p>
            <div className="space-y-3">
              {productStats.sort((a, b) => b.views - a.views).map(p => (
                <button key={p.id} type="button" onClick={() => { selectProfile(p.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label={`Ver estatísticas de ${p.name}`}
                  className={`block w-full rounded-xl p-1.5 text-left transition hover:bg-white/5 ${selected?.id === p.id ? 'bg-white/5' : ''}`}>
                  <StatRow label={p.name} value={p.views} max={maxProd} color={catColors[p.category] || 'bg-neon-500'} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {visits.length === 0 && (
        <div className="glass rounded-2xl p-8 text-center border border-dashed border-white/10">
          <BarChart3 className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
          <p className="text-sm font-bold text-zinc-400 mb-1">Nenhuma estatística ainda</p>
          <p className="text-xs text-zinc-600">Compartilhe seu perfil para começar a ver os dados</p>
        </div>
      )}
    </div>
  );
}
