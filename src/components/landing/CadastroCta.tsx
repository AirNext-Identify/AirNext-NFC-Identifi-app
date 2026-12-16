import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Botão de conversão repetido ao fim das seções da landing.
 * Leva ao cadastro (ou direto ao assistente quando a pessoa já está logada).
 * Mesmo azul do site em qualquer fundo claro ou escuro, com texto sempre branco (contraste ≥ 4.5:1).
 */
export default function CadastroCta({
  label = 'Cadastre-se grátis',
  note,
  tone = 'light',
  className = '',
}: {
  label?: string;
  /** Linha pequena abaixo do botão (ex.: "Leva menos de 2 minutos."). */
  note?: string;
  /** Cor do texto de apoio: `light` = fundo claro, `dark` = fundo escuro. */
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const { user } = useAuth();
  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <Link
        to={user ? '/comecar' : '/register'}
        className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#0071e3] px-8 text-[16px] font-semibold text-white shadow-[0_12px_28px_-12px_rgba(0,113,227,0.85)] transition hover:bg-[#0077ed] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2997ff]"
      >
        {label}
        <ArrowRight size={17} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
      </Link>
      {note && <p className={`mt-2.5 text-[13px] ${tone === 'dark' ? 'text-white/60' : 'text-[#6e6e73]'}`}>{note}</p>}
    </div>
  );
}
