import { Component, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import SkateDeckRail, { type SkateDeck } from '../ui/skate-deck-rail';
import type { Product } from '../../pages/LandingPage';
import { fmtPrice } from '../../lib/price';
import { WHATSAPP, useStore } from '../../store/StoreContext';

import proFront from '../../assets/rail/pro-front.webp';
import proBack from '../../assets/rail/pro-back.webp';
import standFront from '../../assets/rail/stand-front.webp';
import standBack from '../../assets/rail/stand-back.webp';
import petFront from '../../assets/rail/pet-front.webp';
import petBack from '../../assets/rail/pet-back.webp';
import tagFront from '../../assets/rail/tag-front.webp';
import tagBack from '../../assets/rail/tag-back.webp';
import serviceFront from '../../assets/rail/service-front.webp';
import serviceBack from '../../assets/rail/service-back.webp';
import corporateFront from '../../assets/rail/corporate-front.webp';
import corporateBack from '../../assets/rail/corporate-back.webp';
import pulseiraFront from '../../assets/rail/pulseira-front.webp';
import pulseiraBack from '../../assets/rail/pulseira-back.webp';
import comboFront from '../../assets/rail/combo-front.webp';
import comboBack from '../../assets/rail/combo-back.webp';
import kidsFront from '../../assets/rail/kids-front.webp';
import kidsBack from '../../assets/rail/kids-back.webp';
import teaFront from '../../assets/rail/tea-front.webp';
import teaBack from '../../assets/rail/tea-back.webp';

/**
 * Arte de cada produto na vitrine: PNG/WebP recortado (fundo transparente) numa tela de proporção
 * RAIL_ASPECT (810 × 900). A peça fica encostada no topo, com o ponto mais alto no centro, onde o
 * gancho a segura. `front` = frente, `back` = verso (o que aparece ao virar a peça).
 *
 * Para trocar uma foto: substitua o arquivo em src/assets/rail/ (mesmo nome) ou aponte outro aqui.
 * Produto que não tem entrada aqui não aparece na vitrine (continua na grade de produtos).
 */
export const RAIL_ASPECT = 0.9;

export interface RailArt { front: string; back: string }

export const RAIL_ART: Record<string, RailArt> = {
  pro:       { front: proFront,       back: proBack },
  stand:     { front: standFront,     back: standBack },
  service:   { front: serviceFront,   back: serviceBack },      // placa Vila Maré
  pet:       { front: petFront,       back: petBack },
  tag:       { front: tagFront,       back: tagBack },
  corporate: { front: corporateFront, back: corporateBack },    // cartões Grand View (frente e verso reais)
  combo:     { front: comboFront,     back: comboBack },
  // a pulseira NFC cinza é a mesma para o Senior; o Kids tem as 4 cores com bichinhos; o TEA tem a estampa de quebra-cabeça
  kids:      { front: kidsFront,      back: kidsBack },      // pulseiras Kids (4 cores)
  senior:    { front: pulseiraFront,  back: pulseiraBack },
  tea:       { front: teaFront,       back: teaBack },       // pulseira TEA (quebra-cabeça)
};

/** Ordem na vitrine: intercalada para não ficarem três pulseiras iguais lado a lado. */
const RAIL_ORDER = ['pro', 'stand', 'service', 'pet', 'tag', 'kids', 'corporate', 'senior', 'combo', 'tea'];

/** Produtos que têm arte na vitrine, na ordem certa. */
export function railProducts(products: Product[]): Product[] {
  const rank = (id: string) => { const i = RAIL_ORDER.indexOf(id); return i < 0 ? 999 : i; };
  return products.filter((p) => RAIL_ART[p.id]).sort((a, b) => rank(a.id) - rank(b.id));
}

/** Se a vitrine falhar por qualquer motivo, a loja continua funcionando. */
class RailBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error('[ProductRail] falha na vitrine:', error); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Vitrine interativa de produtos (os itens ficam pendurados num trilho; toque para ver de perto e virar). */
export default function ProductRail({ products }: { products: Product[] }) {
  const { add } = useStore();
  const list = railProducts(products);
  if (list.length < 2) return null;
  const byId = new Map(list.map((p) => [p.id, p]));

  const items: SkateDeck[] = list.map((p) => ({
    id: p.id,
    name: p.name,
    series: p.tag,
    tag: p.price > 0 ? `R$ ${fmtPrice(p.price)}` : 'Sob consulta',
    description: p.desc,
    details: p.specs.slice(0, 4),
    image: RAIL_ART[p.id].front,
    gripImage: RAIL_ART[p.id].back,
  }));

  return (
    <RailBoundary>
      <SkateDeckRail
        items={items}
        aspect={RAIL_ASPECT}
        eyebrow="Vitrine"
        heading="Toque em um produto para ver de perto."
        caption="Toque em um produto, arraste para navegar e vire para ver o verso."
        labels={{ graphic: 'Frente', grip: 'Verso', close: 'Fechar', open: 'Ver' }}
        className="rounded-[28px] ring-1 ring-black/[0.06] sm:rounded-[36px]"
        detailAction={(item) => {
          const p = byId.get(item.id);
          if (!p) return null;
          const quote = p.price <= 0;
          return (
            <div className="flex flex-wrap items-center gap-3">
              {quote ? (
                <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Olá! Quero um orçamento do ${p.name}.`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-ap-btn px-7 text-[15px] font-semibold text-ap-btn-fg transition hover:bg-ap-btn-hover active:scale-95"><MessageCircle size={16} />Orçamento</a>
              ) : (
                <button type="button" onClick={() => add(p)} className="h-12 rounded-full bg-ap-btn px-7 text-[15px] font-semibold text-ap-btn-fg transition hover:bg-ap-btn-hover active:scale-95">Comprar</button>
              )}
              <Link to={`/loja/${p.id}`} className="inline-flex items-center gap-1 text-[15px] font-medium text-[var(--accent-text)] hover:underline">Saiba mais <ArrowRight size={14} /></Link>
            </div>
          );
        }}
      />
    </RailBoundary>
  );
}
