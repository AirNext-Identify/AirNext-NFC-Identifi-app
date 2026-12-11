import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { Seo } from '../components/Seo';
import { BLOG_CATEGORIES, BLOG_POSTS, fmtPostDate } from '../config/blogPosts';

export default function BlogPage() {
  const [cat, setCat] = useState<string>('Todos');
  const list = useMemo(() => (cat === 'Todos' ? BLOG_POSTS : BLOG_POSTS.filter(p => p.category === cat)), [cat]);
  const [first, ...rest] = list;

  return (
    <>
      <Seo
        title="Blog AirNext: link na bio, QR Code, NFC e identificação de pets"
        description="Notícias e guias da AirNext sobre link na bio, placa de avaliação do Google com QR Code e NFC, tag NFC para identificação inteligente de pets e como usar tudo isso no dia a dia."
        path="/blog/"
        keywords="blog AirNext, link na bio, placa Google QR Code NFC, tag NFC pet, identificação inteligente pet, QR Code, NFC"
      />
      <section className="bg-[#f5f5f7] text-[#1d1d1f]">
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-14 sm:pt-20">
          <header className="max-w-2xl">
            <h1 className="text-[40px] font-semibold leading-[1.05] tracking-tight sm:text-[56px]">Blog AirNext</h1>
            <p className="mt-4 text-[19px] leading-snug text-[#6e6e73]">Guias e novidades sobre link na bio, avaliações no Google, QR Code, NFC e identificação inteligente para pets.</p>
          </header>

          <div role="tablist" aria-label="Categorias" className="mt-8 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {['Todos', ...BLOG_CATEGORIES].map(c => (
              <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-[14px] font-medium transition-colors min-h-[40px] ${cat === c ? 'bg-[#1d1d1f] text-white' : 'bg-[#e8e8ed] text-[#1d1d1f] hover:bg-[#dcdce1]'}`}>
                {c}
              </button>
            ))}
          </div>

          {first ? (
            <Link to={`/blog/${first.slug}`} className="group mt-8 grid overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] md:grid-cols-2">
              <div className="aspect-[4/3] overflow-hidden bg-[#e8e8ed] md:aspect-auto md:min-h-[360px]">
                <img src={first.image} alt={first.imageAlt} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" loading="eager" decoding="async" />
              </div>
              <div className="flex flex-col justify-center gap-4 p-7 sm:p-10">
                <p className="text-[13px] font-semibold text-[#0066cc]">{first.category}</p>
                <h2 className="text-[26px] font-semibold leading-[1.15] tracking-tight sm:text-[32px]">{first.title}</h2>
                <p className="text-[16px] leading-relaxed text-[#6e6e73]">{first.excerpt}</p>
                <p className="flex items-center gap-3 text-[13px] text-[#6e6e73]">
                  <time dateTime={first.date}>{fmtPostDate(first.date)}</time>
                  <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" />{first.readMin} min de leitura</span>
                </p>
                <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#0066cc]">Ler artigo <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-1" /></span>
              </div>
            </Link>
          ) : <p className="mt-10 text-[#6e6e73]">Nenhum artigo nesta categoria ainda.</p>}

          {rest.length > 0 && (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map(p => (
                <Link key={p.slug} to={`/blog/${p.slug}`} className="group flex flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                  <div className="aspect-[16/10] overflow-hidden bg-[#e8e8ed]">
                    <img src={p.image} alt={p.imageAlt} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" loading="lazy" decoding="async" />
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 p-6">
                    <p className="text-[12.5px] font-semibold text-[#0066cc]">{p.category}</p>
                    <h2 className="text-[19px] font-semibold leading-snug tracking-tight">{p.title}</h2>
                    <p className="line-clamp-3 text-[14.5px] leading-relaxed text-[#6e6e73]">{p.excerpt}</p>
                    <p className="mt-auto pt-2 text-[12.5px] text-[#6e6e73]"><time dateTime={p.date}>{fmtPostDate(p.date)}</time> · {p.readMin} min</p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Sobre a AirNext */}
          <aside className="mt-14 rounded-[28px] bg-[#1d1d1f] p-8 text-white sm:p-12" aria-labelledby="sobre-airnext">
            <h2 id="sobre-airnext" className="text-[28px] font-semibold leading-tight tracking-tight sm:text-[34px]">Sobre a AirNext</h2>
            <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-white/75">
              Somos uma empresa de Balneário Camboriú (SC). Criamos perfis digitais para pessoas, negócios e pets, que se compartilham com um link, um QR Code ou um toque no cartão, na tag ou na placa com NFC.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/sobre" className="inline-flex min-h-[48px] items-center rounded-full bg-white px-6 text-[15px] font-semibold text-[#1d1d1f] transition hover:bg-white/90">Conheça a AirNext</Link>
              <Link to="/loja" className="inline-flex min-h-[48px] items-center rounded-full border border-white px-6 text-[15px] font-semibold text-white transition hover:bg-white/10">Ver a loja</Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
