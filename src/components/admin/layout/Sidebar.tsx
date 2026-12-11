import BrandText from '@/components/BrandText';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Boxes,
  Cpu,
  CalendarClock,
  Bell,
  BarChart3,
  Settings,
  Menu,
  X,
  Sliders,
  BookOpen,
  LogOut,
  ArrowLeftCircle,
  Image as ImageIcon,
  ShoppingBag,
  Star,
  Printer,
  QrCode,
  Wallet,
  Flag,
  BadgeCheck,
  Crown,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn, getInitials } from '@/lib/adminUtils';
import type { AdminModule } from '@/types/admin';

export const menuItems: { id: AdminModule; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Pedidos', icon: ShoppingBag },
  { id: 'financeiro', label: 'Financeiro', icon: Wallet },
  { id: 'feedbacks', label: 'Feedbacks', icon: Star },
  { id: 'reports', label: 'Denúncias', icon: Flag },
  { id: 'verifications', label: 'Verificações', icon: BadgeCheck },
  { id: 'proRequests', label: 'Pedidos Pro', icon: Crown },
  { id: 'customers', label: 'Clientes', icon: Users },
  { id: 'products', label: 'Produtos', icon: CreditCard },
  { id: 'lots', label: 'Lotes', icon: Boxes },
  { id: 'nfc', label: 'Programador NFC', icon: Cpu },
  { id: 'labels', label: 'Etiquetas & Gravação', icon: Printer },
  { id: 'stickers', label: 'Adesivos QR', icon: QrCode },
  { id: 'validity', label: 'Validade', icon: CalendarClock },
  { id: 'notifications', label: 'Notificações', icon: Bell },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'guide', label: 'Manual & Guia NFC', icon: BookOpen },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

/** Cor do ícone de cada módulo (um tom por módulo, em vez de tudo verde). */
export const menuIconTone: Partial<Record<AdminModule, string>> = {
  dashboard: 'text-zinc-100',
  orders: 'text-orange-300',
  financeiro: 'text-emerald-300',
  feedbacks: 'text-red-300',
  reports: 'text-red-400',
  verifications: 'text-sky-300',
  proRequests: 'text-[#4DB5FF]',
  customers: 'text-teal-300',
  products: 'text-orange-400',
  lots: 'text-zinc-300',
  nfc: 'text-neon-400',
  labels: 'text-teal-400',
  stickers: 'text-red-300',
  validity: 'text-orange-300',
  notifications: 'text-red-400',
  analytics: 'text-neon-300',
  guide: 'text-zinc-300',
  settings: 'text-zinc-400',
};

/** Menu organizado por seção (desktop e "Mais" do celular). */
export const menuGroups: { label: string; ids: AdminModule[] }[] = [
  { label: 'Geral', ids: ['dashboard'] },
  { label: 'Vendas', ids: ['orders', 'financeiro', 'customers', 'feedbacks'] },
  { label: 'Produção', ids: ['products', 'lots', 'nfc', 'labels', 'stickers'] },
  { label: 'Gestão', ids: ['validity', 'proRequests', 'notifications', 'reports', 'verifications', 'analytics'] },
  { label: 'Sistema', ids: ['guide', 'settings'] },
];

interface SidebarProps {
  active: AdminModule;
  onNavigate: (module: AdminModule) => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  userName?: string;
  userEmail?: string;
  onLogout: () => void;
  badges?: Partial<Record<AdminModule, number>>;
}

export function Sidebar({ active, onNavigate, mobileOpen, onToggleMobile, userName, userEmail, onLogout, badges }: SidebarProps) {
  return (
    <>
      <button
        onClick={onToggleMobile}
        className="hidden"
        title="Abrir menu"
      >
        {mobileOpen ? <X className="h-5 w-5 text-white" /> : <Menu className="h-5 w-5" />}
      </button>

      <aside
        className={cn(
          'fixed left-0 top-0 z-30 hidden h-[100dvh] w-64 flex-col border-r border-zinc-800 bg-zinc-950 lg:flex'
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-zinc-900 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-neon-500 to-neon-600 shadow-md shadow-neon-500/20">
            <Sliders className="h-5 w-5 text-black" />
          </div>
          <div>
            <h1 className="text-2xl tracking-wide text-zinc-100"><BrandText /></h1>
            <p className="text-[10px] font-medium uppercase tracking-wider text-neon-400">Gestão ERP</p>
          </div>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-4 [scrollbar-width:thin] [scrollbar-color:#3f3f46_transparent]">
          {menuGroups.map((group) => (
            <div key={group.label} className="pb-2">
              <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">{group.label}</p>
              <div className="space-y-0.5">
                {group.ids.map((id) => {
                  const item = menuItems.find((m) => m.id === id);
                  if (!item) return null;
                  const Icon = item.icon;
                  const isActive = active === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onNavigate(item.id);
                        if (mobileOpen) onToggleMobile();
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all',
                        isActive
                          ? 'bg-zinc-900 text-zinc-100 shadow-sm'
                          : 'text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200'
                      )}
                    >
                      <Icon className={cn('h-4.5 w-4.5', menuIconTone[item.id] || 'text-zinc-300', !isActive && 'opacity-80')} />
                      {item.label}
                      {!!badges?.[item.id] && (
                        <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-neon-500 px-1.5 text-[11px] font-bold text-white animate-pulse">
                          {badges[item.id]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <a
            href="/painel-imagens"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-500 transition-all hover:bg-zinc-900/50 hover:text-zinc-200"
          >
            <ImageIcon className="h-4.5 w-4.5 text-zinc-500" />
            Imagens do site
          </a>

          <Link
            to="/dashboard"
            onClick={() => mobileOpen && onToggleMobile()}
            className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-500 transition-all hover:bg-zinc-900/50 hover:text-zinc-200"
          >
            <ArrowLeftCircle className="h-4.5 w-4.5 text-zinc-500" />
            Voltar ao app do cliente
          </Link>
        </nav>

        <div className="shrink-0 border-t border-zinc-900 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-zinc-900/50 px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-zinc-200">
              {getInitials(userName || 'Admin AirNext')}
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <p className="truncate text-sm font-medium text-zinc-200">{userName || 'Admin AirNext'}</p>
              <p className="truncate text-xs text-zinc-500">{userEmail || ''}</p>
            </div>
            <button
              onClick={onLogout}
              title="Sair"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
