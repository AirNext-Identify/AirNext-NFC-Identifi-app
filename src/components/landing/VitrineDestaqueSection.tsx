import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination } from 'swiper/modules';
import { ArrowRight, MessageCircle, Nfc, QrCode, Sparkles, Star } from 'lucide-react';
import vitrine from '../../assets/airnext/vitrine-airnext-nfc.webp';
import vitrine828 from '../../assets/airnext/vitrine-airnext-nfc-828.webp';
import stands from '../../assets/airnext/stands-personalizados.webp';
import stands828 from '../../assets/airnext/stands-personalizados-828.webp';

interface Props { whatsapp: string }

const SLIDES = [
  {
    id: 'vitrine',
    img: vitrine, small: vitrine828,
    alt: 'Vitrine AirNext NFC: celular com perfil digital e chaveiro NFC',
    eyebrow: 'AirNext NFC',
    title: 'Conectando o físico ao digital.',
    text: 'Compartilhe seu perfil, receba avaliações no Google, centralize seus links e contribua com o planeta, tudo com um toque.',
    chips: [{ i: Nfc, t: 'Perfil em 1 toque' }, { i: Star, t: 'Avaliações no Google' }, { i: QrCode, t: 'NFC + QR Code' }],
    cta: { to: '/loja', label: 'Ver produtos' },
  },
  {
    id: 'stands',
    img: stands, small: stands828,
    alt: 'Stands NFC personalizados para Açaí, Auto Center Refricar e Café de Maria',
    eyebrow: 'Stands personalizados',
    title: 'A cara do seu negócio no balcão.',
    text: 'Menu, Instagram, WhatsApp e avaliação no Google a um toque do celular do cliente. Feito com a sua marca, cores e logotipo.',
    chips: [{ i: Sparkles, t: 'Com a sua marca' }, { i: Nfc, t: 'Aproxime e acesse' }, { i: QrCode, t: 'QR Code junto' }],
    cta: { to: '/loja', label: 'Quero o meu' },
  },
];

/** Slide de destaque com as imagens de vitrine: abre logo depois dos produtos em destaque. */
export default function VitrineDestaqueSection({ whatsapp }: Props) {
  const msg = encodeURIComponent('Olá! Vi os stands e a vitrine da AirNext NFC e quero saber mais.');
  return (
    <section id="vitrine" className="acc-neon on-dark relative overflow-hidden bg-[#050505] py-16 text-white md:py-24">
      <div className="pointer-events-none absolute -left-32 top-0 h-[420px] w-[420px] rounded-full bg-[#4DB5FF]/10 blur-[130px]" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <Swiper
          modules={[Autoplay, Pagination]}
          slidesPerView={1}
          spaceBetween={20}
          loop
          autoplay={{ delay: 6000, disableOnInteraction: true, pauseOnMouseEnter: true }}
          pagination={{ clickable: true }}
          className="!pb-12"
          aria-label="Vitrine AirNext"
        >
          {SLIDES.map((s, idx) => (
            <SwiperSlide key={s.id}>
              <article className="grid overflow-hidden rounded-[30px] border border-white/10 bg-gradient-to-br from-[#101010] to-[#070707] md:rounded-[44px] lg:grid-cols-12">
                <div className="relative order-1 aspect-[4/3] lg:order-2 lg:col-span-7 lg:aspect-auto lg:min-h-[520px]">
                  <img
                    src={s.img}
                    srcSet={`${s.small} 828w, ${s.img} 1448w`}
                    sizes="(min-width:1024px) 58vw, 100vw"
                    alt={s.alt}
                    width={1448}
                    height={1086}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0a0a0a] lg:via-[#0a0a0a]/10 lg:to-transparent" aria-hidden="true" />
                </div>
                <div className="relative order-2 flex flex-col justify-center p-6 sm:p-9 lg:order-1 lg:col-span-5 lg:p-12">
                  <p className="eyebrow mb-3 text-[var(--accent-text)]">{s.eyebrow}</p>
                  <h2 className="text-[clamp(1.9rem,5.4vw,3.3rem)] font-bold leading-[1.05] tracking-[-0.03em]">{s.title}</h2>
                  <p className="mt-4 text-base leading-relaxed text-gray-400 md:text-lg">{s.text}</p>
                  <ul className="mt-6 flex flex-wrap gap-2">
                    {s.chips.map(({ i: Icon, t }) => (
                      <li key={t} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[12px] font-semibold text-gray-200">
                        <Icon size={13} className="text-[var(--accent-text)]" /> {t}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link to={s.cta.to} className="group relative inline-flex min-h-[50px] items-center gap-2 overflow-hidden rounded-full bg-ap-btn px-8 text-[15px] font-bold text-ap-btn-fg shadow-[0_14px_40px_-12px_rgba(77,181,255,0.55)] transition duration-300 hover:bg-ap-btn-hover active:scale-95">
                      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent" />
                      <span className="relative">{s.cta.label}</span>
                      <ArrowRight size={16} className="relative transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                    <a href={`https://wa.me/${whatsapp}?text=${msg}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 text-[15px] font-semibold backdrop-blur transition hover:bg-white/10 active:scale-95">
                      <MessageCircle size={16} /> WhatsApp
                    </a>
                  </div>
                </div>
              </article>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
