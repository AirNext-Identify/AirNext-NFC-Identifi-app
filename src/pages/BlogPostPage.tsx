import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { Seo } from '../components/Seo';
import { BLOG_POSTS, fmtPostDate, getPost } from '../config/blogPosts';
import NotFoundPage from './NotFoundPage';

export default function BlogPostPage() {
  const { slug } = useParams();
  const post = getPost(slug);
  if (!post) return <NotFoundPage />;
  const more = BLOG_POSTS.filter(p => p.slug !== post.slug).slice(0, 2);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    author: { '@type': 'Organization', name: 'AirNext' },
    publisher: { '@type': 'Organization', name: 'AirNext Tecnologia e Soluções' },
  };

  return (
    <>
      <Seo title={post.title} description={post.excerpt} path={`/blog/${post.slug}/`} jsonLd={jsonLd} />
      <article className="bg-white text-[#1d1d1f]">
        <div className="mx-auto max-w-3xl px-5 pb-16 pt-10 sm:pt-14">
          <Link to="/blog" className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-[#0066cc] hover:underline"><ArrowLeft size={16} aria-hidden="true" />Voltar ao blog</Link>
          <p className="mt-6 text-[13px] font-semibold text-[#0066cc]">{post.category}</p>
          <h1 className="mt-2 text-[32px] font-semibold leading-[1.1] tracking-tight sm:text-[44px]">{post.title}</h1>
          <p className="mt-4 text-[19px] leading-snug text-[#6e6e73]">{post.excerpt}</p>
          <p className="mt-5 flex items-center gap-3 text-[13px] text-[#6e6e73]">
            <span>Equipe AirNext</span>
            <time dateTime={post.date}>{fmtPostDate(post.date)}</time>
            <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" />{post.readMin} min de leitura</span>
          </p>
          <img src={post.image} alt={post.imageAlt} className="mt-8 aspect-[16/10] w-full rounded-[24px] object-cover" decoding="async" />

          <div className="mt-10 max-w-[68ch] space-y-5 text-[17px] leading-[1.7]">
            {post.blocks.map((b, i) => {
              if (b.t === 'h2') return <h2 key={i} className="pt-4 text-[24px] font-semibold leading-tight tracking-tight">{b.text}</h2>;
              if (b.t === 'ul') return <ul key={i} className="list-disc space-y-2 pl-6 marker:text-[#0066cc]">{b.items.map(it => <li key={it}>{it}</li>)}</ul>;
              if (b.t === 'quote') return <blockquote key={i} className="border-l-4 border-[#0071e3] pl-5 text-[19px] font-medium leading-snug">{b.text}</blockquote>;
              return <p key={i}>{b.text}</p>;
            })}
          </div>

          <div className="mt-14 rounded-[24px] bg-[#f5f5f7] p-7 sm:p-9">
            <h2 className="text-[22px] font-semibold tracking-tight">Crie o seu perfil AirNext</h2>
            <p className="mt-2 text-[16px] leading-relaxed text-[#6e6e73]">Comece grátis com o link na bio e, quando quiser, adicione cartão, tag, placa ou pulseira com NFC e QR Code.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex min-h-[48px] items-center rounded-full bg-[#0071e3] px-6 text-[15px] font-semibold text-white transition hover:bg-[#0077ed]">Cadastre-se grátis</Link>
              <Link to="/loja" className="inline-flex min-h-[48px] items-center rounded-full border border-[#1d1d1f]/40 px-6 text-[15px] font-semibold transition hover:bg-black/5">Ver a loja</Link>
            </div>
          </div>
        </div>

        {more.length > 0 && (
          <div className="border-t border-black/5 bg-[#f5f5f7]">
            <div className="mx-auto max-w-3xl px-5 py-12">
              <h2 className="text-[22px] font-semibold tracking-tight">Continue lendo</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {more.map(p => (
                  <Link key={p.slug} to={`/blog/${p.slug}`} className="group rounded-[20px] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                    <p className="text-[12.5px] font-semibold text-[#0066cc]">{p.category}</p>
                    <p className="mt-1.5 text-[17px] font-semibold leading-snug">{p.title}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[14px] font-semibold text-[#0066cc]">Ler <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-1" /></span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </article>
    </>
  );
}
