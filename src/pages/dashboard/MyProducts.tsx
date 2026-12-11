import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/Toast';
import {
  CreditCard, Watch, KeyRound, PawPrint, Tag, Wifi, Plus, ExternalLink, ShieldCheck, Search, Copy, Share2,
  Pencil, BarChart3, QrCode, TrendingUp, TrendingDown, Minus, Sparkles, Link2, User, Briefcase, ArrowRight, CheckCircle2, Download,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { isLinkBio, isProBio, profileEditPath, profileInsightsPath } from '../../lib/freeBio';
import { profileLabel } from '../../lib/profileLabel';

const PT: Record<string, string> = { CARTAO: 'Cartão NFC', PULSEIRA: 'Pulseira NFC', CHAVEIRO: 'Chaveiro NFC', PLAQUINHA_PET: 'Plaquinha Pet', ETIQUETA: 'Etiqueta NFC' };
const PI: Record<string, React.ElementType> = { CARTAO: CreditCard, PULSEIRA: Watch, CHAVEIRO: KeyRound, PLAQUINHA_PET: PawPrint, ETIQUETA: Tag };
const CN: Record<string, string> = { PERSONAL: 'Pessoal', BUSINESS: 'Negócio', PET: 'Pet', KIDS: 'Kids', SENIOR: 'Sênior', TEA: 'TEA' };
const DAY = 86400000;

const nameOf = (p: any): string => profileLabel(p).title;
const realNameOf = (p: any): string => p.profileData?.nome || p.profileData?.nomeEmpresa || '';
const kindOf = (p: any): string => profileLabel(p).subtitle;

/** O que falta para o perfil ficar “completo”: cada item vale 20% e já aponta o caminho certo. */
function checklist(p: any) {
  const d = p.profileData || {};
  const has = (...k: string[]) => k.some(x => { const v = d[x]; return Array.isArray(v) ? v.length > 0 : !!(typeof v === 'string' ? v.trim() : v); });
  return [
    { ok: has('nome', 'nomeEmpresa'), label: 'Adicione seu nome', tab: 'info' },
    { ok: has('foto'), label: 'Coloque uma foto', tab: 'foto' },
    { ok: has('bio', 'descricao', 'sobre'), label: 'Escreva uma bio curta', tab: 'info' },
    { ok: has('whatsapp', 'telefone', 'instagram', 'site', 'linksLivres', 'email'), label: 'Adicione um contato ou link', tab: 'social' },
    { ok: has('capa', '__banner', 'mediaCarousel'), label: 'Escolha uma capa', tab: 'foto' },
  ];
}

function Ring({ pct }: { pct: number }) {
  const r = 17, c = 2 * Math.PI * r;
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" role="img" aria-label={`${pct}% completo`} className="shrink-0">
      <circle cx="22" cy="22" r={r} fill="none" strokeWidth="4" className="stroke-white/10" />
      <circle cx="22" cy="22" r={r} fill="none" strokeWidth="4" strokeLinecap="round" stroke={pct >= 100 ? '#34c759' : '#4DB5FF'} strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100} transform="rotate(-90 22 22)" />
      <text x="22" y="26" textAnchor="middle" className="fill-white text-[11px] font-bold">{pct}%</text>
    </svg>
  );
}

function Spark({ days }: { days: number[] }) {
  const max = Math.max(1, ...days);
  return (
    <div className="flex h-8 items-end gap-[3px]" aria-hidden="true">
      {days.map((n, i) => <span key={i} className="w-2 rounded-sm bg-[#4DB5FF]/70" style={{ height: `${Math.max(8, (n / max) * 100)}%`, opacity: i === days.length - 1 ? 1 : 0.6 }} />)}
    </div>
  );
}

type Filter = 'all' | 'active' | 'attention';

export default function MyProducts() {
  const { products, visits } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<'views' | 'recent'>('views');
  const [qrOpen, setQrOpen] = useState<string | null>(null);
  const qrRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const rows = useMemo(() => {
    const now = Date.now();
    return products.map((p: any) => {
      const mine = visits.filter(v => v.productId === p.id);
      const days = Array.from({ length: 7 }, (_, i) => mine.filter(v => { const a = (now - new Date(v.createdAt).getTime()) / DAY; return a >= 6 - i && a < 7 - i; }).length);
      const last7 = days.reduce((a, b) => a + b, 0);
      const prev7 = mine.filter(v => { const a = (now - new Date(v.createdAt).getTime()) / DAY; return a >= 7 && a < 14; }).length;
      const items = checklist(p);
      const pct = Math.round((items.filter(i => i.ok).length / items.length) * 100);
      const next = items.find(i => !i.ok);
      return {
        p, days, last7, prev7, total: mine.length, nfc: mine.filter(v => v.type === 'nfc').length, qr: mine.filter(v => v.type === 'qr').length,
        pct, next, attention: p.status !== 'ATIVO' || pct < 80,
      };
    });
  }, [products, visits]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows
      .filter(r => (filter === 'active' ? r.p.status === 'ATIVO' : filter === 'attention' ? r.attention : true))
      .filter(r => !t || `${nameOf(r.p)} ${realNameOf(r.p)} ${kindOf(r.p)} ${CN[r.p.category] || ''} ${r.p.slug || ''}`.toLowerCase().includes(t))
      .sort((a, b) => sort === 'views' ? b.last7 - a.last7 || b.total - a.total : String(b.p.createdAt || '').localeCompare(String(a.p.createdAt || '')));
  }, [rows, q, filter, sort]);

  const totals = useMemo(() => ({
    active: rows.filter(r => r.p.status === 'ATIVO').length,
    week: rows.reduce((a, r) => a + r.last7, 0),
    attention: rows.filter(r => r.attention).length,
  }), [rows]);

  const urlOf = (p: any) => (p.slug ? `${window.location.origin}/u/${p.slug}` : '');

  const copy = async (p: any) => {
    try { await navigator.clipboard.writeText(urlOf(p)); toast.show('Link copiado!', 'copy'); }
    catch { toast.show('Não foi possível copiar. Copie o endereço pela barra do navegador.', 'error'); }
  };
  const share = async (p: any) => {
    const url = urlOf(p);
    if (navigator.share) { try { await navigator.share({ title: realNameOf(p) || 'AirNext', text: 'Meu link AirNext', url }); } catch { /* cancelado */ } }
    else void copy(p);
  };
  const downloadQr = (p: any) => {
    const svg = qrRefs.current[p.id]?.querySelector('svg');
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }));
    a.download = `qr-${p.slug || 'airnext'}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const filters: { id: Filter; label: string; n: number }[] = [
    { id: 'all', label: 'Todos', n: rows.length },
    { id: 'active', label: 'Ativos', n: totals.active },
    { id: 'attention', label: 'Precisam de atenção', n: totals.attention },
  ];

  return (
    <div className="max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white sm:text-2xl">Meus perfis</h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            {rows.length === 0 ? 'Crie o primeiro e compartilhe em segundos.' : `${totals.active} ativo${totals.active === 1 ? '' : 's'} · ${totals.week} visita${totals.week === 1 ? '' : 's'} nos últimos 7 dias`}
          </p>
        </div>
        <Link to="/ativar" className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-ap-btn px-5 text-sm font-bold text-ap-btn-fg transition hover:bg-ap-btn-hover active:scale-95">
          <Plus className="h-4 w-4" aria-hidden="true" /> Ativar produto
        </Link>
      </div>

      {/* Atalhos para criar (o que une pessoa, pet e negócio num link só) */}
      {!rows.some(r => isLinkBio(r.p)) && (
        <Link to="/comecar" className="flex items-center gap-4 rounded-2xl border border-[#4DB5FF]/30 bg-gradient-to-r from-[#4DB5FF]/15 to-transparent p-4 transition hover:border-[#4DB5FF]/60">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#4DB5FF] text-zinc-900"><Link2 className="h-5 w-5" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-white">Crie seu link grátis</span>
            <span className="block text-xs text-zinc-400">Um endereço só para o Instagram, anúncios, QR Code e NFC.</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-[#4DB5FF]" aria-hidden="true" />
        </Link>
      )}

      {rows.length > 0 && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
            <input
              type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por nome, tipo ou endereço" aria-label="Buscar perfis"
              className="min-h-[44px] w-full rounded-full border border-white/10 bg-white/5 pl-10 pr-4 text-base text-white placeholder:text-zinc-500 focus:border-[#4DB5FF]/60 focus:outline-none sm:text-sm"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar" role="group" aria-label="Filtros">
            {filters.map(f => (
              <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition ${filter === f.id ? 'border-transparent bg-white text-zinc-900' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}>
                {f.label}<span className={`rounded-full px-1.5 text-[11px] ${filter === f.id ? 'bg-zinc-900/10' : 'bg-white/10'}`}>{f.n}</span>
              </button>
            ))}
            <select value={sort} onChange={e => setSort(e.target.value as any)} aria-label="Ordenar"
              className="min-h-[40px] shrink-0 rounded-full border border-white/10 bg-transparent px-3 text-sm font-semibold text-zinc-300 focus:outline-none">
              <option value="views">Mais visitados</option>
              <option value="recent">Mais recentes</option>
            </select>
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="glass rounded-3xl p-8 text-center sm:p-12">
          <Wifi className="mx-auto mb-4 h-10 w-10 text-zinc-600" aria-hidden="true" />
          <h2 className="mb-1 text-base font-bold text-white">Nenhum perfil ainda</h2>
          <p className="mx-auto mb-6 max-w-sm text-sm text-zinc-500">Comece pelo que importa para você. Dá para criar de graça e ativar NFC e QR Code depois.</p>
          <div className="mx-auto grid max-w-xl gap-3 sm:grid-cols-3">
            {[{ icon: User, t: 'Pessoa', d: 'Seu cartão digital' }, { icon: PawPrint, t: 'Pet', d: 'Plaquinha com contato' }, { icon: Briefcase, t: 'Negócio', d: 'Catálogo, agenda e Pix' }].map(o => (
              <Link key={o.t} to="/comecar" className="rounded-2xl border border-white/10 p-4 transition hover:border-[#4DB5FF]/50 hover:bg-white/5">
                <o.icon className="mx-auto mb-2 h-6 w-6 text-[#4DB5FF]" aria-hidden="true" />
                <span className="block text-sm font-bold text-white">{o.t}</span><span className="block text-xs text-zinc-500">{o.d}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : shown.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-sm text-zinc-500">
          Nenhum perfil encontrado. <button type="button" className="font-semibold text-[#4DB5FF]" onClick={() => { setQ(''); setFilter('all'); }}>Limpar filtros</button>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {shown.map(({ p, days, last7, prev7, total, nfc, qr, pct, next }) => {
            const Icon = PI[p.productType ?? ''] || Link2;
            const url = urlOf(p);
            const diff = last7 - prev7;
            const Trend = diff > 0 ? TrendingUp : diff < 0 ? TrendingDown : Minus;
            const active = p.status === 'ATIVO';
            return (
              <li key={p.id} className="glass flex flex-col overflow-hidden rounded-3xl">
                <div className="flex items-center gap-3 p-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/10">
                    {p.profileData?.foto ? <img src={p.profileData.foto} alt="" className="h-full w-full object-cover" loading="lazy" /> : <Icon className="h-5 w-5 text-white" aria-hidden="true" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{nameOf(p)}</p>
                    <p className="truncate text-xs text-zinc-500">{kindOf(p)}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${active ? 'bg-emerald-500/15 text-emerald-500' : p.status === 'EXPIRADO' ? 'bg-red-500/15 text-red-500' : 'bg-zinc-500/15 text-zinc-500'}`}>
                    {active ? 'Ativo' : p.status === 'EXPIRADO' ? 'Expirado' : p.status === 'BLOQUEADO' ? 'Bloqueado' : p.status ?? '—'}
                  </span>
                </div>

                {/* Próximo passo inteligente */}
                {active && (
                  <div className="mx-4 flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3">
                    <Ring pct={pct} />
                    <div className="min-w-0 flex-1">
                      {next ? (
                        <>
                          <p className="text-xs font-semibold text-zinc-500">Próximo passo</p>
                          <Link to={`${profileEditPath(p)}?tab=${next.tab}`} className="inline-flex min-h-[32px] items-center gap-1 text-sm font-bold text-white hover:text-[#4DB5FF]">
                            {next.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </>
                      ) : (
                        <p className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-500"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Perfil completo. Hora de divulgar!</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Desempenho */}
                <div className="mt-3 flex items-end justify-between gap-3 px-4">
                  <div>
                    <p className="text-2xl font-extrabold leading-none text-white">{last7}</p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-zinc-500">
                      visitas em 7 dias
                      <span className={`inline-flex items-center gap-0.5 font-semibold ${diff > 0 ? 'text-emerald-500' : diff < 0 ? 'text-red-500' : 'text-zinc-500'}`}>
                        <Trend className="h-3 w-3" aria-hidden="true" />{diff > 0 ? `+${diff}` : diff}
                      </span>
                    </p>
                  </div>
                  <Spark days={days} />
                </div>
                <dl className="mx-4 mt-3 grid grid-cols-3 gap-2 text-center">
                  {[['Total', total], ['NFC', nfc], ['QR', qr]].map(([l, v]) => (
                    <div key={l as string} className="rounded-xl bg-white/[0.04] py-2"><dd className="text-sm font-bold text-white">{v}</dd><dt className="text-[10px] text-zinc-500">{l}</dt></div>
                  ))}
                </dl>

                {p.status === 'ATIVO' && p.productLine !== 'GOOGLE' && !p.verified && (
                  <Link to={`${profileEditPath(p)}?tab=foto`} className="mx-4 mt-3 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/10 text-xs font-bold text-zinc-300 transition hover:border-[#4DB5FF]/40 hover:text-white">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Solicitar selo de verificação
                  </Link>
                )}
                {p.verified && <p className="mx-4 mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4DB5FF]/10 py-2 text-xs font-bold text-[#4DB5FF]"><ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Perfil verificado</p>}

                {/* Ações rápidas */}
                <div className="mt-auto p-4 pt-4">
                  {url ? (
                    <>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { l: 'Copiar', i: Copy, f: () => copy(p) },
                          { l: 'Enviar', i: Share2, f: () => share(p) },
                          { l: 'QR Code', i: QrCode, f: () => setQrOpen(o => (o === p.id ? null : p.id)) },
                        ].map(a => (
                          <button key={a.l} type="button" onClick={a.f} className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl bg-white/[0.05] text-[11px] font-semibold text-zinc-300 transition hover:bg-white/10 active:scale-95">
                            <a.i className="h-4 w-4" aria-hidden="true" />{a.l}
                          </button>
                        ))}
                        <Link to={`/u/${p.slug}`} target="_blank" className="flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl bg-white/[0.05] text-[11px] font-semibold text-zinc-300 transition hover:bg-white/10 active:scale-95">
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />Ver
                        </Link>
                      </div>
                      {qrOpen === p.id && (
                        <div className="mt-3 flex items-center gap-4 rounded-2xl bg-white/[0.04] p-3">
                          <div ref={el => { qrRefs.current[p.id] = el; }} className="rounded-xl bg-white p-2">
                            <QRCodeSVG value={`${url}?via=qr`} size={96} bgColor="#fff" fgColor="#0b0b0f" level="M" />
                          </div>
                          <div className="min-w-0 flex-1 space-y-2">
                            <p className="truncate text-xs text-zinc-500">{url.replace(/^https?:\/\//, '')}</p>
                            <button type="button" onClick={() => downloadQr(p)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-zinc-900 active:scale-95">
                              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Baixar QR
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  ) : null}
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Link to={profileEditPath(p)} className="flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-ap-btn text-sm font-bold text-ap-btn-fg transition hover:bg-ap-btn-hover active:scale-[0.98]">
                      <Pencil className="h-4 w-4" aria-hidden="true" /> Editar
                    </Link>
                    <Link to={profileInsightsPath(p)} aria-label={`Ver Insights de ${nameOf(p)}`} className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.05] text-sm font-bold text-white transition hover:bg-white/10 active:scale-[0.98]">
                      <BarChart3 className="h-4 w-4" aria-hidden="true" /> Insights
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!rows.some(r => isProBio(r.p)) && rows.some(r => isLinkBio(r.p)) && (
        <Link to="/dashboard/pro" className="flex items-center gap-4 rounded-2xl border border-white/10 p-4 transition hover:bg-white/5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-500"><Sparkles className="h-5 w-5" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-white">Libere tudo com o AirNext Pro</span>
            <span className="block text-xs text-zinc-500">Links sem limite, catálogo, agenda, Pix e muito mais.</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
