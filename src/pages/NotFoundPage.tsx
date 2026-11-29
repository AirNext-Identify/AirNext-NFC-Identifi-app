import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';

/**
 * 404 de verdade para o React: endereço que não existe nunca mais é redirecionado para /login.
 * (O servidor já devolve status 404 + public/404.html para quem abre a URL direto; esta tela cobre a navegação interna.)
 * noIndex: página de erro não deve ser indexada.
 */
export default function NotFoundPage() {
  const btn = 'inline-flex items-center justify-center rounded-full px-6 py-3 text-[15px] font-semibold transition active:scale-95';
  return (
    <main className="grid min-h-screen place-items-center bg-[#050507] px-6 py-10 text-center text-[#f5f5f7]">
      <Seo title="Página não encontrada" description="Esta página não existe ou mudou de endereço." noIndex />
      <div className="max-w-md">
        <p className="text-[13px] font-semibold uppercase tracking-wider text-zinc-500">Erro 404</p>
        <h1 className="mt-2 text-[clamp(2rem,6vw,3rem)] font-bold leading-[1.05] tracking-[-0.04em]">Página não encontrada</h1>
        <p className="mb-6 mt-3 leading-relaxed text-zinc-400">
          O endereço que você abriu não existe ou mudou. Volte para o início ou fale com a gente.
        </p>
        <nav className="flex flex-wrap justify-center gap-3" aria-label="Atalhos">
          <Link to="/" className={`${btn} bg-white text-black hover:bg-zinc-200`}>Ir para o início</Link>
          <Link to="/loja" className={`${btn} border border-white/25 text-white hover:bg-white/10`}>Loja</Link>
          <Link to="/suporte" className={`${btn} border border-white/25 text-white hover:bg-white/10`}>Suporte</Link>
          <Link to="/contato" className={`${btn} border border-white/25 text-white hover:bg-white/10`}>Contato</Link>
        </nav>
      </div>
    </main>
  );
}
