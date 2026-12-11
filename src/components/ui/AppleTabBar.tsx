import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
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
 * Barra de abas fixa no rodapé (celular e tablet; no computador vale a barra lateral).
 * Ícone + rótulo curtos, aba ativa em destaque. Pode ser escondida: `hidden` desliza a barra para fora
 * e um botão flutuante pequeno a traz de volta, liberando a tela para o conteúdo.
 */
export function AppleTabBar({ items, label = 'Navegação principal', hidden = false, onToggle }: {
  items: TabBarItem[]; label?: string; hidden?: boolean; onToggle?: () => void;
}) {
  return (
    <>
      <nav
        aria-label={label}
        aria-hidden={hidden}
        className={`lg:hidden fixed inset-x-0 bottom-0 z-[46] border-t border-white/10 bg-black/70 backdrop-blur-2xl backdrop-saturate-150 transition-transform duration-200 motion-reduce:transition-none ${hidden ? 'translate-y-full' : 'translate-y-0'}`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            tabIndex={hidden ? -1 : 0}
            aria-label="Esconder barra de navegação"
            className="tabbar-chrome absolute -top-5 left-1/2 flex h-5 w-14 -translate-x-1/2 items-center justify-center rounded-t-xl border border-b-0 border-white/10 bg-black/70 text-zinc-500 backdrop-blur-2xl hover:text-white"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <ul className="mx-auto flex h-[3.25rem] max-w-md items-stretch justify-around px-2">
          {items.map((item) => {
            const Icon = item.icon;
            const inner = (
              <>
                <span className="relative flex h-7 items-center justify-center">
                  <Icon
                    className={`h-[1.5rem] w-[1.5rem] transition-colors ${item.active ? 'text-white' : 'text-zinc-500'}`}
                    strokeWidth={item.active ? 2.3 : 1.7}
                    aria-hidden="true"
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
            const cls = 'flex h-full w-full touch-manipulation flex-col items-center justify-center gap-1 select-none transition-opacity active:opacity-60';
            return (
              <li key={item.key} className="flex-1">
                {item.to ? (
                  <Link to={item.to} tabIndex={hidden ? -1 : 0} aria-current={item.active ? 'page' : undefined} data-tour={item.tour} className={cls}>{inner}</Link>
                ) : (
                  <button type="button" tabIndex={hidden ? -1 : 0} onClick={item.onClick} aria-current={item.active ? 'page' : undefined} className={cls}>{inner}</button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {onToggle && hidden && (
        <button
          type="button"
          onClick={onToggle}
          aria-label="Mostrar barra de navegação"
          className="lg:hidden tabbar-chrome fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] left-4 z-[46] flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-black/70 text-zinc-300 shadow-lg backdrop-blur-2xl active:scale-95"
        >
          <ChevronUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </>
  );
}
