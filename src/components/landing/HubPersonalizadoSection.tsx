import { useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination } from 'swiper/modules';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight, BedDouble, Beef, ConciergeBell, Info, MessageCircle, Nfc,
  Palette, RefreshCw, Star, Store, Utensils, Wifi, BarChart3, Globe, BookOpen, QrCode,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface Props {
  isDark: boolean;
  whatsapp: string;
  /** Abre o produto "AirNext Hub Google Avaliação" (opcional). */
  onBuy?: () => void;
}

interface HubImage {
  src: string;
  alt: string;
  caption: string;
  /** 'cover' para fotos horizontais; 'contain' (com fundo desfocado) para fotos em pé. */
  fit: 'cover' | 'contain';
}

interface Segment {
  id: string;
  label: string;
  Icon: LucideIcon;
  title: string;
  text: string;
  chips: { Icon: LucideIcon; label: string }[];
  images: HubImage[];
  message: string;
}

const SEGMENTS: Segment[] = [
  {
    id: 'pousadas',
    label: 'Pousadas e hotéis',
    Icon: BedDouble,
    title: 'O hóspede encontra tudo sem ir até a recepção.',
    text: 'Placa no quarto e cartão na recepção. O hóspede aproxima o celular e vê serviços, áreas comuns, bar, restaurantes, passeios e como avaliar a estadia. Você atualiza tudo quando quiser, sem reimprimir nada.',
    chips: [
      { Icon: Star, label: 'Avaliações' },
      { Icon: BedDouble, label: 'Quarto' },
      { Icon: ConciergeBell, label: 'Serviços' },
      { Icon: Info, label: 'Informações' },
    ],
    images: [
      { src: '/hub/pousada-placa.webp', alt: 'Placa NFC preta e dourada de pousada fixada na parede de um quarto', caption: 'Placa de quarto', fit: 'cover' },
      { src: '/hub/pousada-cartoes.webp', alt: 'Cartões NFC pretos e dourados de pousada com ícones de serviços', caption: 'Cartões de recepção', fit: 'cover' },
    ],
    message: 'Olá! Quero um Hub AirNext personalizado para a minha pousada.',
  },
  {
    id: 'restaurantes',
    label: 'Restaurantes e cafés',
    Icon: Utensils,
    title: 'Cardápio no celular do cliente, com a identidade da sua marca.',
    text: 'Um display ou adesivo na mesa ou no balcão leva direto ao seu cardápio. Altere preços e pratos quando quiser, sem reimprimir, e leve o cliente também ao seu Instagram e às avaliações no Google.',
    chips: [
      { Icon: BookOpen, label: 'Cardápio' },
      { Icon: Star, label: 'Avaliações Google' },
      { Icon: Wifi, label: 'Wi-Fi' },
      { Icon: Globe, label: 'Redes e site' },
    ],
    images: [
      { src: '/hub/acai-menu.webp', alt: 'Adesivo NFC roxo de açaiteria com a palavra Menu e QR Code', caption: 'Adesivo de cardápio', fit: 'contain' },
      { src: '/hub/google-duplo.webp', alt: 'Dois displays NFC de avaliação do Google sobre uma mesa', caption: 'Avaliação no Google', fit: 'contain' },
    ],
    message: 'Olá! Quero um Hub AirNext personalizado com cardápio para o meu restaurante.',
  },
  {
    id: 'hamburguerias',
    label: 'Hamburguerias e lanchonetes',
    Icon: Beef,
    title: 'Peça na mão, avaliação no Google e Instagram no mesmo toque.',
    text: 'Displays no balcão e nas mesas com NFC e QR Code de apoio. Quem espera o pedido aproxima o celular, vê o cardápio e deixa a avaliação, sem baixar nenhum aplicativo.',
    chips: [
      { Icon: BookOpen, label: 'Cardápio' },
      { Icon: Star, label: 'Avaliações Google' },
      { Icon: Globe, label: 'Instagram e site' },
      { Icon: Wifi, label: 'Wi-Fi' },
    ],
    images: [
      { src: '/hub/hamburgueria-balcao.webp', alt: 'Mão segurando placa NFC de avaliação do Google em uma lanchonete, com displays ao fundo', caption: 'Em uso no balcão', fit: 'contain' },
    ],
    message: 'Olá! Quero um Hub AirNext personalizado para a minha hamburgueria.',
  },
  {
    id: 'displays',
    label: 'Displays de balcão',
    Icon: Store,
    title: 'Um display no caixa que reúne tudo o que o cliente procura.',
    text: 'Display de acrílico com NFC e QR Code para lojas, mercados, clínicas e salões. Wi-Fi, catálogo, informações, redes sociais, site e avaliação no Google, tudo em um único perfil que você controla.',
    chips: [
      { Icon: Wifi, label: 'Wi-Fi' },
      { Icon: BookOpen, label: 'Catálogo' },
      { Icon: Info, label: 'Informações' },
      { Icon: Star, label: 'Avaliações Google' },
    ],
    images: [
      { src: '/hub/display-balcao.webp', alt: 'Display NFC preto e branco de avaliação do Google sobre o balcão de uma loja', caption: 'Display no caixa', fit: 'contain' },
      { src: '/hub/google-duplo.webp', alt: 'Dois modelos de placa NFC de avaliação do Google, um preto e um branco', caption: 'Dois modelos de placa', fit: 'contain' },
    ],
    message: 'Olá! Quero um display NFC AirNext personalizado para o meu negócio.',
  },
];

const FACTS: { Icon: LucideIcon; title: string; text: string }[] = [
  { Icon: Palette, title: 'Com a sua marca', text: 'Logo, cores e textos do seu negócio na peça.' },
  { Icon: Nfc, title: 'NFC e QR Code', text: 'Aproximou ou escaneou, abriu. Sem aplicativo.' },
  { Icon: RefreshCw, title: 'Atualize quando quiser', text: 'Mude o perfil sem trocar nem reimprimir a peça.' },
  { Icon: BarChart3, title: 'Veja os acessos', text: 'Estatísticas de leituras por NFC e QR Code.' },
];

export default function HubPersonalizadoSection({ isDark, whatsapp, onBuy }: Props) {
  const reduce = useReducedMotion();
  const [segId, setSegId] = useState(SEGMENTS[0].id);
  const [imgIdx, setImgIdx] = useState(0);

  const seg = SEGMENTS.find((s) => s.id === segId) ?? SEGMENTS[0];
  const img = seg.images[Math.min(imgIdx, seg.images.length - 1)];

  const muted = isDark ? 'text-[#a1a1a6]' : 'text-[#6e6e73]';
  const pillOn = isDark ? 'bg-white text-[#1d1d1f]' : 'bg-[#1d1d1f] text-white';
  const pillOff = isDark
    ? 'bg-white/[0.06] text-white/80 hover:bg-white/10'
    : 'bg-white text-[#1d1d1f] ring-1 ring-black/[0.06] hover:bg-black/[0.03]';
  const chip = isDark ? 'bg-white/[0.06] text-white/90' : 'bg-white text-[#1d1d1f] ring-1 ring-black/[0.06]';
  const divider = isDark ? 'border-white/10' : 'border-black/10';
  const dur = reduce ? 0 : 0.35;

  const choose = (id: string) => {
    setSegId(id);
    setImgIdx(0);
  };

  const waHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(seg.message)}`;

  return (
    <section
      id="hub-personalizado"
      className={`acc-teal py-20 md:py-28 transition-colors duration-500 overflow-hidden ${isDark ? 'bg-[#050505] text-white' : 'bg-[#f5f5f7] text-[#1d1d1f]'}`}
    >
      <div className="max-w-[1400px] mx-auto px-5 md:px-6">
        <h2 className="text-[28px] md:text-5xl font-bold tracking-tight leading-tight max-w-3xl">
          Hub personalizado. <span className={muted}>Com a cara do seu negócio.</span>
        </h2>
        <p className={`mt-4 max-w-2xl text-[17px] md:text-xl leading-snug ${muted}`}>
          Placas, cartões, adesivos e displays NFC criados para o seu segmento. O cliente aproxima o celular e acessa o que importa, sem baixar nada.
        </p>

        <div className="mt-10 md:mt-14 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-14 items-start">
          {/* Seletor + texto */}
          <div className="order-2 lg:order-1 min-w-0">
            <div
              role="group"
              aria-label="Escolha o seu segmento"
              className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible snap-x -mx-5 px-5 lg:mx-0 lg:px-0 pb-2 lg:pb-0 max-w-[100vw] lg:max-w-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {SEGMENTS.map((s) => {
                const on = s.id === seg.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => choose(s.id)}
                    className={`shrink-0 snap-start inline-flex items-center gap-3 rounded-full lg:rounded-2xl px-5 py-3 lg:py-4 text-left text-[15px] md:text-base font-semibold transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ap-btn ${on ? pillOn : pillOff}`}
                  >
                    <s.Icon size={20} aria-hidden="true" />
                    <span className="whitespace-nowrap">{s.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 min-h-[250px] break-words" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={seg.id}
                  initial={{ opacity: 0, y: reduce ? 0 : 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: dur }}
                >
                  <h3 className="text-2xl md:text-3xl font-bold tracking-tight leading-tight">{seg.title}</h3>
                  <p className={`mt-3 text-base md:text-lg leading-relaxed max-w-xl ${muted}`}>{seg.text}</p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {seg.chips.map((c) => (
                      <li key={c.label} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium ${chip}`}>
                        <c.Icon size={16} className="text-[var(--accent-text)]" aria-hidden="true" />
                        {c.label}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-ap-btn hover:bg-ap-btn-hover text-ap-btn-fg px-6 py-3 text-[15px] font-medium transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ap-btn min-h-[48px]"
              >
                <MessageCircle size={18} aria-hidden="true" />
                Pedir meu Hub personalizado
              </a>
              {onBuy && (
                <button
                  type="button"
                  onClick={onBuy}
                  className="inline-flex items-center gap-2 rounded-full border border-ap-btn text-[var(--accent-text)] hover:bg-ap-btn-hover/10 px-6 py-3 text-[15px] font-medium transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ap-btn"
                >
                  Ver Hub Google
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Palco de imagem */}
          <div className="order-1 lg:order-2 min-w-0">
            <div className={`relative w-full aspect-[4/3] rounded-[28px] md:rounded-[32px] overflow-hidden ${isDark ? 'bg-[#111] ring-1 ring-white/10' : 'bg-white ring-1 ring-black/[0.06]'} shadow-[0_24px_60px_-28px_rgba(0,0,0,0.45)]`}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={img.src + seg.id}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: reduce ? 1 : 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: dur + 0.1, ease: 'easeOut' }}
                >
                  {img.fit === 'contain' && (
                    <img src={img.src} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-60" />
                  )}
                  <img
                    src={img.src}
                    alt={img.alt}
                    decoding="async"
                    draggable={false}
                    className={`relative w-full h-full ${img.fit === 'cover' ? 'object-cover' : 'object-contain'}`}
                  />
                </motion.div>
              </AnimatePresence>

              <span className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur-md px-3 py-1.5 text-xs font-medium text-white">
                <QrCode size={13} aria-hidden="true" />
                {img.caption}
              </span>
            </div>

            {seg.images.length > 1 && (
              <div className="mt-3 flex gap-2.5" role="group" aria-label="Fotos deste segmento">
                {seg.images.map((im, i) => (
                  <button
                    key={im.src}
                    type="button"
                    aria-label={`Ver foto: ${im.caption}`}
                    aria-pressed={i === imgIdx}
                    onClick={() => setImgIdx(i)}
                    className={`relative h-16 w-24 md:h-20 md:w-28 rounded-2xl overflow-hidden transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ap-btn ${i === imgIdx ? 'ring-2 ring-ap-btn' : 'opacity-60 hover:opacity-100'}`}
                  >
                    <img src={im.src} alt="" loading="lazy" decoding="async" draggable={false} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* O que todo Hub personalizado inclui */}
        <div className={`mt-14 md:mt-20 border-t pt-8 md:pt-10 ${divider}`}>
          <Swiper
            modules={[Pagination]}
            spaceBetween={24}
            slidesPerView={1.4}
            breakpoints={{ 640: { slidesPerView: 2.4 }, 1024: { slidesPerView: 4 } }}
            pagination={{ clickable: true }}
            className="!pb-10"
            tag="div"
          >
            {FACTS.map((f) => (
              <SwiperSlide key={f.title} className="!h-auto">
                <f.Icon size={24} className="text-[var(--accent-text)]" aria-hidden="true" />
                <p className="mt-3 text-base md:text-lg font-semibold tracking-tight">{f.title}</p>
                <p className={`mt-1 text-sm md:text-[15px] leading-snug ${muted}`}>{f.text}</p>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}
