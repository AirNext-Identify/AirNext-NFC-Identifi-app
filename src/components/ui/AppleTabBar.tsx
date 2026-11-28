import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

export interface TabBarItem {
  key: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  /** Navegação por rota (Link) ou por callback (button). */
  to?: string;
  onClick?: () => void;
  badge?: number;
  /** Marca para o tour guiado, se houver. */
  tour?: string;
}

/**
 * Barra de abas fixa no rodapé, no padrão Apple (UITabBar):
 * vidro fosco escuro, linha fina no topo, ícone + rótulo curtos, aba ativa em
 * branco e as demais em cinza. Sem verde: o destaque é só o contraste.
 * Só aparece abaixo de lg (no desktop vale a barra lateral).
 */
export function AppleTabBar({ items, label = 'Navegação principal' }: { items: TabBarItem[]; label?: string }) {
  return (
    <nav
      aria-label={label}
      className="lg:hidden fixed inset-x-0 bottom-0 z-[46] border-t border-white/10 bg-black/70 backdrop-blur-2xl backdrop-saturate-150"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <ul className="mx-auto flex h-[3.25rem] max-w-md items-stretch justify-around px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const inner = (
            <>
              <span className="relative flex h-7 items-center justify-center">
                <Icon
                  className={`h-[1.6rem] w-[1.6rem] transition-colors ${item.active ? 'text-white' : 'text-zinc-500'}`}
                  strokeWidth={item.active ? 2.3 : 1.7}
                />
                {!!item.badge && item.badge > 0 && (
                  <span className="absolute -right-2.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff453a] px-1 text-[10px] font-semibold leading-none text-white">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className={`text-[10px] leading-none tracking-tight transition-colors ${item.active ? 'font-semibold text-white' : 'font-medium text-zinc-500'}`}>
                {item.label}
              </span>
            </>
          );
          const cls = 'flex h-full w-full flex-col items-center justify-center gap-1 select-none active:opacity-60 transition-opacity';
          return (
            <li key={item.key} className="flex-1">
              {item.to ? (
                <Link to={item.to} aria-current={item.active ? 'page' : undefined} data-tour={item.tour} className={cls}>{inner}</Link>
              ) : (
                <button type="button" onClick={item.onClick} aria-current={item.active ? 'page' : undefined} className={cls}>{inner}</button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
