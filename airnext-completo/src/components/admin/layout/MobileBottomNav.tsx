import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MoreHorizontal, X, LogOut, ArrowLeftCircle, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import { menuItems, menuGroups, menuIconTone } from '@/components/admin/layout/Sidebar';
import type { AdminModule } from '@/types/admin';
import { AppleTabBar } from '@/components/ui/AppleTabBar';

/** Abas fixas da barra inferior; o resto fica em "Mais". */
const PRIMARY: AdminModule[] = ['dashboard', 'orders', 'products', 'lots'];

interface MobileBottomNavProps {
  active: AdminModule;
  onNavigate: (module: AdminModule) => void;
  onLogout: () => void;
  badges?: Partial<Record<AdminModule, number>>;
}

/**
 * Barra de navegação fixa no rodapé — só no celular/tablet (some em lg+, onde
 * vale a Sidebar). Os 4 módulos mais usados ficam na barra; os demais abrem
 * numa folha "Mais" logo acima dela.
 */
export function MobileBottomNav({ active, onNavigate, onLogout, badges }: MobileBottomNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  const primary = PRIMARY.map((id) => menuItems.find((m) => m.id === id)!).filter(Boolean);
  const secondary = menuItems.filter((m) => !PRIMARY.includes(m.id));
  const moreActive = secondary.some((m) => m.id === active);
  const moreBadge = secondary.reduce((sum, m) => sum + (badges?.[m.id] || 0), 0);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMoreOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  const go = (id: AdminModule) => { setMoreOpen(false); onNavigate(id); };

  return (
    <div className="lg:hidden">
      {moreOpen && (
        <>
          <div className="fixed inset-0 z-[44] bg-black/60 backdrop-blur-sm" onClick={() => setMoreOpen(false)} />
          <div
            role="dialog"
            aria-label="Mais opções"
            className="fixed inset-x-0 z-[45] max-h-[75dvh] overflow-y-auto overscroll-contain rounded-t-3xl border border-b-0 border-zinc-800 bg-zinc-950 p-4 shadow-2xl"
            style={{ bottom: 'calc(3.25rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-zinc-200">Mais opções</p>
              <button onClick={() => setMoreOpen(false)} aria-label="Fechar" className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              {menuGroups.map((group) => {
                const items = secondary.filter((m) => group.ids.includes(m.id));
                if (items.length === 0) return null;
                return (
                  <div key={group.label}>
                    <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">{group.label}</p>
                    <div className="grid grid-cols-3 gap-2">
                      {items.map((item) => {
                        const Icon = item.icon;
                        const isActive = active === item.id;
                        const badge = badges?.[item.id] || 0;
                        return (
                          <button
                            key={item.id}
                            onClick={() => go(item.id)}
                            className={cn(
                              'relative flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-center text-[11px] font-medium leading-tight transition-colors',
                              isActive ? 'border-white/30 bg-white/10 text-white' : 'border-zinc-800 bg-zinc-900 text-zinc-300 active:bg-zinc-800'
                            )}
                          >
                            <Icon className={cn('h-5 w-5', menuIconTone[item.id] || 'text-zinc-300')} />
                            {item.label}
                            {badge > 0 && (
                              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff453a] px-1 text-[10px] font-semibold text-white">{badge}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 space-y-1 border-t border-zinc-900 pt-3">
              <a href="/painel-imagens" target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-400 active:bg-zinc-900">
                <ImageIcon className="h-4 w-4" /> Imagens do site
              </a>
              <Link to="/dashboard" onClick={() => setMoreOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-400 active:bg-zinc-900">
                <ArrowLeftCircle className="h-4 w-4" /> Voltar ao app do cliente
              </Link>
              <button onClick={() => { setMoreOpen(false); onLogout(); }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-400 active:bg-red-500/10">
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </div>
          </div>
        </>
      )}

      <AppleTabBar
        items={[
          ...primary.map((item) => ({
            key: item.id,
            label: item.label,
            icon: item.icon,
            active: active === item.id || (item.id === 'lots' && active === 'google'),
            badge: badges?.[item.id] || 0,
            onClick: () => go(item.id),
          })),
          { key: 'more', label: 'Mais', icon: MoreHorizontal, active: moreOpen || moreActive, badge: moreBadge, onClick: () => setMoreOpen((v) => !v) },
        ]}
      />
    </div>
  );
}
