/**
 * Botão flutuante do Bento (agente de agendamento).
 * Substitui o antigo botão de ajuda: mostra o rostinho do Bento e abre a agenda,
 * onde o agente conversa. Fica escondido na própria página de agendamentos.
 */
import { Link, useLocation } from 'react-router-dom';

const AVATAR = new URL('../assets/bento/olhando.webp', import.meta.url).href;
const ROTA = '/dashboard/agendamentos';

export default function BentoFlutuante() {
  const { pathname } = useLocation();
  if (pathname.startsWith(ROTA)) return null;
  return (
    <Link
      to={ROTA}
      aria-label="Falar com o Bento, ajudante da agenda"
      title="Bento · ajudante da agenda"
      className="fixed bottom-[calc(var(--nav-offset,3.25rem)+1.5rem+env(safe-area-inset-bottom,0px))] right-4 z-[55] flex h-14 w-14 items-center justify-center rounded-full bg-[#05060a] shadow-lg shadow-sky-500/30 ring-2 ring-sky-400/70 transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 motion-safe:animate-[bento-flutua_4s_ease-in-out_infinite] sm:right-6 lg:bottom-5"
    >
      <style>{`@keyframes bento-flutua{50%{transform:translateY(-4px)}}`}</style>
      <span className="block h-full w-full overflow-hidden rounded-full">
        <img src={AVATAR} alt="" draggable={false} className="h-full w-full origin-[37%_33%] scale-150 object-cover" />
      </span>
      <span aria-hidden="true" className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#05060a] bg-emerald-400" />
    </Link>
  );
}
