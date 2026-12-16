import { useEffect, useRef, useState, type ReactNode } from 'react';

type TabId = 'home' | 'shop';

interface Props {
  home: ReactNode;
  shop: ReactNode;
  homeLabel: string;
  shopLabel: string;
  /** Fundo claro? Ajusta o contraste da pílula. */
  light: boolean;
  /** Cor de destaque do perfil (pílula ativa fica branca; o sublinhado do foco usa esta cor). */
  accent: string;
  /** Quantos blocos existem na aba Shop (só para o leitor de tela). */
  shopCount: number;
  /** Aba que abre primeiro quando o endereço não pede uma (padrão: links). */
  initial?: TabId;
}

/**
 * Seletor de abas no estilo Linktree: [ Links | Shop ].
 * As duas abas ficam montadas (a inativa só fica escondida), então players, carrinho e
 * pedidos não se perdem ao alternar. A aba escolhida vai para o #shop do endereço, para
 * poder compartilhar o link direto da vitrine.
 */
export default function ProfileTabs({ home, shop, homeLabel, shopLabel, light, accent, shopCount, initial = 'home' }: Props) {
  const [tab, setTab] = useState<TabId>(initial);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // #shop e #links sempre vencem; sem hash, vale a aba inicial escolhida pelo dono do perfil.
    const fromHash = () => {
      const h = window.location.hash;
      setTab(h === '#shop' ? 'shop' : h === '#links' ? 'home' : initial);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [initial]);

  const select = (next: TabId) => {
    if (next === tab) return;
    setTab(next);
    try {
      const url = `${window.location.pathname}${window.location.search}${next === initial ? '' : next === 'shop' ? '#shop' : '#links'}`;
      window.history.replaceState(null, '', url);
    } catch { /* ambiente sem history: ignora */ }
    // Ao trocar de aba, volta o topo do conteúdo para a vista (a barra de abas fica visível).
    rootRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      select(tab === 'home' ? 'shop' : 'home');
    }
  };

  const trackBg = light ? 'rgba(0,0,0,0.52)' : 'rgba(0,0,0,0.5)';
  const trackBorder = 'rgba(255,255,255,0.1)';
  // Quem abre primeiro vem primeiro no seletor: com "Shop primeiro" a ordem vira Shop | Links.
  const tabs: { id: TabId; label: string }[] = initial === 'shop'
    ? [{ id: 'shop', label: shopLabel }, { id: 'home', label: homeLabel }]
    : [{ id: 'home', label: homeLabel }, { id: 'shop', label: shopLabel }];

  return (
    <div ref={rootRef} className="w-full scroll-mt-4">
      <div className="flex justify-center px-5 pb-1 pt-1">
        <div
          role="tablist"
          aria-label="Seções do perfil"
          onKeyDown={onKey}
          className="relative grid grid-cols-2 rounded-full p-1 backdrop-blur-xl"
          style={{ width: 'min(100%, 320px)', background: trackBg, border: `1px solid ${trackBorder}`, boxShadow: '0 10px 30px -18px rgba(0,0,0,0.6)' }}
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.35)] ring-1 ring-black/10 transition-transform duration-300 ease-[cubic-bezier(.3,.9,.3,1)]"
            style={{ transform: tabs[1].id === tab ? 'translateX(100%)' : 'translateX(0)' }}
          />
          {tabs.map(({ id, label }) => {
            const on = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`pp-tab-${id}`}
                aria-selected={on}
                aria-controls={`pp-panel-${id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => select(id)}
                className="relative z-10 flex min-h-[48px] items-center justify-center rounded-full px-4 text-[17px] font-semibold tracking-tight transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ color: on ? '#0b0b10' : '#ffffff', outlineColor: accent }}
              >
                <span className="truncate">{label}</span>
                {id === 'shop' && <span className="sr-only">({shopCount} {shopCount === 1 ? 'seção' : 'seções'})</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div id="pp-panel-home" role="tabpanel" aria-labelledby="pp-tab-home" hidden={tab !== 'home'}>
        {home}
      </div>
      <div id="pp-panel-shop" role="tabpanel" aria-labelledby="pp-tab-shop" hidden={tab !== 'shop'} className="pp-shop-panel">
        {shop}
      </div>
    </div>
  );
}
