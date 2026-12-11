import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Crown, Eye, Loader2, Lock, MousePointerClick, Smartphone } from 'lucide-react';

import { supabase } from '../../lib/supabase';
import type { FreeLink } from '../../lib/freeLinks';

interface Row { type: string | null; action: string | null; device: string | null; city: string | null; created_at: string }
interface Props { productId: string; links: FreeLink[]; pro: boolean }

const RANGES: { id: number; label: string }[] = [
  { id: 30, label: '30 dias' }, { id: 90, label: '90 dias' }, { id: 365, label: '365 dias' }, { id: 0, label: 'Tudo' },
];

/**
 * Acessos do link na bio. Grátis: totais dos últimos 30 dias.
 * Pro: período livre (até 365 dias ou tudo), desempenho de cada botão, aparelhos, horários e cidades.
 */
export default function LinkBioStats({ productId, links, pro }: Props) {
  const [range, setRange] = useState(30);
  const [rows, setRows] = useState<Row[] | null>(null);
  const days = pro ? range : 30;

  useEffect(() => {
    let off = false;
    setRows(null);
    (async () => {
      let q = supabase.from('visits').select('type, action, device, city, created_at').eq('product_id', productId)
        .order('created_at', { ascending: false }).limit(5000);
      if (days > 0) q = q.gte('created_at', new Date(Date.now() - days * 86400000).toISOString());
      const { data } = await q;
      if (!off) setRows((data as Row[]) || []);
    })();
    return () => { off = true; };
  }, [productId, days]);

  const s = useMemo(() => {
    const r = rows || [];
    const views = r.filter(x => x.action === 'view').length;
    const clicks = r.filter(x => x.action?.startsWith('bio-link:'));
    const byLink = new Map<string, number>();
    clicks.forEach(c => { const id = c.action!.slice(9); byLink.set(id, (byLink.get(id) || 0) + 1); });
    const title = (id: string) => (id.startsWith('social-') ? id.slice(7) : links.find(l => l.id === id)?.titulo || 'Link removido');
    const buttons = [...byLink.entries()].map(([id, n]) => ({ id, name: title(id), n })).sort((a, b) => b.n - a.n).slice(0, 6);
    const dev = { mobile: 0, desktop: 0 } as Record<string, number>;
    r.filter(x => x.action === 'view').forEach(x => { dev[x.device === 'desktop' ? 'desktop' : 'mobile']++; });
    const hours = Array.from({ length: 24 }, () => 0);
    r.filter(x => x.action === 'view').forEach(x => { hours[new Date(x.created_at).getHours()]++; });
    const cities = new Map<string, number>();
    r.filter(x => x.action === 'view' && x.city).forEach(x => cities.set(x.city!, (cities.get(x.city!) || 0) + 1));
    return { views, clicks: clicks.length, buttons, dev, hours, cities: [...cities.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5) };
  }, [rows, links]);

  const maxBtn = Math.max(1, ...s.buttons.map(b => b.n));
  const maxHour = Math.max(1, ...s.hours);
  const devTotal = Math.max(1, s.dev.mobile + s.dev.desktop);

  return (
    <div className="glass space-y-4 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="flex items-center gap-2 font-bold text-white"><BarChart3 className="h-4 w-4 text-brand-400" /> Acessos</h2>
        {pro ? (
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-white/5 p-1">
            {RANGES.map(r => (
              <button key={r.id} onClick={() => setRange(r.id)} className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold ${range === r.id ? 'bg-white text-zinc-900' : 'text-zinc-400'}`}>{r.label}</button>
            ))}
          </div>
        ) : <span className="text-xs text-zinc-500">Últimos 30 dias</span>}
      </div>

      {rows === null ? (
        <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-zinc-500" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Kpi icon={<Eye className="h-4 w-4" />} label="Visitas" value={s.views} />
            <Kpi icon={<MousePointerClick className="h-4 w-4" />} label="Cliques nos botões" value={s.clicks} />
          </div>

          {pro ? (
            <>
              <Block title="Desempenho de cada botão">
                {s.buttons.length === 0 ? <p className="text-sm text-zinc-500">Os cliques aparecem aqui.</p> : (
                  <ul className="space-y-2.5">
                    {s.buttons.map(b => (
                      <li key={b.id}>
                        <div className="mb-1 flex justify-between text-[13px] text-zinc-300"><span className="truncate">{b.name}</span><b className="tabular-nums text-white">{b.n}</b></div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" style={{ width: `${(b.n / maxBtn) * 100}%` }} /></div>
                      </li>
                    ))}
                  </ul>
                )}
              </Block>
              <div className="grid gap-3 sm:grid-cols-2">
                <Block title="Aparelhos">
                  <div className="flex items-center gap-3 text-sm text-zinc-300">
                    <Smartphone className="h-4 w-4 text-brand-400" />
                    <span>{Math.round((s.dev.mobile / devTotal) * 100)}% celular · {Math.round((s.dev.desktop / devTotal) * 100)}% computador</span>
                  </div>
                </Block>
                <Block title="Cidades">
                  {s.cities.length === 0 ? <p className="text-sm text-zinc-500">Ainda sem dados.</p> : (
                    <ul className="space-y-1 text-sm text-zinc-300">{s.cities.map(([c, n]) => <li key={c} className="flex justify-between gap-2"><span className="min-w-0 truncate">{c}</span><b className="text-white">{n}</b></li>)}</ul>
                  )}
                </Block>
              </div>
              <Block title="Horários de mais acesso">
                <div className="flex h-20 items-end gap-0.5" aria-label="Visitas por hora do dia">
                  {s.hours.map((n, h) => <div key={h} title={`${h}h: ${n}`} className="flex-1 rounded-t bg-brand-500/70" style={{ height: `${Math.max(4, (n / maxHour) * 100)}%` }} />)}
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-zinc-600"><span>0h</span><span>12h</span><span>23h</span></div>
              </Block>
            </>
          ) : (
            <div className="relative overflow-hidden rounded-xl border border-[#4DB5FF]/25">
              <div aria-hidden="true" className="pointer-events-none select-none space-y-3 p-4 opacity-40 blur-[3px]">
                {['WhatsApp', 'Instagram', 'Cardápio'].map((n, i) => (
                  <div key={n}><div className="mb-1 flex justify-between text-xs text-zinc-300"><span>{n}</span><b>{120 - i * 35}</b></div><div className="h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-500" style={{ width: `${90 - i * 28}%` }} /></div></div>
                ))}
                <div className="flex h-12 items-end gap-0.5">{[3, 5, 4, 8, 12, 9, 14, 10, 6, 5, 7, 4].map((h, i) => <div key={i} className="flex-1 rounded-t bg-brand-500" style={{ height: `${h * 7}%` }} />)}</div>
              </div>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-950/55 p-4 text-center">
                <Lock className="h-5 w-5 text-[#7CC8FF]" />
                <p className="text-sm font-semibold text-white">Veja onde cada pessoa clica</p>
                <p className="max-w-xs text-xs text-zinc-300">Desempenho de cada botão, aparelhos, horários, cidades e períodos de até 365 dias.</p>
                <Link to="/dashboard/pro" className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#4DB5FF] px-4 py-2 text-xs font-bold text-zinc-900"><Crown className="h-3.5 w-3.5" /> Liberar com o Pro</Link>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Kpi({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-xl bg-white/[0.04] p-4">
      <span className="text-brand-400">{icon}</span>
      <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">{value.toLocaleString('pt-BR')}</p>
      <p className="text-xs text-zinc-500">{label}</p>
    </div>
  );
}
function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-xl bg-white/[0.04] p-4"><p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">{title}</p>{children}</div>;
}
