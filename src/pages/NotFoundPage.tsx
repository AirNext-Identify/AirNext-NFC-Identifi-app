import { Link } from 'react-router-dom';
import { Home, ShoppingBag, LifeBuoy, MessageCircle, LogIn } from 'lucide-react';
import { Seo } from '../components/Seo';

/**
 * 404 de verdade para o React: endereço que não existe nunca mais é redirecionado para /login.
 * (O servidor já devolve status 404 + public/404.html para quem abre a URL direto; esta tela cobre a navegação interna.)
 * noIndex: página de erro não deve ser indexada.
 *
 * Visual no estilo Linktree: tudo centralizado, avatar redondo, título curto e links empilhados em botões de largura total.
 */
const LINKS = [
  { to: '/', label: 'Ir para o início', Icon: Home, primary: true },
  { to: '/loja', label: 'Ver a loja', Icon: ShoppingBag },
  { to: '/suporte', label: 'Suporte e tutoriais', Icon: LifeBuoy },
  { to: '/contato', label: 'Falar com a gente', Icon: MessageCircle },
  { to: '/login', label: 'Entrar na minha conta', Icon: LogIn },
] as const;

export default function NotFoundPage() {
  return (
    <main
      className="flex min-h-screen flex-col items-center px-5 pb-10 pt-16 text-center text-white sm:pt-24"
      style={{ background: 'linear-gradient(160deg, #06101f 0%, #0b2a4a 100%)' }}
    >
      <Seo title="Página não encontrada" description="Esta página não existe ou mudou de endereço." noIndex />

      <div className="flex w-full max-w-[460px] flex-1 flex-col items-center">
        <div
          className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/25 bg-white/10 text-[26px] font-extrabold tracking-tight"
          aria-hidden="true"
        >
          404
        </div>
        <h1 className="mt-5 text-[26px] font-extrabold leading-tight tracking-tight">Esta página não existe</h1>
        <p className="mb-8 mt-2 max-w-[340px] text-[15px] leading-relaxed text-white/70">
          O endereço mudou ou foi digitado errado. Escolha um dos links abaixo.
        </p>

        <nav className="flex w-full flex-col gap-3" aria-label="Atalhos">
          {LINKS.map(({ to, label, Icon, ...rest }) => {
            const primary = 'primary' in rest && rest.primary;
            return (
              <Link
                key={to}
                to={to}
                className={`relative flex h-14 w-full items-center justify-center rounded-full px-12 text-[15px] font-bold transition active:scale-[0.98] ${
                  primary
                    ? 'bg-white text-[#06101f] shadow-lg shadow-black/20 hover:bg-zinc-100'
                    : 'border border-white/15 bg-white/10 text-white backdrop-blur hover:bg-white/[0.16]'
                }`}
              >
                <Icon className="absolute left-5 h-5 w-5" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      <Link
        to="/register"
        className="mt-10 rounded-full bg-white/10 px-5 py-2.5 text-[12px] font-semibold text-white/80 transition hover:bg-white/15 hover:text-white"
      >
        Crie o seu link na bio com a AirNext
      </Link>
    </main>
  );
}
