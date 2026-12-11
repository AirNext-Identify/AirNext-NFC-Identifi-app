import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LayoutDashboard, Package, BarChart3, LogOut, Menu, Zap, HelpCircle, Bell, X, Globe, Star, UserCircle, Pencil, ChevronDown, Home, Layers, Crown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useState, useEffect, useRef, useMemo } from 'react';
import Logo from './Logo';
import NotificationCenter from './NotificationCenter';
import PushPrompt from './PushPrompt';
import { useToast } from './Toast';
import { WelcomeTour, HelpFab } from './dashboard/WelcomeTour';
import { supabase } from '../lib/supabase';
import { AppleTabBar, type TabBarItem } from './ui/AppleTabBar';
import { profileEditPath } from '../lib/freeBio';
import { notifySystem, playAlert } from '../lib/alertSound';
import { AlertsPermissionPill } from './AlertsPermissionPill';

const tourKey = (id: string) => `airnext:tour:${id}`;
const TOUR_ANCHORS: Record<string, string> = {
  '/dashboard/produtos': 'perfil',
  '/dashboard/estatisticas': 'estatisticas',
  '/dashboard/conta': 'conta',
  '/dashboard/suporte': 'suporte',
};

export default function DashboardLayout() {
 const { user, logout, notifications, loading, googleProducts, products } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  // Preferências de navegação (lembradas no aparelho): menu lateral recolhido e barra inferior escondida.
  const readPref = (k: string) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
  const [collapsed, setCollapsed] = useState(() => readPref('airnext:nav:collapsed'));
  const [tabsHidden, setTabsHidden] = useState(() => readPref('airnext:nav:tabs-hidden'));
  const savePref = (k: string, v: boolean) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* sem storage */ } };
  const toggleCollapsed = () => setCollapsed(v => { savePref('airnext:nav:collapsed', !v); return !v; });
  const toggleTabs = () => setTabsHidden(v => { savePref('airnext:nav:tabs-hidden', !v); return !v; });
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const seenIds = useRef<Set<string> | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourDone, setTourDone] = useState(true);

  // Primeiro acesso: contas criadas nos últimos 7 dias veem o tour de boas-vindas UMA vez, na vida da conta.
  // O "já viu" fica no cadastro da conta (user_metadata), então não volta a cada login nem em outro aparelho.
  // O tour é marcado como visto assim que aparece (fechar a aba no meio dele também conta).
  const markTourDone = () => {
    if (!user) return;
    try { localStorage.setItem(tourKey(user.id), 'done'); } catch { /* ignore */ }
    void supabase.auth.updateUser({ data: { airnext_tour_done: true } }).catch(() => { /* ignora */ });
  };
  useEffect(() => {
    if (loading || !user || user.role === 'ADMIN') return;
    let done = false;
    try { done = localStorage.getItem(tourKey(user.id)) === 'done'; } catch { /* sem storage */ }
    setTourDone(done);
    if (done) return;
    const created = user.createdAt ? new Date(`${user.createdAt}T00:00:00`).getTime() : 0;
    const recent = created > 0 && Date.now() - created < 7 * 86400000;
    if (!recent) return;
    let off = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void supabase.auth.getUser().then(({ data }) => {
      if (off) return;
      if (data.user?.user_metadata?.airnext_tour_done === true) {
        try { localStorage.setItem(tourKey(user.id), 'done'); } catch { /* ignore */ }
        setTourDone(true);
        return;
      }
      timer = setTimeout(() => { setTourOpen(true); markTourDone(); }, 800);
    });
    return () => { off = true; if (timer) clearTimeout(timer); };
  }, [loading, user?.id]);

  const closeTour = () => {
    setTourOpen(false);
    setTourDone(true);
    markTourDone();
  };
  const doLogout = () => { logout(); nav('/'); };

  // Toast discreto sempre que uma notificação nova (ainda não vista nesta
  // sessão) chegar — inclui as que vêm em tempo real via Supabase Realtime.
  useEffect(() => {
    // Enquanto o AuthContext ainda está carregando (loadUserData em voo),
    // `notifications` pode estar vazio ou parcialmente populado. Esperar
    // `loading` virar false garante que o baseline abaixo é capturado
    // depois que TODO o histórico inicial (login + visitas) já chegou de
    // uma vez — em vez de capturar um baseline vazio e, no próximo render,
    // tratar o lote inteiro de notificações antigas como "novo" e disparar
    // um toast por item, tudo em sequência síncrona.
    if (loading) return;

    if (seenIds.current === null) {
      // Primeira carga (já com os dados prontos): só registra o que já
      // existe, sem disparar toasts retroativos para notificações antigas.
      seenIds.current = new Set(notifications.map(n => n.id));
      return;
    }
    for (const n of notifications) {
      if (seenIds.current.has(n.id)) continue;
      seenIds.current.add(n.id);
      toast.show(n.message, n.type === 'login' ? 'success' : 'info');
      // Som em qualquer alerta novo (visita, mensagem do admin, ativação...). O login é do próprio cliente: sem som.
      if (n.type !== 'login') { playAlert({ kind: 'success' }); notifySystem(n.title || 'AirNext', n.message, `n-${n.id}`); }
    }
  }, [notifications, toast, loading]);

  // Menu agrupado (estilo Linktree): o que o cliente faz, o que acompanha e a conta.
  const GROUPS: { label: string; items: { name: string; href: string; icon: any }[] }[] = [
    { label: 'Meu perfil', items: [
      { name: 'Início', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Perfis', href: '/dashboard/produtos', icon: Package },
      ...((googleProducts || []).length > 0 ? [{ name: 'Avaliações Google', href: '/dashboard/google', icon: Star }] : []),
    ] },
    { label: 'Crescer', items: [
      { name: 'Estatísticas', href: '/dashboard/estatisticas', icon: BarChart3 },
      { name: 'AirNext Pro', href: '/dashboard/pro', icon: Crown },
    ] },
    { label: 'Conta', items: [
      { name: 'Minha conta', href: '/dashboard/conta', icon: UserCircle },
      { name: 'Suporte', href: '/dashboard/suporte', icon: HelpCircle },
    ] },
  ];

  // Atalho "Editar perfil": abre direto o perfil ativo mais recente; sem perfil ativo, vai para a lista.
  const editHref = useMemo(() => {
    const list = products || [];
    return profileEditPath(list.find(p => p.status === 'ATIVO') || list[0]);
  }, [products]);

  // "Perfis" cobre a lista, o editor de qualquer perfil e o editor de link na bio.
  const PROFILE_PATHS = ['/dashboard/produtos', '/dashboard/perfil', '/dashboard/link-bio'];
  const isActive = (href: string) => {
    if (href === '/dashboard') return loc.pathname === '/dashboard';
    if (href === '/dashboard/produtos') return PROFILE_PATHS.some(p => loc.pathname.startsWith(p));
    return loc.pathname.startsWith(href);
  };

  const unreadCount = (notifications || []).filter(n => !n.read).length;

  // Barra inferior (celular/tablet): os 5 destinos mais usados.
  const tabs: TabBarItem[] = [
    { key: 'home', label: 'Início', to: '/dashboard', icon: Home, active: isActive('/dashboard') },
    { key: 'perfis', label: 'Perfis', to: '/dashboard/produtos', icon: Layers, active: isActive('/dashboard/produtos') || isActive('/dashboard/google') },
    { key: 'ativar', label: 'Ativar', to: '/ativar', icon: Zap, active: loc.pathname.startsWith('/ativar'), tour: 'ativar-tab' },
    { key: 'stats', label: 'Estatísticas', to: '/dashboard/estatisticas', icon: BarChart3, active: isActive('/dashboard/estatisticas') },
    { key: 'conta', label: 'Conta', to: '/dashboard/conta', icon: UserCircle, active: isActive('/dashboard/conta') || isActive('/dashboard/suporte') },
  ];

  // Gaveta do celular: Esc fecha e a página de trás não rola.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);
  useEffect(() => { setOpen(false); setMenuOpen(false); }, [loc.pathname]);

  /** `rail` = menu lateral recolhido (só ícones, só no computador). */
  const renderSidebar = (rail: boolean) => (
    <div className="flex h-full flex-col">
      <div className={`flex items-center pt-5 pb-5 ${rail ? 'justify-center px-2' : 'justify-between px-5'}`}>
        {rail ? <Link to="/dashboard" aria-label="AirNext, início"><Logo size="sm" /></Link> : <Logo size="md" />}
        <button type="button" aria-label="Fechar menu" className="lg:hidden flex h-10 w-10 items-center justify-center rounded-full text-zinc-500 hover:bg-white/5" onClick={() => setOpen(false)}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className={rail ? 'px-2' : 'px-3'}>
        <Link to="/ativar" data-tour="ativar" title={rail ? 'Ativar produto' : undefined} aria-label="Ativar produto"
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-ap-btn text-sm font-bold text-ap-btn-fg transition hover:bg-ap-btn-hover active:scale-[0.98] ${rail ? 'w-full' : 'px-4'}`}>
          <Zap className="h-4 w-4" aria-hidden="true" />{!rail && 'Ativar produto'}
        </Link>
      </div>

      <nav aria-label="Menu do painel" className={`mt-4 flex-1 space-y-4 overflow-y-auto overscroll-contain pb-2 ${rail ? 'px-2' : 'px-3'}`}>
        {GROUPS.map(g => (
          <div key={g.label}>
            {!rail && <p className="mb-1 px-3 text-xs font-bold text-zinc-500">{g.label}</p>}
            <ul className="space-y-0.5">
              {g.items.map(n => {
                const on = isActive(n.href);
                return (
                  <li key={n.name}>
                    <Link to={n.href} data-tour={TOUR_ANCHORS[n.href]} title={rail ? n.name : undefined} aria-label={rail ? n.name : undefined} aria-current={on ? 'page' : undefined}
                      className={`flex min-h-[44px] items-center gap-3 rounded-xl text-sm font-semibold transition-colors ${rail ? 'justify-center px-0' : 'px-3'} ${on ? 'bg-white/10 text-white' : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'}`}>
                      <n.icon className={`h-[18px] w-[18px] shrink-0 ${on ? 'text-white' : 'text-zinc-500'}`} aria-hidden="true" />
                      {!rail && <span className="truncate">{n.name}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <Link to="/" title={rail ? 'Visitar site' : undefined} aria-label={rail ? 'Visitar site' : undefined}
          className={`flex min-h-[44px] items-center gap-3 rounded-xl text-sm font-medium text-zinc-500 transition-colors hover:bg-white/5 hover:text-zinc-300 ${rail ? 'justify-center' : 'px-3'}`}>
          <Globe className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />{!rail && 'Visitar site'}
        </Link>
      </nav>

      <div className={`mt-auto border-t border-white/5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-3 ${rail ? 'px-2' : 'px-3'}`}>
        <Link to="/dashboard/conta" title={rail ? user?.name : undefined} aria-label={rail ? 'Minha conta' : undefined}
          className={`mb-1 flex min-h-[48px] items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-white/5 ${rail ? 'justify-center' : ''}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ap-btn text-xs font-semibold text-ap-btn-fg">{user?.name?.charAt(0)}</span>
          {!rail && <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-white">{user?.name}</span><span className="block truncate text-[11px] text-zinc-500">{user?.email}</span></span>}
        </Link>
        <button type="button" onClick={doLogout} title={rail ? 'Sair' : undefined} aria-label="Sair"
          className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl text-sm font-medium text-zinc-500 transition-colors hover:bg-red-500/10 hover:text-red-400 ${rail ? 'justify-center' : 'px-3'}`}>
          <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />{!rail && 'Sair'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="dash-light min-h-screen bg-surface" style={{ ['--nav-offset' as any]: tabsHidden ? '0px' : '3.25rem' }}>
      {/* Gaveta do celular */}
      <div className={`fixed inset-0 z-[60] lg:hidden transition-opacity ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden={!open}>
        <button type="button" tabIndex={open ? 0 : -1} aria-label="Fechar menu" className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div role="dialog" aria-modal="true" aria-label="Menu" className={`fixed inset-y-0 left-0 w-[19rem] max-w-[86vw] border-r border-white/5 bg-surface-900 pt-[env(safe-area-inset-top,0px)] shadow-2xl transition-transform duration-200 motion-reduce:transition-none ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          {renderSidebar(false)}
        </div>
      </div>

      {/* Menu lateral do computador (recolhível) */}
      <aside className={`hidden border-r border-white/5 bg-surface-900 transition-[width] duration-200 motion-reduce:transition-none lg:fixed lg:inset-y-0 lg:z-30 lg:flex lg:flex-col ${collapsed ? 'lg:w-[72px]' : 'lg:w-60'}`}>
        {renderSidebar(collapsed)}
      </aside>

      <div className={`flex min-h-screen min-w-0 flex-col transition-[padding] duration-200 motion-reduce:transition-none ${collapsed ? 'lg:pl-[72px]' : 'lg:pl-60'}`}>
        {/* Barra do topo */}
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-white/5 bg-surface/85 px-3 backdrop-blur-xl sm:px-4 lg:px-8 pt-[env(safe-area-inset-top,0px)] box-content">
          <button type="button" aria-label="Abrir menu" aria-expanded={open} className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/5 hover:text-white lg:hidden" onClick={() => setOpen(true)}>
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'} aria-pressed={collapsed} onClick={toggleCollapsed}
            className="hidden h-10 w-10 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/5 hover:text-white lg:flex">
            {collapsed ? <PanelLeftOpen className="h-5 w-5" aria-hidden="true" /> : <PanelLeftClose className="h-5 w-5" aria-hidden="true" />}
          </button>
          <div className="lg:hidden"><Logo size="sm" /></div>
          <div className="flex-1" />
          <Link to={editHref} className="hidden min-h-[40px] items-center gap-1.5 rounded-full border border-white/10 px-3.5 text-sm font-semibold text-zinc-300 transition-colors hover:bg-white/5 sm:inline-flex">
            <Pencil className="h-4 w-4" aria-hidden="true" /> Editar perfil
          </Link>
          <button type="button" onClick={() => setNotifOpen(true)} aria-label={unreadCount > 0 ? `${unreadCount} notificações novas` : 'Notificações'}
            className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-all ${unreadCount > 0 ? 'bell-lit' : 'text-zinc-400 hover:bg-white/5 hover:text-white'}`}>
            <Bell className={`h-5 w-5 ${unreadCount > 0 ? 'bell-ring' : ''}`} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#4DB5FF] px-1 text-[10px] font-bold leading-none text-black">
                <span className="relative">{unreadCount > 9 ? '9+' : unreadCount}</span>
              </span>
            )}
          </button>
          <div className="relative">
            <button type="button" onClick={() => setMenuOpen(v => !v)} aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Menu da conta" className="flex min-h-[44px] items-center gap-1 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-white/5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ap-btn text-[11px] font-semibold text-ap-btn-fg">{user?.name?.charAt(0)}</span>
              <ChevronDown className={`h-3.5 w-3.5 text-zinc-500 transition-transform ${menuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div role="menu" className="scale-in absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-white/10 bg-surface-900 p-1.5 shadow-xl shadow-black/20">
                  <div className="mb-1 border-b border-white/10 px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                    <p className="truncate text-[11px] text-zinc-500">{user?.email}</p>
                  </div>
                  {[
                    { to: '/dashboard/conta', icon: UserCircle, label: 'Minha conta' },
                    { to: editHref, icon: Pencil, label: 'Editar perfil' },
                    { to: '/dashboard/produtos', icon: Package, label: 'Meus perfis' },
                    ...((googleProducts || []).length > 0 ? [{ to: '/dashboard/google', icon: Star, label: 'Avaliações Google' }] : []),
                    { to: '/dashboard/pro', icon: Crown, label: 'AirNext Pro' },
                    { to: '/dashboard/suporte', icon: HelpCircle, label: 'Suporte' },
                  ].map(i => (
                    <Link key={i.label} to={i.to} role="menuitem" onClick={() => setMenuOpen(false)} className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm text-zinc-200 transition-colors hover:bg-white/8">
                      <i.icon className="h-4 w-4 text-ap-link" aria-hidden="true" /> {i.label}
                    </Link>
                  ))}
                  <button type="button" onClick={() => { setMenuOpen(false); doLogout(); }} role="menuitem" className="mt-1 flex min-h-[44px] w-full items-center gap-3 rounded-xl border-t border-white/10 px-3 text-sm text-red-500 transition-colors hover:bg-red-500/10">
                    <LogOut className="h-4 w-4" aria-hidden="true" /> Sair
                  </button>
                </div>
              </>
            )}
          </div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[1400px] flex-1 overflow-x-clip px-4 py-5 pb-[calc(var(--nav-offset)+2.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-8 lg:py-8 lg:pb-8"><Outlet /></main>
      </div>

      <AppleTabBar items={tabs} hidden={tabsHidden} onToggle={toggleTabs} />
      <NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} />
      <PushPrompt />
      <AlertsPermissionPill />
      <WelcomeTour open={tourOpen} firstName={user?.firstName || user?.name?.split(' ')[0]} onClose={closeTour} />
      {!tourOpen && <HelpFab pulse={!tourDone} onStartTour={() => setTourOpen(true)} />}
    </div>
  );
}
