import { bannerBackground, type BannerConfig } from '../../lib/banner';

/** Conteúdo do banner (imagem ou modelo + escurecimento). Usado no perfil público, na prévia e nas miniaturas. */
export default function ProfileBanner({ config, capa, primary, secondary, alt = 'Capa', focusY }: {
  config: BannerConfig; capa?: string; primary: string; secondary: string; alt?: string;
  /** Enquadramento vertical livre (0–100). Sem valor, usa o Topo/Centro/Base do modelo. */
  focusY?: number;
}) {
  const shade = config.escurecer / 100;
  return (
    <>
      {config.modelo === 'foto' ? (
        capa ? <img src={capa} alt={alt} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: focusY !== undefined && focusY >= 0 ? `50% ${focusY}%` : config.foco }} decoding="async" /> : null
      ) : (
        <div aria-hidden="true" className="absolute inset-0" style={{ background: bannerBackground(config.modelo, primary, secondary) }} />
      )}
      <div aria-hidden="true" className="absolute inset-0" style={{ background: `linear-gradient(to top, rgba(0,0,0,${shade}), rgba(0,0,0,${shade * 0.07}), transparent)` }} />
    </>
  );
}
