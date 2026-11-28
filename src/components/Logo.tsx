import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { LOGO_ON_DARK_IMG, LOGO_ON_LIGHT_IMG } from '../lib/productImages';

interface LogoProps {
  to?: string;
  dark?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Ativa o anel de brilho sincronizado com o mascote foguete (login/cadastro). */
  withTouchGlow?: boolean;
}

// Logo em imagem: palmeira azul (símbolo, proporção ~0,72:1), igual em fundo claro e escuro.
const SIZES = {
  xs: 'h-6',
  sm: 'h-8 sm:h-9',
  md: 'h-9 sm:h-10',
  lg: 'h-14 sm:h-16',
  xl: 'h-16 sm:h-20'
};

export default function Logo({ to = '/dashboard', dark = false, size = 'sm', withTouchGlow = false }: LogoProps) {
  const [hover, setHover] = useState(false);
  const [clicked, setClicked] = useState(false);

  const handleClick = () => {
    setClicked(true);
    window.setTimeout(() => setClicked(false), 650);
  };

  return (
    <span className="relative inline-flex items-center justify-center">
      {withTouchGlow && (
        <>
          <span
            className="logo-touch-glow pointer-events-none absolute -inset-4 rounded-full blur-xl"
            style={{ background: 'radial-gradient(circle, rgba(77,181,255,0.55), rgba(77,181,255,0.25), transparent 70%)' }}
          />
          <Sparkles className="logo-touch-spark absolute -top-2 -right-3 h-4 w-4 text-zinc-300 pointer-events-none" />
        </>
      )}
      {clicked && (
        <span
          key={Date.now()}
          className="logo-click-ring pointer-events-none absolute -inset-3 rounded-full"
          style={{ border: '2px solid rgba(77,181,255,0.6)' }}
        />
      )}
      <Link
        to={to}
        aria-label="AirNext"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={handleClick}
        className={`relative select-none inline-flex items-center leading-none transition-transform duration-300 ${hover ? 'scale-105' : ''} ${clicked ? 'logo-click-flash' : ''}`}
      >
        <img
          src={dark ? LOGO_ON_LIGHT_IMG : LOGO_ON_DARK_IMG}
          alt="AirNext"
          width={373}
          height={520}
          decoding="async"
          draggable={false}
          className={`${SIZES[size]} w-auto`}
        />
      </Link>
    </span>
  );
}
