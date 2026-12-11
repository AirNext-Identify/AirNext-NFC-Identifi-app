import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, BarChart3, Clock, Download, ExternalLink, Eye, Layers, MapPin, MousePointerClick, Pencil, Smartphone, Monitor, Wifi, QrCode, Link2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { TrendBadge } from '../../components/ui/Trend';
import { profileLabels } from '../../lib/profileLabel';
import { profileEditPath } from '../../lib/freeBio';

/**
 * Insights de um perfil (ou de todos juntos): página própria, separada do editor.
 * Rotas: /dashboard/insights/:productId (um perfil) · /dashboard/insights e /dashboard/estatisticas (todos).
 */

const DAY = 86400000;
const PERIODS = [{ id: 7, label: '7 dias' }, { id: 30, label: '30 dias' }, { id: 90, label: '90 dias' }] as const;
const ACTION_LABEL: Record<string, string> = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', youtube: 'YouTube',
  twitter: 'X / Twitter', telegram: 'Telegram', github: 'GitHub', phone: 'Telefone', email: 'E-mail', site: 'Site',
  share: 'Compartilhar', 'share-open': 'Compartilhar', save_contact: 'Salvar contato', sos_whatsapp: 'SOS WhatsApp',
};
const labelOfAction = (k: string) => ACTION_LABEL[k] || k.replace(/[_-]+/g, ' ').replace(/^\w/, c => c.toUpperCase());

const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Card claro, estilo app. Cores fixas para não depender da inversão do tema do painel. */
const CARD = 'rounded-3xl border border-black/[0.06] bg-[#ffffff] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_30px_-18px_rgba(0,0,0,0.18)] sm:p-5';
const INK = 'text-[#111114]';
const MUTED = 'text-[#6b6b73]';

function Bar({ label, value, max, color = '#0a84ff' }: { label: string; value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.max(value > 0 ? 4 : 0, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-3">
      <p className={`w-28 shrink-0 truncate text-[13px] font-medium ${INK}`}>{label}</p>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#f0f0f4]"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} /></div>
      <p className={`w-8 shrink-0 text-right text-[13px] font-bold tabular-nums ${INK}`}>{value}</p>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub, trend }: { icon: React.ElementType; label: string; value: string | number; sub?: string; trend?: [number, number] }) {
  return (
    <div className={`${CARD} min-w-0`}>
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#eaf3ff] text-[#0a6ee0]"><Icon className="h-4 w-4" aria-hidden="true" /></span>
        <p className={`truncate text-[12px] font-semibold ${MUTED}`}>{label}</p>
      </div>
      <p className={`mt-3 text-3xl font-extrabold leading-none tracking-tight tabular-nums ${INK}`}>{value}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[11px]">
        {trend && <TrendBadge cur={trend[0]} prev={trend[1]} className="!text-[11px]" />}
        {sub && <span className={MUTED}>{sub}</span>}
      </div>
    </div>
  );
}

export default function Insights() {
  const { productId } = useParams<{ productId?: string }>();
  const nav = useNavigate();
  const { products, visits: rows } = useAuth();
  const [period, setPeriod] = useState<7 | 30 | 90>(30);
  const [hover, setHover] = useState<number | null>(null);

  const labels = useMemo(() => profileLabels(products || []), [products]);
  const sorted = useMemo(
    () => [...(products || [])].sort((a: any, b: any) => Number(b.status === 'ATIVO') - Number(a.status === 'ATIVO')),
    [products],
  );
  const selected: any = productId ? (products || []).find((p: any) => p.id === productId) || null : null;
  const nameOf = (p: any) => labels[p.id]?.title || 'Perfil';

  const data = useMemo(() => {
    const now = Date.now();
    const scope = rows.filter(v => !selected || v.productId === selected.id);
    const inRange = (v: { createdAt: string }, from: number, to: number) => { const a = (now - new Date(v.createdAt).getTime()) / DAY; return a >= from && a < to; };
    const cur = scope.filter(v => inRange(v, 0, period));
    const prev = scope.filter(v => inRange(v, period, period * 2));
    const views = cur.filter(v => !v.action);
    const clicks = cur.filter(v => !!v.action && v.action !== ('view' as string) && v.action !== ('share-open' as string));
    const prevViews = prev.filter(v => !v.action).length;
    const prevClicks = prev.filter(v => !!v.action && v.action !== ('view' as string) && v.action !== ('share-open' as string)).length;

    // Série diária
    const today = startOfDay(new Date());
    const series = Array.from({ length: period }, (_, i) => {
      const d = new Date(today); d.setDate(d.getDate() - (period - 1 - i));
      return { d, key: dayKey(d), views: 0, clicks: 0 };
    });
    const idx = new Map(series.map((s, i) => [s.key, i]));
    for (const v of views) { const i = idx.get(dayKey(new Date(v.createdAt))); if (i !== undefined) series[i].views++; }
    for (const v of clicks) { const i = idx.get(dayKey(new Date(v.createdAt))); if (i !== undefined) series[i].clicks++; }

    // Horários
    const hours = Array.from({ length: 24 }, () => 0);
    for (const v of views) hours[new Date(v.createdAt).getHours()]++;

    const count = <T,>(list: T[], key: (x: T) => string) => {
      const m = new Map<string, number>();
      for (const x of list) { const k = key(x); if (k) m.set(k, (m.get(k) || 0) + 1); }
      return [...m.entries()].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);
    };

    return {
      views, clicks, prevViews, prevClicks, series, hours,
      byAction: count(clicks, v => String(v.action)),
      byCity: count(views, v => (v.city || '').trim()),
      nfc: views.filter(v => v.type === 'nfc').length,
      qr: views.filter(v => v.type === 'qr').length,
      link: views.filter(v => v.type === 'link').length,
      mobile: views.filter(v => v.device === 'mobile').length,
      desktop: views.filter(v => v.device !== 'mobile').length,
      today: scope.filter(v => !v.action && startOfDay(new Date(v.createdAt)).getTime() === today.getTime()).length,
      total: scope.filter(v => !v.action).length,
      scopeRows: cur,
    };
  }, [rows, selected, period]);

  const maxSeries = Math.max(1, ...data.series.map(s => s.views));
  const maxHour = Math.max(1, ...data.hours);
  const peakHour = data.hours.some(h => h > 0) ? data.hours.indexOf(maxHour) : -1;
  const ctr = data.views.length ? Math.round((data.clicks.length / data.views.length) * 100) : 0;
  const maxAction = Math.max(1, ...data.byAction.map(a => a.n));
  const maxCity = Math.max(1, ...data.byCity.map(a => a.n));
  const devTotal = data.mobile + data.desktop;

  const exportCsv = () => {
    const head = 'data;perfil;tipo_acesso;acao;cidade;dispositivo';
    const body = data.scopeRows.map(v => {
      const p: any = (products || []).find((x: any) => x.id === v.productId);
      return [new Date(v.createdAt).toISOString(), p ? nameOf(p) : '', v.type, v.action || 'acesso', v.city || '', v.device || '']
        .map(c => `"${String(c).replace(/"/g, '""')}"`).join(';');
    });
    const blob = new Blob(['\uFEFF' + [head, ...body].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `insights-${(selected ? nameOf(selected) : 'todos').replace(/\s+/g, '-').toLowerCase()}-${period}d.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  if (productId && !selected) {
    return (
      <div className={`${CARD} mx-auto max-w-md text-center`}>
        <BarChart3 className="mx-auto mb-3 h-9 w-9 text-[#a1a1aa]" aria-hidden="true" />
        <p className={`text-base font-bold ${INK}`}>Perfil não encontrado</p>
        <p className={`mt-1 text-sm ${MUTED}`}>Ele pode ter sido removido ou não pertence à sua conta.</p>
        <Link to="/dashboard/produtos" className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#0a84ff] px-5 text-sm font-bold text-[#ffffff]">Ver meus perfis</Link>
      </div>
    );
  }

  // Gráfico (SVG): área dos acessos + linha dos cliques
  const W = 640, H = 180, PX = 8, PY = 14;
  const x = (i: number) => PX + (data.series.length === 1 ? 0 : (i / (data.series.length - 1)) * (W - PX * 2));
  const y = (n: number) => H - PY - (n / maxSeries) * (H - PY * 2);
  const line = (k: 'views' | 'clicks') => data.series.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(s[k]).toFixed(1)}`).join(' ');
  const area = `${line('views')} L${x(data.series.length - 1).toFixed(1)},${H - PY} L${x(0).toFixed(1)},${H - PY} Z`;
  const hv = hover !== null ? data.series[hover] : null;

  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-4 pb-12">
      {/* Cabeçalho do perfil */}
      <div className={CARD}>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => nav(-1)} aria-label="Voltar" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f2f2f6] text-[#111114] transition active:scale-90">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#eaf3ff] text-[#0a6ee0]">
            {selected?.profileData?.foto ? <img src={selected.profileData.foto} alt="" className="h-full w-full object-cover" /> : <BarChart3 className="h-5 w-5" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className={`truncate text-lg font-extrabold leading-tight sm:text-xl ${INK}`}>{selected ? nameOf(selected) : 'Todos os perfis'}</h1>
            <p className={`truncate text-[13px] ${MUTED}`}>{selected ? labels[selected.id]?.subtitle : `${(products || []).length} perfil${(products || []).length === 1 ? '' : 's'} somados`} · Insights</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            {selected && (
              <Link to={profileEditPath(selected)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#f2f2f6] px-4 text-[13px] font-bold text-[#111114] transition active:scale-95">
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Editar
              </Link>
            )}
            {selected?.slug && (
              <a href={`/u/${selected.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#f2f2f6] px-4 text-[13px] font-bold text-[#111114] transition active:scale-95">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Ver perfil
              </a>
            )}
            <button type="button" onClick={exportCsv} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#111114] px-4 text-[13px] font-bold text-[#ffffff] transition active:scale-95">
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Exportar CSV
            </button>
          </div>
        </div>

        {/* Troca de perfil, sempre pelo nome de cada um */}
        {sorted.length > 1 && (
          <div role="tablist" aria-label="Escolher perfil" className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button type="button" role="tab" aria-selected={!selected} onClick={() => nav('/dashboard/insights')}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold transition ${!selected ? 'bg-[#0a84ff] text-[#ffffff]' : 'bg-[#f2f2f6] text-[#3a3a42]'}`}>
              <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Todos
            </button>
            {sorted.map((p: any) => {
              const on = selected?.id === p.id;
              return (
                <button key={p.id} type="button" role="tab" aria-selected={on} onClick={() => nav(`/dashboard/insights/${p.id}`)}
                  className={`inline-flex min-h-[40px] max-w-[220px] shrink-0 items-center rounded-full px-4 text-[13px] font-bold transition ${on ? 'bg-[#0a84ff] text-[#ffffff]' : 'bg-[#f2f2f6] text-[#3a3a42]'}`}>
                  <span className="truncate">{nameOf(p)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Período */}
      <div className="flex items-center justify-between gap-3">
        <div role="group" aria-label="Período" className="inline-flex rounded-full bg-[#e9e9ee] p-1">
          {PERIODS.map(pr => (
            <button key={pr.id} type="button" aria-pressed={period === pr.id} onClick={() => setPeriod(pr.id)}
              className={`min-h-[36px] rounded-full px-4 text-[13px] font-bold transition ${period === pr.id ? 'bg-[#ffffff] text-[#111114] shadow-sm' : 'text-[#52525b]'}`}>{pr.label}</button>
          ))}
        </div>
        <p className={`text-[12px] ${MUTED}`}>{data.total} acessos no total</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Eye} label="Acessos" value={data.views.length} trend={[data.views.length, data.prevViews]} sub={`vs. ${period} dias antes`} />
        <Kpi icon={MousePointerClick} label="Cliques" value={data.clicks.length} trend={[data.clicks.length, data.prevClicks]} sub="nos botões" />
        <Kpi icon={BarChart3} label="Taxa de clique" value={`${ctr}%`} sub="cliques ÷ acessos" />
        <Kpi icon={Clock} label="Hoje" value={data.today} sub={peakHour >= 0 ? `pico às ${String(peakHour).padStart(2, '0')}h` : 'sem pico ainda'} />
      </div>

      {/* Gráfico */}
      <div className={CARD}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className={`text-[15px] font-bold ${INK}`}>Acessos por dia</p>
          <p className={`flex items-center gap-3 text-[12px] ${MUTED}`}>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#0a84ff]" /> Acessos</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#30b86a]" /> Cliques</span>
          </p>
        </div>
        <p className={`h-5 text-[12px] font-semibold ${INK}`} aria-live="polite">
          {hv ? `${hv.d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })}: ${hv.views} acesso${hv.views === 1 ? '' : 's'} · ${hv.clicks} clique${hv.clicks === 1 ? '' : 's'}` : ''}
        </p>
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full touch-pan-y" role="img" aria-label={`Acessos por dia nos últimos ${period} dias`}
            onPointerLeave={() => setHover(null)}
            onPointerMove={e => {
              const r = e.currentTarget.getBoundingClientRect();
              const rel = (e.clientX - r.left) / r.width;
              setHover(Math.min(data.series.length - 1, Math.max(0, Math.round(rel * (data.series.length - 1)))));
            }}>
            <defs><linearGradient id="insGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0a84ff" stopOpacity="0.28" /><stop offset="100%" stopColor="#0a84ff" stopOpacity="0" /></linearGradient></defs>
            {[0, 0.5, 1].map(g => <line key={g} x1={PX} x2={W - PX} y1={PY + g * (H - PY * 2)} y2={PY + g * (H - PY * 2)} stroke="#ececf1" strokeWidth="1" />)}
            <path d={area} fill="url(#insGrad)" />
            <path d={line('views')} fill="none" stroke="#0a84ff" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            <path d={line('clicks')} fill="none" stroke="#30b86a" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="1 0" />
            {hv && hover !== null && (
              <>
                <line x1={x(hover)} x2={x(hover)} y1={PY} y2={H - PY} stroke="#c9c9d1" strokeWidth="1" />
                <circle cx={x(hover)} cy={y(hv.views)} r="4.5" fill="#0a84ff" stroke="#ffffff" strokeWidth="2" />
              </>
            )}
          </svg>
          <div className={`mt-1 flex justify-between text-[11px] ${MUTED}`}>
            <span>{data.series[0]?.d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
            <span>{data.series[data.series.length - 1]?.d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>
          </div>
        </div>
        {data.views.length === 0 && <p className={`pt-2 text-center text-[13px] ${MUTED}`}>Ainda não há acessos neste período. Compartilhe o link, o QR Code ou aproxime o NFC.</p>}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {/* Cliques por canal */}
        <div className={CARD}>
          <p className={`mb-4 text-[15px] font-bold ${INK}`}>Cliques por canal</p>
          {data.byAction.length === 0
            ? <p className={`text-[13px] ${MUTED}`}>Nenhum clique em botões neste período.</p>
            : <div className="space-y-3">{data.byAction.slice(0, 8).map(a => <Bar key={a.k} label={labelOfAction(a.k)} value={a.n} max={maxAction} color="#30b86a" />)}</div>}
        </div>

        {/* Origem */}
        <div className={CARD}>
          <p className={`mb-4 text-[15px] font-bold ${INK}`}>Como chegaram</p>
          <div className="space-y-3">
            {[{ l: 'NFC', n: data.nfc, I: Wifi, c: '#0a84ff' }, { l: 'QR Code', n: data.qr, I: QrCode, c: '#ff9f0a' }, { l: 'Link', n: data.link, I: Link2, c: '#8e5cf7' }].map(o => (
              <div key={o.l} className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: `${o.c}1f`, color: o.c }}><o.I className="h-4 w-4" aria-hidden="true" /></span>
                <Bar label={o.l} value={o.n} max={Math.max(1, data.views.length)} color={o.c} />
              </div>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            {[{ l: 'Celular', n: data.mobile, I: Smartphone }, { l: 'Computador', n: data.desktop, I: Monitor }].map(o => (
              <div key={o.l} className="rounded-2xl bg-[#f5f5f8] p-3">
                <o.I className="h-4 w-4 text-[#52525b]" aria-hidden="true" />
                <p className={`mt-1 text-xl font-extrabold tabular-nums ${INK}`}>{devTotal ? Math.round((o.n / devTotal) * 100) : 0}%</p>
                <p className={`text-[12px] ${MUTED}`}>{o.l} · {o.n}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Horários */}
        <div className={CARD}>
          <p className={`mb-3 text-[15px] font-bold ${INK}`}>Horários de acesso</p>
          <div className="flex h-28 items-end gap-[3px]" role="img" aria-label="Acessos por hora do dia">
            {data.hours.map((n, h) => (
              <div key={h} title={`${String(h).padStart(2, '0')}h: ${n}`} className="flex-1 rounded-t-[4px]" style={{ height: `${Math.max(4, (n / maxHour) * 100)}%`, background: n === maxHour && n > 0 ? '#0a84ff' : '#d6e8ff' }} />
            ))}
          </div>
          <div className={`mt-1 flex justify-between text-[11px] ${MUTED}`}><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span></div>
        </div>

        {/* Cidades */}
        <div className={CARD}>
          <p className={`mb-4 flex items-center gap-1.5 text-[15px] font-bold ${INK}`}><MapPin className="h-4 w-4 text-[#0a6ee0]" aria-hidden="true" /> Cidades</p>
          {data.byCity.length === 0
            ? <p className={`text-[13px] ${MUTED}`}>As cidades aparecem conforme os acessos chegam.</p>
            : <div className="space-y-3">{data.byCity.slice(0, 6).map(c => <Bar key={c.k} label={c.k} value={c.n} max={maxCity} color="#0a84ff" />)}</div>}
        </div>
      </div>

      {/* Ranking quando está vendo todos */}
      {!selected && (products || []).length > 0 && (
        <div className={CARD}>
          <p className={`mb-4 text-[15px] font-bold ${INK}`}>Acessos por perfil</p>
          <div className="space-y-2">
            {(() => {
              const per = (products || []).map((p: any) => ({ p, n: data.views.filter(v => v.productId === p.id).length })).sort((a, b) => b.n - a.n);
              const mx = Math.max(1, ...per.map(r => r.n));
              return per.map(({ p, n }) => (
                <Link key={p.id} to={`/dashboard/insights/${p.id}`} className="block rounded-xl p-1.5 transition hover:bg-[#f5f5f8]" aria-label={`Ver Insights de ${nameOf(p)}`}>
                  <Bar label={nameOf(p)} value={n} max={mx} />
                </Link>
              ));
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
