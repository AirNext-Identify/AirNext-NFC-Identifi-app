import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

import type { ShowcaseProduct } from '../../lib/productShowcase';

interface Props {
  products: ShowcaseProduct[];
  getImage: (p: ShowcaseProduct) => string;
}

/**
 * Vitrine só de imagens: o primeiro produto ganha um cartão grande (2x2) e os
 * outros se encaixam ao lado em grade. No celular vira um carrossel com snap.
 * Cada cartão inteiro é um link para "Saiba mais" — sem títulos nem descrições.
 */
export default function ProductShowcase({ products, getImage }: Props) {
  const reduce = useReducedMotion();

  return (
    <div className="max-w-[1400px] mx-auto px-4 md:px-6">
      <ul
        className="
          no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2
          md:mx-0 md:gap-4 md:px-0
          lg:grid lg:auto-rows-[300px] lg:grid-cols-4 lg:overflow-visible lg:pb-0 xl:auto-rows-[340px]
        "
        aria-label="Produtos em destaque"
      >
        {products.map((p, i) => {
          const featured = i === 0;
          return (
            <motion.li
              key={p.id}
              initial={reduce ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: Math.min(i, 4) * 0.07, ease: [0.22, 1, 0.36, 1] }}
              className={`
                shrink-0 snap-center w-[82%] sm:w-[46%] lg:w-auto
                ${featured ? 'lg:col-span-2 lg:row-span-2' : ''}
              `}
            >
              <Link
                to={`/produto/${p.id}`}
                aria-label={`Saiba mais: ${p.name}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-[28px] bg-neutral-200 lg:aspect-auto lg:h-full"
              >
                <img
                  src={getImage(p)}
                  alt={p.name}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent"
                />
                <span className="absolute bottom-5 left-1/2 inline-flex min-h-[46px] -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-6 text-[15px] font-semibold text-black shadow-lg transition group-hover:bg-[#0071e3] group-hover:text-white group-active:scale-95">
                  Saiba mais <ArrowUpRight size={16} aria-hidden="true" />
                </span>
              </Link>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
