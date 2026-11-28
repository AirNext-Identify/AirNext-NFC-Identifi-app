import { Link } from 'react-router-dom';

/**
 * Logo AirNext: palmeira azul (símbolo), igual em fundo claro e escuro, mesma geometria.
 * Os dois arquivos em /public são idênticos de propósito (o azul funciona nos dois fundos).
 * Versão completa com "UNI TUDO": /logo-uni-tudo-on-light.webp e /logo-uni-tudo-on-dark.webp.
 */
export const LOGO_ON_DARK = '/logo-airnext-on-dark.webp?v=palma1';
export const LOGO_ON_LIGHT = '/logo-airnext-on-light.webp?v=palma1';

const HEIGHT = { xs: 'h-6', sm: 'h-8', md: 'h-9', lg: 'h-11', xl: 'h-16 md:h-24' } as const;

interface BrandLogoProps {
  /** `true` quando o fundo é escuro → "Air" branco. */
  dark?: boolean;
  size?: keyof typeof HEIGHT;
  /** Rota interna (react-router). Sem `to`/`href`, renderiza só a imagem. */
  to?: string;
  /** Âncora comum (ex.: "#top"). */
  href?: string;
  className?: string;
  /** Logo acima da dobra: carrega com prioridade alta (evita aparecer depois do resto). */
  priority?: boolean;
}

export default function BrandLogo({ dark = false, size = 'md', to, href, className = '', priority = false }: BrandLogoProps) {
  const img = (
    <img
      src={dark ? LOGO_ON_DARK : LOGO_ON_LIGHT}
      alt="AirNext"
      width={373}
      height={520}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      draggable={false}
      className={`${HEIGHT[size]} w-auto select-none`}
    />
  );
  const cls = `inline-flex items-center transition-opacity hover:opacity-80 ${className}`;
  if (to) return <Link to={to} aria-label="AirNext — página inicial" className={cls}>{img}</Link>;
  if (href) return <a href={href} aria-label="AirNext" className={cls}>{img}</a>;
  return <span className={cls}>{img}</span>;
}
