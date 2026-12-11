/**
 * SEO por produto (título, descrição e JSON-LD) — usado por ProductDetailPage.
 *
 * ⚠️ api/og.mjs tem uma cópia destes títulos/descrições (roda na Vercel, fora do
 * bundle do Vite). Ao mudar aqui, mude lá. Preços vêm de catalog.ts.
 */
import { CATALOG_PRODUCTS, formatBRL, productUrl } from './catalog';
import { SITE_NAME, DEFAULT_OG_IMAGE, absoluteUrl } from './seo';
import { FREE_SHIPPING_FROM, RETURN_DAYS, HANDLING_DAYS, TRANSIT_DAYS, SHIPPING_FEE_BRL, POLICY_PATH } from './policy';

export const PRODUCT_SEO: Record<string, { title: string; description: string; keywords?: string }> = {
  pro: { title: 'Cartão de Visita Digital NFC | AirNext Pro', description: 'Cartão de visita digital NFC com QR Code: compartilhe contato, Instagram, WhatsApp, Pix e links com um toque. Para restaurantes, bares, barbearias, cafeterias e salões. Sem app e com 1º mês do link na bio Pro grátis.', keywords: 'cartão de visita digital NFC, cartão NFC profissional, cartão NFC para empresas, cartão NFC para restaurante, cartão NFC para barbearia, cartão NFC para salão de beleza, cartão NFC para cafeteria, cartão digital com QR Code, cartão NFC Balneário Camboriú' },
  hubgoogle: { title: 'Placa de Avaliação NFC Google | Mais avaliações 5 estrelas | AirNext', description: 'Placa de avaliação NFC Google: o cliente encosta o celular e avalia seu negócio em segundos. Sem app. Atendemos Balneário Camboriú, Itajaí e região.', keywords: 'placa de avaliação NFC Google, placa NFC Google avaliação, plaquinha de avaliação Google, avaliações no Google, placa NFC Balneário Camboriú, placa NFC Itajaí' },
  stand: { title: 'Stand NFC e QR Code para Restaurantes, Bares e Cafeterias | AirNext Stand', description: 'Suporte NFC e QR Code que reúne Instagram, Pix, Wi-Fi, WhatsApp, localização, cardápio e catálogo em um único ponto de acesso. Sem app.', keywords: 'stand NFC, suporte NFC para restaurante, suporte NFC para bar, suporte NFC para cafeteria, QR Code para Instagram e Pix, placa NFC para Wi-Fi, cardápio digital NFC, catálogo digital com QR Code' },
  service: { title: 'Placa NFC para Restaurantes, Hotéis e Lojas | AirNext Service', description: 'Placa NFC com cardápio, catálogo, Wi-Fi, horários e contato. O cliente encosta o celular e acessa tudo.' },
  pet: { title: 'Tag NFC para Pet: identificação digital | AirNext Pet', description: 'Tag NFC para pet (plaquinha de identificação): quem achar seu pet encosta o celular e vê o contato do tutor, sem app. Tag NFC + QR Code.', keywords: 'tag NFC pet, plaquinha pet NFC, identificação pet NFC, plaquinha de identificação para cachorro' },
  kids: { title: 'Pulseira NFC de Identificação para Crianças | AirNext Kids', description: 'Identificação digital para crianças com pulseira NFC e QR Code de reserva. Sem app.' },
  senior: { title: 'Identificação NFC para Idosos | AirNext Senior', description: 'Identificação digital para idosos com NFC e QR Code de reserva. Sem app.' },
  tea: { title: 'Identificação NFC para pessoas com TEA | AirNext TEA', description: 'Cartão de apoio com orientações e contatos de emergência, acessível com um toque. Sem app.' },
  tag: { title: 'Tag NFC Inteligente Universal | AirNext Tag', description: 'Tag NFC para bagagens, mochilas, chaves e objetos do dia a dia. Sem app.' },
  combo: { title: 'Combo AirNext Completo: Tag + Card Pro + Pulseira NFC', description: 'Tag, Card Pro e Pulseira NFC juntos por um preço especial, com um único perfil digital.' },
  corporate: { title: 'Crachás e Cartões NFC para Equipes | AirNext Corporate', description: 'Crachás e cartões NFC inteligentes para equipes e colaboradores, com a identidade da sua empresa.' },
  evento: { title: 'Crachás Inteligentes para Eventos | AirNext Evento', description: 'Crachás NFC para congressos, feiras e eventos. Valor sob consulta.' },
};

/** Título e descrição de um produto, com o preço (quando houver) no fim da descrição. */
export function productSeo(id: string, fallback: { name: string; tag: string; desc: string }) {
  const base = PRODUCT_SEO[id];
  const price = CATALOG_PRODUCTS.find((p) => p.id === id)?.price ?? 0;
  const title = base?.title ?? `${fallback.name} — ${fallback.tag}`;
  const desc = base?.description ?? fallback.desc;
  return { title, description: price > 0 ? `${desc} ${formatBRL(price)}.` : desc };
}


/** Garante uma URL absoluta http(s). Aceita '/assets/x.webp' e 'https://…'; descarta data:/blob:. */
function toAbsoluteImage(src?: string): string | undefined {
  if (!src) return undefined;
  if (/^https?:\/\//i.test(src)) return src;
  if (src.startsWith('//')) return `https:${src}`;
  if (src.startsWith('/')) return absoluteUrl(src);
  return undefined; // data:, blob:, caminho relativo → inválido para o Google
}

/** Product + BreadcrumbList. Product só sai quando há preço (o Google exige offers/review/aggregateRating). */
export function buildProductPageJsonLd(id: string, image?: string | string[]): object[] {
  const p = CATALOG_PRODUCTS.find((x) => x.id === id);
  if (!p) return [];
  const url = productUrl(id);
  const seo = PRODUCT_SEO[id];

  // `image` é obrigatório: lista de URLs absolutas; se nenhuma servir, cai na imagem padrão do site.
  const candidates = (Array.isArray(image) ? image : [image]).map(toAbsoluteImage).filter(Boolean) as string[];
  const images = candidates.length ? Array.from(new Set(candidates)).slice(0, 4) : [DEFAULT_OG_IMAGE];

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: p.name, item: url },
    ],
  };

  // Sob consulta (preço 0): sem Product, para não gerar o erro "offers/review/aggregateRating ausente".
  if (!(p.price > 0)) return [breadcrumb];

  const freeShipping = p.price >= FREE_SHIPPING_FROM;
  const product = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: p.name,
    description: seo?.description ?? p.desc,
    ...(seo?.keywords ? { keywords: seo.keywords } : {}),
    url,
    sku: p.id,
    category: p.tag,
    image: images,
    brand: { '@type': 'Brand', name: SITE_NAME },
    offers: {
      '@type': 'Offer',
      url,
      price: p.price.toFixed(2),
      priceCurrency: 'BRL',
      priceValidUntil: `${new Date().getFullYear() + 1}-12-31`,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': absoluteUrl('/') + '#org' },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'BR',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: RETURN_DAYS,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/FreeReturn',
        merchantReturnLink: absoluteUrl(POLICY_PATH),
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: freeShipping ? '0' : SHIPPING_FEE_BRL,
          currency: 'BRL',
        },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'BR' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: HANDLING_DAYS.min, maxValue: HANDLING_DAYS.max, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: TRANSIT_DAYS.min, maxValue: TRANSIT_DAYS.max, unitCode: 'DAY' },
        },
      },
    },
  };
  return [product, breadcrumb];
}
