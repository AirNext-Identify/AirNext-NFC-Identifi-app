import { TrendBadge } from '@/components/ui/Trend';
import { useState } from 'react';
import { useAuth, Product } from '../../contexts/AuthContext';
import {
  CreditCard,
  Watch,
  KeyRound,
  PawPrint,
  Tag,
  Zap,
  Eye,
  Edit,
  BarChart3,
  Bell,
  X,
  Copy,
  ArrowRight,
  ExternalLink,
  TrendingUp,
  Users,
  Package,
  Star,
  UserCircle,
  Pencil,
  Share2,
  Globe,
  LifeBuoy,
  QrCode,
} from "lucide-react";
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../../components/Toast';
import { QRCodeSVG } from 'qrcode.react';
import { BrandIcon } from '../../components/Icons';
import { isLightBackground, getDefaultBackground } from '../../lib/background';
import { isAccountComplete, maskPhone } from '../../lib/account';

/* ─── CONSTANTS ────────────────────────────────────────── */
const PT: Record<string, string> = {
  CARTAO: 'Cartão NFC', PULSEIRA: 'Pulseira NFC', CHAVEIRO: 'Chaveiro NFC',
  PLAQUINHA_PET: 'Plaquinha Pet', ETIQUETA: 'Etiqueta NFC'
};
const PI: Record<string, React.ElementType> = {
  CARTAO: CreditCard, PULSEIRA: Watch, CHAVEIRO: KeyRound,
  PLAQUINHA_PET: PawPrint, ETIQUETA: Tag
};
const CN: Record<string, string> = {
  PERSONAL: 'Personal', BUSINESS: 'Business', PET: 'Pet',
  KIDS: 'Kids', SENIOR: 'Senior', TEA: 'TEA'
};
const CAT_GRADIENT: Record<string, string> = {
  PERSONAL: 'from-neon-500 to-neon-600',
  BUSINESS: 'from-slate-500 to-zinc-600',
  PET: 'from-orange-500 to-orange-500',
  KIDS: 'from-red-500 to-neon-500',
  SENIOR: 'from-teal-500 to-neon-600',
  TEA: 'from-neon-500 to-neon-600',
};
const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  ATIVO: { label: 'Ativo', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  DISPONIVEL: { label: 'Disponível', color: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20' },
  EXPIRADO: { label: 'Expirado', color: 'bg-red-500/10 text-red-400 border-red-500/20' },
  BLOQUEADO: { label: 'Bloqueado', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
};
const ALL_SOCIAL_KEYS = ['whatsapp','instagram','facebook','linkedin','twitter','tiktok','snapchat','youtube','telegram','spotify','discord','pinterest','threads','github','googlemaps','signal','whatsappTutor'];

function getName(p: any): string {
  if (!p.profileData) return PT[p.productType] || '—';
  return p.profileData.nome || p.profileData.nomeEmpresa || '—';
}

/* ─── MINI PREVIEW ─────────────────────────────────────── */
function MiniPreview({ p }: { p: any }) {
  const d = (p.profileData as any) || {};
  const name = d.nome || d.nomeEmpresa || 'Seu Nome';
  const bio = d.bio || d.descricao || '';
  const cargo = d.cargo || '';
  const socials = ALL_SOCIAL_KEYS.filter(k => d[k]);
  const primaryColor = d.__primaryColor || '#4DB5FF';
  const secondaryColor = d.__secondaryColor || '#4DB5FF';
  const borderRadius = d.__borderRadius ?? 20;
  const wallpaper = d.__wallpaper || '';
  const linkStyle = d.__linkStyle || 'grid';
  const verified = d.__verified || false;
  const sosMode = d.__sosMode || false;

  const cat = p.category || 'PERSONAL';
  const isImageWallpaper = wallpaper.startsWith('http') || wallpaper.startsWith('data:');
  const bgClass = isImageWallpaper ? '' : (wallpaper || getDefaultBackground(cat));
  const bgStyle = isImageWallpaper ? { backgroundImage: `url(${wallpaper})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined;
  const isLight = isLightBackground(wallpaper || getDefaultBackground(cat));
  const t = isLight ? { text: 'text-zinc-900' } : { text: 'text-white' };
  const cardBg = isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)';
  const br = `${borderRadius}px`;

  return (
    <div className={`min-h-full ${bgClass} ${t.text} flex flex-col items-center relative overflow-hidden`} style={bgStyle}>
      {isImageWallpaper && <div className="absolute inset-0 bg-black/40 pointer-events-none" />}
      {sosMode && (
        <div className="w-full py-1 bg-red-500 text-white text-center text-[6px] font-black uppercase animate-pulse">🚨 Emergência</div>
      )}
      <div className="relative w-full flex flex-col items-center px-3 pt-6 pb-4 text-center">
        {d.capa && (
          <div className="w-full h-12 -mx-3 -mt-6 mb-3 overflow-hidden">
            <img src={d.capa} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="relative mb-2">
          <div
            className="w-12 h-12 border-2 shadow-xl flex items-center justify-center overflow-hidden"
            style={{ borderRadius: br, borderColor: isLight ? '#fff' : 'rgba(255,255,255,0.2)', background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}
          >
            {d.foto
              ? <img src={d.foto} className="w-full h-full object-cover" />
              : <span className="text-base font-black text-white">{name[0]?.toUpperCase()}</span>
            }
          </div>
          {verified && (
            <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-neon-500 border flex items-center justify-center" style={{ borderColor: '#09090b' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" className="w-2 h-2"><polyline points="20 6 9 17 4 12" /></svg>
            </div>
          )}
        </div>
        <p className="text-[9px] font-black leading-tight truncate w-full px-1">{name}</p>
        {cargo && <p className="text-[6px] font-semibold uppercase tracking-wider mt-0.5 truncate w-full px-1" style={{ color: primaryColor }}>{cargo}</p>}
        {bio && <p className="text-[6px] mt-1 line-clamp-2 px-1 opacity-60">{bio}</p>}
        {socials.length > 0 && (
          <div className={`w-full mt-2 ${linkStyle === 'grid' ? 'grid grid-cols-4 gap-1' : 'space-y-1'}`}>
            {socials.slice(0, 8).map(s => (
              <div
                key={s}
                className={`${linkStyle === 'list' ? 'flex items-center gap-1 px-1.5 py-1' : 'aspect-square flex items-center justify-center'} border`}
                style={{ backgroundColor: cardBg, borderColor: 'rgba(255,255,255,0.06)', borderRadius: `${borderRadius / 2}px` }}
              >
                <BrandIcon name={s === 'whatsappTutor' ? 'whatsapp' : s} className="w-2.5 h-2.5" />
                {linkStyle === 'list' && <span className="text-[5px] capitalize">{s}</span>}
              </div>
            ))}
          </div>
        )}
        <div className="mt-2 bg-white p-0.5 rounded" style={{ borderRadius: `${borderRadius / 2}px` }}>
          <QRCodeSVG value={`airnext.com.br/u/${p.slug || 'preview'}`} size={24} />
        </div>
        <p className="text-[5px] opacity-20 mt-1 tracking-[.2em] font-bold uppercase">AirNext</p>
      </div>
    </div>
  );
}

/* ─── PRODUCT MODAL ────────────────────────────────────── */
function ProductModal({ p, onClose }: { p: Product; onClose: () => void }) {
  const nav = useNavigate();
  const toast = useToast();
  const status = STATUS_LABEL[p.status || ''] || { label: p.status || '—', color: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20' };

  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-sm flex flex-col gap-3 scale-in">
        {/* Actions bar */}
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="flex items-center gap-1.5 px-3.5 py-2 rounded-full glass text-zinc-400 hover:text-white text-xs font-bold transition-all">
            <X className="h-3.5 w-3.5" /> Fechar
          </button>
          <div className="flex-1" />
          {p.slug && (
            <button
              onClick={() => window.open(`/u/${p.slug}`, '_blank', 'noopener,noreferrer')}
              className="px-3.5 py-2 rounded-full glass text-zinc-400 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <Eye className="h-3.5 w-3.5" /> Ver
            </button>
          )}
          {p.slug && (
            <button
              onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/u/${p.slug}`); toast.show('Link copiado!', 'success'); }}
              className="px-3.5 py-2 rounded-full glass text-zinc-400 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <Copy className="h-3.5 w-3.5" /> Link
            </button>
          )}
          <button
            onClick={() => nav(`/dashboard/perfil/${p.id}`)}
            className="px-4 py-3 rounded-full bg-neon-600 hover:bg-neon-500 text-white text-sm font-bold flex items-center gap-1.5 transition-all min-h-[48px]"
          >
            <Edit className="h-3.5 w-3.5" /> Editar
          </button>
        </div>

        {/* Phone */}
        <div className="bg-[#0a0a0a] rounded-[2.5rem] border-[10px] border-[#1c1c1e] shadow-2xl overflow-hidden h-[70vh] relative ring-1 ring-white/5">
          <div className="absolute top-0 inset-x-0 h-8 z-50 flex justify-center pt-2">
            <div className="w-24 h-5 bg-black rounded-full" />
          </div>
          <div className="h-full overflow-y-auto hide-scrollbar">
            <MiniPreview key={p.id} p={p} />
          </div>
          <div className="absolute bottom-2 inset-x-0 flex justify-center pointer-events-none">
            <div className="w-24 h-1 bg-white/20 rounded-full" />
          </div>
        </div>

        {/* Quick info */}
        <div className="glass rounded-2xl p-4 flex items-center gap-3">
          <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${CAT_GRADIENT[p.category || 'PERSONAL']} flex items-center justify-center shrink-0`}>
            {(() => { const Icon = PI[p.productType || ''] || CreditCard; return <Icon className="h-4.5 w-4.5 text-white" />; })()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-white truncate">{getName(p)}</p>
            <p className="text-[10px] text-zinc-600">{CN[p.category || ''] || p.category} · {PT[p.productType || ''] || p.productType}</p>
          </div>
          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${status.color}`}>{status.label}</span>
        </div>
      </div>
    </div>
  );
}

/* ─── STATS CARD ────────────────────────────────────────── */
function StatsCard({ icon: Icon, label, value, sub, gradient, trend }: { icon: any; label: string; value: string | number; sub?: string; gradient: string; trend?: [number, number, string?] }) {
  return (
    <div className="glass rounded-2xl p-4 flex items-center gap-3.5">
      <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0 shadow`}>
        <Icon className="h-5 w-5 text-black" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-black text-white leading-tight">{value}</p>
        {sub && <p className="text-[9px] text-zinc-600 mt-0.5">{sub}</p>}
        {trend && <TrendBadge cur={trend[0]} prev={trend[1]} label={trend[2]} className="mt-0.5 !text-[10px]" />}
      </div>
    </div>
  );
}

/* ─── PRODUCT CARD ─────────────────────────────────────── */
function ProductCard({ p, onClick }: { p: Product; onClick: () => void }) {
  const d = (p as any).profileData || {};
  const name = getName(p);
  const cat = p.category || 'PERSONAL';
  const Icon = PI[p.productType || ''] || CreditCard;
  const status = STATUS_LABEL[p.status || ''] || { label: p.status || '—', color: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20' };
  const primaryColor = d.__primaryColor || '#4DB5FF';
  const secondaryColor = d.__secondaryColor || '#4DB5FF';

  return (
    <div
      onClick={onClick}
      className="group relative glass rounded-2xl p-4 cursor-pointer hover:border-white/15 transition-all hover:scale-[1.01] active:scale-[0.99]"
    >
      {/* Cover thumbnail */}
      {d.capa && (
        <div className="w-full h-16 rounded-xl overflow-hidden mb-3">
          <img src={d.capa} alt="" className="w-full h-full object-cover" />
        </div>
      )}

      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div
          className="w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow"
          style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}
        >
          {d.foto
            ? <img src={d.foto} className="w-full h-full object-cover" />
            : <div className="w-full h-full flex items-center justify-center text-base font-black text-white">
                {name[0]?.toUpperCase() || '?'}
              </div>
          }
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-white truncate">{name}</p>
          <p className="text-[10px] text-zinc-600">{CN[cat] || cat}</p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${status.color}`}>
            {status.label}
          </span>
          <div className={`w-6 h-6 rounded-lg bg-gradient-to-br ${CAT_GRADIENT[cat]} flex items-center justify-center`}>
            <Icon className="h-3 w-3 text-white" />
          </div>
        </div>
      </div>

      {/* Hover arrow */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
        <ArrowRight className="h-4 w-4 text-zinc-500" />
      </div>
    </div>
  );
}

/* ─── ATALHO (tile estilo Apple) ───────────────────────── */
function Shortcut({ icon: Icon, title, sub, to, onClick, href, highlight }: {
  icon: React.ElementType; title: string; sub?: string; to?: string; onClick?: () => void; href?: string; highlight?: boolean;
}) {
  const cls = `group flex flex-col gap-3 rounded-[22px] border p-4 text-left outline-none transition-all hover:-translate-y-0.5 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4DB5FF]/60 ${
    highlight ? 'bg-[#4DB5FF] border-[#4DB5FF] shadow-lg shadow-[#4DB5FF]/25' : 'bg-[#1c1c1e]/70 border-[#4DB5FF]/60 shadow-[0_0_0_1px_rgba(77,181,255,0.08)] hover:border-[#4DB5FF] hover:bg-[#1c1c1e] hover:shadow-[0_0_20px_rgba(77,181,255,0.28)]'
  }`;
  const inner = (
    <>
      <span className={`h-10 w-10 rounded-2xl flex items-center justify-center ${highlight ? 'bg-black/15' : 'bg-white/10'}`}>
        <Icon className={`h-5 w-5 ${highlight ? 'text-black' : 'text-zinc-200'}`} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-white leading-tight">{title}</span>
        {sub && <span className={`block text-[11px] mt-0.5 leading-snug ${highlight ? 'text-white/80' : 'text-[#a1a1a6]'}`}>{sub}</span>}
      </span>
    </>
  );
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  if (href) return <a href={href} className={cls}>{inner}</a>;
  return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

/* ─── MAIN ──────────────────────────────────────────────── */
export default function DashboardHome() {
  const { user, products, visits, googleProducts } = useAuth();
  const [selected, setSelected] = useState<Product | null>(null);
  const toast = useToast();

  const activeProducts = (products || []).filter(p => p.status === 'ATIVO');
  const totalViews = visits.length;
  const totalClicks = visits.filter(v => v.type === 'nfc' || v.type === 'qr').length;
  const ageD = (v: { createdAt: string }) => (Date.now() - new Date(v.createdAt).getTime()) / 86400000;
  const views7 = visits.filter(v => ageD(v) <= 7).length;
  const viewsPrev7 = visits.filter(v => ageD(v) > 7 && ageD(v) <= 14).length;
  const clicks7 = visits.filter(v => (v.type === 'nfc' || v.type === 'qr') && ageD(v) <= 7).length;
  const clicksPrev7 = visits.filter(v => (v.type === 'nfc' || v.type === 'qr') && ageD(v) > 7 && ageD(v) <= 14).length;

  const firstName = user?.firstName || user?.name?.split(' ')[0] || 'Usuário';
  const firstActive = activeProducts[0];
  const editHref = firstActive ? `/dashboard/perfil/${firstActive.id}` : '/dashboard/produtos';
  const shareProfile = async () => {
    if (!firstActive?.slug) { toast.show('Ative um produto para ter um link para compartilhar.', 'info'); return; }
    const url = `${window.location.origin}/u/${firstActive.slug}`;
    try {
      if (navigator.share) { await navigator.share({ title: getName(firstActive), url }); return; }
      await navigator.clipboard.writeText(url);
      toast.show('Link do perfil copiado!', 'success');
    } catch { /* cancelado pelo usuário */ }
  };
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* Hero greeting */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-zinc-500 text-sm">{greeting} 👋</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white mt-0.5 truncate">{firstName}</h1>
        </div>
        <Link
          to="/ativar"
          className="flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-[#4DB5FF] hover:bg-[#7CC8FF] text-black text-sm font-semibold transition-all active:scale-95 shrink-0 min-h-[48px]"
        >
          <Zap className="h-4 w-4" /> Ativar Produto
        </Link>
      </div>

      {/* Cadastro incompleto: convida a preencher nome, sobrenome e telefone */}
      {user && !isAccountComplete(user) && (
        <Link to="/dashboard/conta" className="flex items-center gap-3 rounded-2xl border border-[#4DB5FF]/40 bg-[#4DB5FF]/10 hover:bg-[#4DB5FF]/15 p-4 transition-colors">
          <div className="h-10 w-10 rounded-2xl bg-[#4DB5FF]/20 flex items-center justify-center shrink-0"><UserCircle className="h-5 w-5 text-[#4DB5FF]" /></div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white">Complete os dados da sua conta</p>
            <p className="text-xs text-[#a1a1a6]">Nome, sobrenome e telefone ajudam no suporte e na recuperação da conta.</p>
          </div>
          <ArrowRight className="h-4 w-4 text-[#4DB5FF] shrink-0" />
        </Link>
      )}

      {/* AirNext Google: atalho para quem tem plaquinha de avaliações */}
      {(googleProducts || []).length > 0 && (
        <Link to="/dashboard/google" className="flex items-center gap-3 rounded-2xl border border-orange-400/20 bg-orange-400/5 hover:bg-orange-400/10 p-4 transition-colors">
          <div className="h-10 w-10 rounded-xl bg-orange-400/15 flex items-center justify-center shrink-0">
            <Star className="h-5 w-5 text-orange-300" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white">AirNext Google</p>
            <p className="text-xs text-zinc-400">{googleProducts.length === 1 ? '1 plaquinha ativa' : `${googleProducts.length} plaquinhas ativas`} — gerencie o link das suas avaliações</p>
          </div>
          <ArrowRight className="h-4 w-4 text-zinc-500 shrink-0" />
        </Link>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1">
        <StatsCard icon={Package} label="Produtos Ativos" value={activeProducts.length} gradient="from-[#7CC8FF] to-[#4DB5FF]" />
        <StatsCard icon={Users} label="Acessos" value={totalViews.toLocaleString('pt-BR')} sub="total" gradient="from-zinc-100 to-zinc-300" trend={[views7, viewsPrev7, '7 dias']} />
        <StatsCard icon={TrendingUp} label="Interações" value={totalClicks.toLocaleString('pt-BR')} sub="NFC + QR" gradient="from-orange-300 to-orange-400" trend={[clicks7, clicksPrev7, '7 dias']} />
      </div>

      {/* Atalhos */}
      <div>
        <h2 className="text-base font-semibold text-white mb-3">Atalhos</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          <Shortcut icon={Pencil} title="Editar perfil" sub={firstActive ? `Abrir ${getName(firstActive)}` : 'Escolher um perfil'} to={editHref} />
          <Shortcut icon={Package} title="Meus perfis" sub="Todos os seus produtos" to="/dashboard/produtos" />
          <Shortcut icon={Zap} title="Ativar produto" sub="Cartão, tag ou pulseira" to="/ativar" />
          <Shortcut icon={Share2} title="Compartilhar" sub="Enviar o link do perfil" onClick={shareProfile} />
          <Shortcut icon={Eye} title="Ver perfil público" sub="Como os outros veem" onClick={() => firstActive?.slug ? window.open(`/u/${firstActive.slug}`, '_blank', 'noopener,noreferrer') : toast.show('Ative um produto para ver o perfil público.', 'info')} />
          <Shortcut icon={UserCircle} title="Minha conta" sub={user?.phone ? maskPhone(user.phone) : 'Nome, telefone e idade'} to="/dashboard/conta" />
          <Shortcut icon={BarChart3} title="Estatísticas" sub="Acessos e interações" to="/dashboard/estatisticas" />
          <Shortcut icon={LifeBuoy} title="Suporte" sub="Dúvidas e ajuda" to="/dashboard/suporte" />
        </div>
      </div>

      {/* Perfis ao Vivo — carrossel principal, sincronizado com os mesmos dados
          usados nos editores (ProfileCustomizer/MyProfile) e no perfil público.
          Rola lateralmente, mostra em tempo real como cada perfil está e
          permite clicar para visitar a página real. */}
      {(products || []).length > 0 && (
        <div>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">Perfis ao Vivo</h2>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
            </div>
            <span className="text-[11px] text-zinc-600 font-medium lg:hidden">arraste para o lado →</span>
          </div>
          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory hide-scrollbar pb-2 -mx-1 px-1">
            {(products || []).filter(p => p.status === 'ATIVO').map(p => (
              <button
                key={p.id}
                onClick={() => p.slug ? window.open(`/u/${p.slug}`, '_blank', 'noopener,noreferrer') : setSelected(p)}
                className="group shrink-0 snap-center w-[150px] sm:w-[170px] text-left"
                title={p.slug ? 'Abrir perfil público em uma nova aba' : 'Ver produto'}
              >
                <div className="relative rounded-[1.75rem] border-[6px] border-[#1c1c1e] bg-[#0a0a0a] overflow-hidden aspect-[9/18] shadow-xl transition-transform duration-300 group-hover:scale-[1.04] group-active:scale-95 ring-1 ring-white/5 group-hover:ring-emerald-400/40">
                  <MiniPreview p={p} />
                  {/* Overlay ao passar o mouse: CTA de visitar */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur text-white text-[10px] font-bold">
                      <ExternalLink className="h-3 w-3" /> Visitar
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-[11px] font-bold text-white truncate">{getName(p)}</p>
                <p className="text-[10px] text-zinc-600 truncate">{CN[p.category || 'PERSONAL']}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Products Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white">Meus Produtos</h2>
          <span className="text-[11px] text-zinc-600 font-medium">{(products || []).length} produto{(products || []).length !== 1 ? 's' : ''}</span>
        </div>

        {(products || []).length === 0 ? (
          /* Empty state */
          <div className="glass rounded-2xl p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.07] flex items-center justify-center mx-auto mb-4">
              <Zap className="h-8 w-8 text-zinc-300" />
            </div>
            <h3 className="text-base font-bold text-white mb-2">Comece escolhendo o nome do seu AirNext</h3>
            <p className="text-sm text-zinc-500 max-w-xs mx-auto mb-5">
              Escolha seu endereço e use grátis, assine o Pro ou ative um produto com NFC.
            </p>
            <Link
              to="/comecar"
              className="inline-flex items-center gap-2 px-5 py-3 bg-neon-600 hover:bg-neon-500 rounded-xl text-white text-sm font-bold transition-all active:scale-95 min-h-[48px]"
            >
              <Zap className="h-4 w-4" /> Começar agora
            </Link>
            <div className="mt-4">
              <Link to="/ativar" className="text-sm font-semibold text-brand-400 hover:underline">
                Já tenho um produto: ativar com código
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {(products || []).map(p => (
              <ProductCard key={p.id} p={p} onClick={() => setSelected(p)} />
            ))}
          </div>
        )}
      </div>

      {/* Mais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a href="/" className="rounded-[22px] bg-[#1c1c1e]/70 border border-white/8 hover:border-white/20 p-4 flex items-center gap-3.5 transition-all group">
          <span className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center shrink-0"><Globe className="h-5 w-5 text-zinc-200" /></span>
          <span className="flex-1 min-w-0"><span className="block text-sm font-semibold text-white">Visitar o site</span><span className="block text-[11px] text-[#a1a1a6]">Conheça novos produtos AirNext</span></span>
          <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
        </a>
        <Link to="/ativar" className="rounded-[22px] bg-[#1c1c1e]/70 border border-white/8 hover:border-white/20 p-4 flex items-center gap-3.5 transition-all group">
          <span className="h-10 w-10 rounded-2xl bg-orange-400/15 flex items-center justify-center shrink-0"><QrCode className="h-5 w-5 text-orange-300" /></span>
          <span className="flex-1 min-w-0"><span className="block text-sm font-semibold text-white">Escanear QR Code</span><span className="block text-[11px] text-[#a1a1a6]">Ative um produto com a câmera</span></span>
          <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
        </Link>
      </div>

      {/* Product Modal */}
      {selected && <ProductModal p={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}