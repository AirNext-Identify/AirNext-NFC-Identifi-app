import { Link } from 'react-router-dom';
import { LOGO_ON_LIGHT } from './BrandLogo';

/**
 * Botão AirNext do topo do perfil público: fundo branco estilo app, parado.
 * Só a palmeira (logo) gira em 3D, uma volta rápida, e para; repete com pausa (ver .an-spin-logo em index.css).
 */
export const TOP_BTN_LIGHT =
  'inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.06] bg-[#ffffff] text-[#1d1d1f] shadow-[0_2px_10px_rgba(0,0,0,0.14),0_0_0_1px_rgba(255,255,255,0.6)_inset] transition duration-200 hover:scale-105 active:scale-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a84ff]';

interface Props { to?: string; href?: string; preview?: boolean; className?: string }

export default function AirNextTopButton({ to = '/', href, preview = false, className = '' }: Props) {
  const logo = (
    <span className="an-spin-stage inline-flex">
      <img src={LOGO_ON_LIGHT} alt="" width={373} height={520} draggable={false} className="an-spin-logo h-6 w-auto select-none" />
    </span>
  );
  const common = { 'aria-label': 'Conheça a AirNext', title: 'AirNext', className: `${TOP_BTN_LIGHT} ${className}` };
  if (href) {
    return <a href={preview ? undefined : href} target="_blank" rel="noopener" onClick={e => { if (preview) e.preventDefault(); }} {...common}>{logo}</a>;
  }
  return <Link to={to} {...common}>{logo}</Link>;
}
