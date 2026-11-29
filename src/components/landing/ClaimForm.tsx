import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';
import { SHORT_DOMAIN, isValidSlug, sanitizeSlug } from '../../lib/freeBio';
import { getWantedSlug, setWantedSlug } from '../../lib/wantedSlug';

/**
 * "Seu próximo endereço": o visitante escolhe o nome do link logo no início da landing.
 * O endereço fica guardado e já vem preenchido no assistente (/comecar).
 * Tema claro (o hero da landing é sempre claro).
 */
export default function ClaimForm({ className = '' }: { className?: string }) {
  const nav = useNavigate();
  const { user } = useAuth();
  const [slug, setSlug] = useState(() => getWantedSlug());
  const [touched, setTouched] = useState(false);
  const valid = isValidSlug(slug);
  const showError = touched && slug.length > 0 && !valid;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    setWantedSlug(slug);
    nav(user ? '/comecar' : '/register');
  };

  return (
    <form onSubmit={submit} noValidate className={`w-full text-left ${className}`}>
      <label htmlFor="claim-slug" className="mb-2 block text-[13px] font-semibold text-[#6e6e73]">
        Seu próximo endereço
      </label>
      <div className="flex flex-col gap-2.5 rounded-[22px] bg-white p-2 shadow-[0_18px_50px_-24px_rgba(0,113,227,0.45)] ring-1 ring-black/[0.07] sm:flex-row sm:items-center sm:gap-2">
        <div className={`flex min-w-0 flex-1 items-center rounded-2xl px-3.5 transition focus-within:bg-[#f2f7ff] ${showError ? 'ring-2 ring-red-400' : ''}`}>
          <span className="shrink-0 text-[15px] font-semibold text-[#86868b] sm:text-base">{SHORT_DOMAIN}/</span>
          <input
            id="claim-slug"
            value={slug}
            onChange={e => setSlug(sanitizeSlug(e.target.value))}
            onBlur={() => setTouched(true)}
            placeholder="seu-nome"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={showError}
            aria-describedby="claim-hint"
            className="min-w-0 flex-1 bg-transparent py-3 pl-1 text-[16px] font-semibold text-[#1d1d1f] outline-none placeholder:font-normal placeholder:text-[#b0b0b5] sm:text-[17px]"
          />
        </div>
        <button
          type="submit"
          className="group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#0071e3] px-5 text-[15px] font-semibold text-white transition hover:bg-[#0077ed] active:scale-[0.98] sm:whitespace-nowrap sm:px-6"
        >
          Criar meu {SHORT_DOMAIN} grátis
          <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
      </div>
      <p id="claim-hint" className={`mt-2 min-h-[18px] text-[12px] sm:text-[13px] ${showError ? 'text-red-500' : 'text-[#86868b]'}`}>
        {showError ? 'Use de 3 a 30 letras minúsculas, números ou hífen.' : 'Grátis, sem cartão. Você confirma se está disponível no próximo passo.'}
      </p>
    </form>
  );
}
