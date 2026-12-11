import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination } from 'swiper/modules';
import { Check, ChevronLeft, ChevronRight, LayoutGrid, MessageCircle, Nfc, Pencil, QrCode, ShoppingBag, type LucideIcon } from 'lucide-react';
import { Seo } from '../components/Seo';
import { useSiteImages } from '../hooks/useSiteImages';
import { AIRNEXT_HOW_IT_WORKS } from '../config/aiContent';
import { buildProductPageJsonLd, productSeo } from '../config/productSeo';
import { fmtPrice, priceLabel } from '../lib/price';
import { FORMATS, ORIGINAL_LINE_IDS, PRODUCTS } from './LandingPage';
import { productImage, shortName } from '../lib/productShowcase';
import BrandLogo from '../components/BrandLogo';
import BrandedText from '../components/BrandedText';

const WHATSAPP = '5547996287761';

/** Página "Saiba mais" de cada produto — escura, com fotos que combinam com a categoria. */
/** Diferença técnica entre os 4 elementos — usada na seção "Tecnologia". */
const TECH_PILLARS: { Icon: LucideIcon; title: string; text: string }[] = [
  { Icon: Nfc, title: 'NFC', text: 'Aproxime o celular e o mesmo perfil digital abre na hora, sem instalar aplicativo.' },
  { Icon: QrCode, title: 'QR Code fixo', text: 'Cada produto tem um QR Code com endereço permanente, vinculado ao seu perfil. Ele não precisa ser trocado.' },
  { Icon: Pencil, title: 'Perfil editável', text: 'Atualize informações, contatos, redes sociais, serviços e links online, sem trocar o produto nem o QR Code.' },
  { Icon: LayoutGrid, title: 'Experiência interativa', text: 'Contatos, links e recursos do seu segmento reunidos em uma única página, pensada para o celular.' },
];

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { resolve, loading } = useSiteImages();
  const product = PRODUCTS.find((p) => p.id === id);

  useEffect(() => {
    const prev = document.documentElement.style.backgroundColor;
    document.documentElement.style.backgroundColor = '#000';
    return () => { document.documentElement.style.backgroundColor = prev; };
  }, [id]);

  if (!product) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center gap-6 px-6 text-center">
        <Seo title="Produto não encontrado" noIndex />
        <BrandLogo dark size="lg" priority />
        <p className="text-lg text-white/70">Produto não encontrado.</p>
        <Link to="/#produtos" className="px-6 py-3 rounded-full bg-ap-btn text-ap-btn-fg font-medium min-h-[48px]">Ver todos os produtos</Link>
      </div>
    );
  }

  const main = ORIGINAL_LINE_IDS.includes(product.id);
  const images = product.gallery?.length ? product.gallery : [productImage(product, resolve, main)];
  const formats = FORMATS.filter((f) => product.formats.includes(f.id));
  const others = PRODUCTS.filter((p) => p.id !== product.id).slice(0, 4);
  const buy = () => navigate(`/?comprar=${product.id}`);
  const waLink = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Olá! Quero saber mais sobre o ${product.name}.`)}`;
  const label = shortName(product.name);
  const seo = productSeo(product.id, product);

  return (
    <div className="min-h-screen bg-black text-white antialiased">
      <Seo title={seo.title} description={seo.description} path={`/loja/${product.id}`} jsonLd={buildProductPageJsonLd(product.id, images[0])} />

      {/* Barra fixa, escura e translúcida */}
      <header className="fixed top-0 inset-x-0 z-50 bg-black/90 backdrop-blur-xl border-b border-white/10 pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto h-12 px-4 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-1 text-white/90" aria-label="Voltar ao início">
            <ChevronLeft size={20} />
            <BrandLogo dark size="md" priority />
          </Link>
          <span className="hidden sm:block text-sm font-semibold text-white/80 truncate">{label}</span>
          <button
            onClick={buy}
            className="px-4 py-3 rounded-full bg-ap-btn hover:bg-ap-btn-hover text-ap-btn-fg text-[13px] font-medium transition min-h-[48px]"
          >
            Comprar
          </button>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden pt-24 md:pt-32 pb-12 md:pb-20 text-center">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[70%] opacity-30"
            style={{ background: `radial-gradient(55% 60% at 50% 0%, ${product.color}, transparent)` }}
          />
          <div className="relative max-w-5xl mx-auto px-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] mb-4" style={{ color: product.color }}>{product.tag}</p>
            <h1 className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-5xl md:text-7xl font-bold tracking-tight leading-[1.03]">
              <BrandLogo dark size="xl" priority /> <span className="uppercase">{label}</span>
            </h1>
            <p className="mt-5 text-xl md:text-2xl text-white/70 max-w-2xl mx-auto leading-snug"><BrandedText text={product.desc} /></p>
            <p className="mt-6 text-2xl font-semibold">
              {priceLabel(product.price)}
              {product.oldPrice && (
                <span className="ml-3 text-base font-medium text-white/40 line-through">R$ {fmtPrice(product.oldPrice)}</span>
              )}
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button onClick={buy} className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-ap-btn hover:bg-ap-btn-hover text-ap-btn-fg font-medium transition min-h-[48px]">
                <ShoppingBag size={17} /> Comprar
              </button>
            </div>
          </div>

          <div className="relative max-w-5xl mx-auto px-4 md:px-6 mt-12 md:mt-16">
            {loading && images.length === 1 ? (
              <div className="aspect-[4/3] md:aspect-[16/10] rounded-[28px] md:rounded-[40px] bg-white/5 animate-pulse" />
            ) : images.length > 1 ? (
              <Swiper
                modules={[Pagination]}
                pagination={{ clickable: true }}
                spaceBetween={12}
                slidesPerView={1.15}
                breakpoints={{ 768: { slidesPerView: 2.1, spaceBetween: 16 } }}
              >
                {images.map((src, i) => (
                  <SwiperSlide key={src}>
                    <div className="aspect-square rounded-[24px] md:rounded-[32px] overflow-hidden bg-[#111] ring-1 ring-white/10">
                      <img src={src} alt={`${product.name} — foto ${i + 1}`} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" draggable={false} className="w-full h-full object-cover" />
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            ) : (
              <div className="aspect-[4/3] md:aspect-[16/10] rounded-[28px] md:rounded-[40px] overflow-hidden bg-[#111] ring-1 ring-white/10">
                <img src={images[0]} alt={product.name} decoding="async" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
        </section>

        {/* Declaração */}
        <section className="py-16 md:py-28">
          <p className="max-w-4xl mx-auto px-6 text-center text-2xl md:text-4xl font-semibold tracking-tight leading-snug text-white/90">
            <BrandedText text={product.longDesc} />
          </p>
        </section>

        {/* O que está incluso — a partir daqui, tema claro estilo Apple */}
        <section className="py-14 md:py-24 bg-[#f5f5f7] text-[#1d1d1f]">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-center mb-10 md:mb-14">
              {product.combo ? 'O que vem no kit' : 'Tudo o que você leva'}
            </h2>
            {product.combo && product.comboItems && (
              <div className="flex flex-wrap justify-center gap-3 mb-8">
                {product.comboItems.map((it) => (
                  <span key={it} className="px-4 py-2 rounded-full bg-white ring-1 ring-black/10 text-sm font-semibold"><BrandedText text={it} /></span>
                ))}
              </div>
            )}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {product.specs.map((spec) => (
                <div key={spec} className="flex items-start gap-3 p-6 rounded-3xl bg-white ring-1 ring-black/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                  <span className="mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-[#34c759]/15 text-[#248a3d]">
                    <Check size={14} strokeWidth={3} />
                  </span>
                  <span className="text-[17px] leading-snug text-[#1d1d1f]"><BrandedText text={spec} /></span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tecnologia: NFC, QR Code, perfil digital e experiência */}
        <section className="py-16 md:py-24 bg-white text-[#1d1d1f]">
          <div className="max-w-6xl mx-auto px-6">
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.25em] text-[#248a3d] mb-3">Tecnologia</p>
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-center">
              Atualize o perfil.<br className="hidden sm:block" /> O produto continua o mesmo.
            </h2>
            <p className="mt-5 max-w-2xl mx-auto text-center text-lg text-[#48484d] leading-snug">
              O QR Code e o NFC levam sempre ao mesmo endereço. O que muda é o conteúdo do seu perfil digital — e isso você faz online, quando quiser.
            </p>
            <div className="mt-10 md:mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {TECH_PILLARS.map(({ Icon, title, text }) => (
                <div key={title} className="p-7 rounded-3xl bg-[#f5f5f7] ring-1 ring-black/[0.04]">
                  <span className="w-11 h-11 rounded-2xl bg-[#34c759]/15 text-[#248a3d] flex items-center justify-center">
                    <Icon size={22} />
                  </span>
                  <h3 className="mt-5 text-xl font-semibold tracking-tight">{title}</h3>
                  <p className="mt-2 text-[15px] leading-snug text-[#48484d]">{text}</p>
                </div>
              ))}
            </div>
            <p className="mt-8 max-w-3xl mx-auto text-center text-sm text-[#636368] leading-relaxed">
              Suporte AirNext: se precisar, nossa equipe ajuda com a vinculação do QR Code ao seu perfil, bloqueio ou desativação.
            </p>
          </div>
        </section>

        {/* Formatos */}
        {!product.combo && formats.length > 0 && (
          <section className="py-16 md:py-24 bg-[#f5f5f7] text-[#1d1d1f]">
            <div className="max-w-4xl mx-auto px-6 text-center">
              <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-8">Escolha o formato</h2>
              <div className="flex flex-wrap justify-center gap-3">
                {formats.map((f) => (
                  <span key={f.id} className="inline-flex items-center gap-2 px-5 py-3 rounded-full ring-1 ring-black/10 bg-white text-[15px] font-medium">
                    <span className="text-[#248a3d]">{f.icon}</span> {f.label}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Como funciona */}
        <section className="py-16 md:py-24 bg-white text-[#1d1d1f]">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-center mb-10 md:mb-14">Como funciona</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {AIRNEXT_HOW_IT_WORKS.map((text, i) => (
                <div key={i} className="p-8 rounded-3xl bg-[#f5f5f7] ring-1 ring-black/[0.04]">
                  <span className="text-5xl font-bold text-[#248a3d]">{i + 1}</span>
                  <p className="mt-4 text-lg leading-snug text-[#2d2d30]"><BrandedText text={text} /></p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="py-16 md:py-28 bg-[#f5f5f7] text-[#1d1d1f]">
          <div className="max-w-3xl mx-auto px-6 text-center">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight">Pronto para começar?</h2>
            <p className="mt-4 text-2xl font-semibold text-[#2d2d30]">{priceLabel(product.price)}</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button onClick={buy} className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-ap-btn hover:bg-ap-btn-hover text-ap-btn-fg font-medium transition min-h-[48px]">
                <ShoppingBag size={17} /> Comprar
              </button>
              <a href={waLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-7 py-3 rounded-full ring-1 ring-black/15 bg-white hover:bg-black/[0.04] font-medium transition">
                <MessageCircle size={17} className="text-[#248a3d]" /> Tirar dúvidas
              </a>
            </div>
          </div>
        </section>

        {/* Veja também */}
        <section className="py-16 md:py-20 bg-white text-[#1d1d1f]">
          <div className="max-w-6xl mx-auto px-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-6">Veja também</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {others.map((o) => (
                <Link key={o.id} to={`/produto/${o.id}`} className="group block">
                  <div className="aspect-square rounded-3xl overflow-hidden bg-[#f5f5f7] ring-1 ring-black/[0.06]">
                    <img
                      src={productImage(o, resolve, ORIGINAL_LINE_IDS.includes(o.id))}
                      alt={o.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700"
                    />
                  </div>
                  <p className="mt-3 text-[15px] font-semibold flex items-center gap-1"><BrandedText text={o.name} /> <ChevronRight size={14} className="text-black/30" /></p>
                  <p className="text-sm text-[#48484d]">{priceLabel(o.price)}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-black/10 py-8 text-center text-xs text-[#636368] space-x-4">
        <Link to="/" className="hover:text-[#1d1d1f]">Início</Link>
        <Link to="/termos-de-uso" className="hover:text-[#1d1d1f]">Termos</Link>
        <Link to="/politica-de-privacidade" className="hover:text-[#1d1d1f]">Privacidade</Link>
        <span>© AirNext Tecnologia e Soluções</span>
      </footer>
    </div>
  );
}
