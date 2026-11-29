import { ArrowUpRight, Globe, Music2, User, MessageCircle } from 'lucide-react';

import BrandLogo from '../BrandLogo';
import {
  BUTTON_RADIUS,
  resolveBioHeader,
  resolveFreeBioTheme,
  socialLinks,
  type FreeBioData,
} from '../../lib/freeBio';
import { visibleFreeLinks } from '../../lib/freeLinks';
import { avatarRadius, avatarSizeClass, normAvatarShape } from '../../lib/avatarStyle';

interface Props {
  data: FreeBioData;
  /** Prévia dentro do editor: cliques desativados e altura própria. */
  preview?: boolean;
  onLinkClick?: (linkId: string) => void;
  /** Rodapé da marca AirNext. Só o plano Pro pode desligar (showBrand={false}). */
  showBrand?: boolean;
  /** Mostra a fileira de redes sociais (Pro). */
  showSocial?: boolean;
  /** Plano Pro: libera os topos "Capa" e "Banner". No grátis o topo é sempre "Clássico". */
  pro?: boolean;
}

/**
 * Ícones monocromáticos das redes sociais (herdam `currentColor`, como os ícones Lucide anteriores).
 * O lucide-react 1.x removeu os ícones de marcas (Instagram, Facebook, LinkedIn, Twitter/X, YouTube),
 * por isso os glifos ficam aqui — mesmos paths já usados em `components/Icons.tsx` — sem nova dependência.
 */
type BrandGlyphProps = Omit<React.SVGProps<SVGSVGElement>, 'ref'> & { size?: number | string };

function makeBrandGlyph(d: string) {
  return function BrandGlyph({ size = 24, ...rest }: BrandGlyphProps) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" focusable="false" {...rest}>
        <path d={d} />
      </svg>
    );
  };
}

const Instagram = makeBrandGlyph("M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z");
const Facebook = makeBrandGlyph("M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z");
const Linkedin = makeBrandGlyph("M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z");
const Twitter = makeBrandGlyph("M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.25H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z");
const Youtube = makeBrandGlyph("M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z");

const SOCIAL_ICON: Record<string, React.ElementType> = {
  instagram: Instagram, whatsapp: MessageCircle, tiktok: Music2, youtube: Youtube, facebook: Facebook,
  linkedin: Linkedin, twitter: Twitter, spotify: Music2, site: Globe,
};

/**
 * Link na bio (grátis ou Pro): topo, foto, nome, bio e botões de link.
 * Topos: Clássico (foto redonda no centro, grátis), Capa e Banner (Pro).
 * O rodapé com a marca AirNext é fixo no grátis e faz parte deste componente — não depende de
 * nenhum campo salvo no perfil, então o cliente não consegue removê-lo.
 */
export default function FreeBioView({ data, preview = false, onLinkClick, showBrand = true, showSocial = false, pro = false }: Props) {
  const t = resolveFreeBioTheme(data);
  const links = visibleFreeLinks(data.linksLivres);
  const radius = BUTTON_RADIUS[data.__buttonStyle || 'pill'];
  const name = data.nome?.trim() || 'Seu nome';
  const socials = showSocial ? socialLinks(data) : [];
  const header = resolveBioHeader(data, pro);
  const shape = normAvatarShape(data.__avatarShape ?? 'circle');
  const avatarBr = avatarRadius(shape, '28px');
  const isHero = header === 'hero';
  const isBanner = header === 'cover';
  const align = 'text-center';

  const avatar = (
    <div
      className={`${avatarSizeClass(shape, header)} flex shrink-0 items-center justify-center overflow-hidden shadow-xl`}
      style={{ borderRadius: avatarBr, border: `4px solid ${t.light ? '#ffffff' : 'rgba(255,255,255,0.9)'}`, background: t.surface }}
    >
      {data.foto ? (
        <img src={data.foto} alt={name} className="h-full w-full object-cover" decoding="async" />
      ) : (
        <User size={44} style={{ color: t.muted }} aria-hidden="true" />
      )}
    </div>
  );

  return (
    <div
      className={`relative mx-auto flex w-full flex-col ${preview ? 'min-h-[640px]' : 'min-h-[100dvh]'}`}
      style={{ background: t.background, color: t.text }}
    >
      {/* Topo: Capa (foto grande com o nome por cima) */}
      {isHero && (
        <div className="relative aspect-[4/5] max-h-[78vh] w-full shrink-0 overflow-hidden bg-black/10 sm:aspect-[16/11]">
          <img src={data.foto} alt={name} className="absolute inset-0 h-full w-full object-cover object-top" loading="eager" decoding="async" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
          <h1 className="absolute inset-x-0 bottom-0 px-6 pb-5 text-center text-[1.9rem] font-black leading-[1.1] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)] sm:text-4xl">
            {name}
          </h1>
        </div>
      )}

      {/* Topo: Banner (faixa no topo, foto abaixo) */}
      {isBanner && (
        <div className="relative h-36 w-full shrink-0 overflow-hidden sm:h-48">
          {data.capa ? (
            <img src={data.capa} alt="" className="h-full w-full object-cover" loading="eager" decoding="async" />
          ) : (
            <div aria-hidden="true" className="h-full w-full" style={{ background: `linear-gradient(135deg, ${t.accent}, ${t.buttonBg})`, opacity: 0.9 }} />
          )}
        </div>
      )}

      <main className={`mx-auto flex w-full max-w-md flex-1 flex-col items-center px-5 pb-6 ${isHero ? 'pt-5' : isBanner ? '-mt-14 sm:-mt-16' : 'pt-10 sm:pt-14'}`}>
        {!isHero && avatar}

        {!isHero && (
          <h1 className={`mt-4 ${align} text-2xl font-extrabold tracking-tight`}>{name}</h1>
        )}
        {data.bio?.trim() && (
          <p className={`${isHero ? 'mt-0' : 'mt-2'} max-w-sm whitespace-pre-line ${align} text-[15px] leading-relaxed`} style={{ color: t.muted }}>
            {data.bio}
          </p>
        )}

        {socials.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {socials.map(sl => {
              const Icon = SOCIAL_ICON[sl.key] || Globe;
              return (
                <a
                  key={sl.key}
                  href={preview ? undefined : sl.href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={sl.label}
                  onClick={e => { if (preview) { e.preventDefault(); return; } onLinkClick?.(`social-${sl.key}`); }}
                  className="flex h-11 w-11 items-center justify-center rounded-full transition active:scale-95"
                  style={{ background: t.surface, border: `1px solid ${t.border}`, color: t.text }}
                >
                  <Icon size={20} aria-hidden="true" />
                </a>
              );
            })}
          </div>
        )}

        {/* Links */}
        <ul className="mt-7 w-full space-y-3">
          {links.length === 0 && preview && (
            <li className="rounded-2xl border border-dashed px-4 py-5 text-center text-sm" style={{ borderColor: t.border, color: t.muted }}>
              Seus links aparecem aqui
            </li>
          )}
          {links.map(l => (
            <li key={l.id}>
              <a
                href={preview ? undefined : l.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                onClick={e => {
                  if (preview) { e.preventDefault(); return; }
                  onLinkClick?.(l.id);
                }}
                className="group flex min-h-[54px] w-full items-center justify-center gap-2 px-5 py-3 text-center text-[16px] font-semibold shadow-sm transition active:scale-[0.98]"
                style={{
                  borderRadius: radius,
                  background: l.destaque === false ? t.surface : t.buttonBg,
                  color: l.destaque === false ? t.text : t.buttonText,
                  border: `1px solid ${l.destaque === false ? t.border : 'transparent'}`,
                }}
              >
                {l.icone && <span aria-hidden="true">{l.icone}</span>}
                <span className="truncate">{l.titulo}</span>
                <ArrowUpRight size={16} className="shrink-0 opacity-60 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </main>

      {/* Marca AirNext (fixa no plano grátis) */}
      {showBrand ? (
        <footer className="px-5 pb-8 pt-2">
          <a
            href={preview ? undefined : '/?utm_source=link_bio&utm_medium=gratis&utm_campaign=marca_rodape'}
            target="_blank"
            rel="noopener"
            onClick={e => { if (preview) e.preventDefault(); }}
            aria-label="Crie seu link na bio grátis com a AirNext"
            className="mx-auto flex w-fit flex-col items-center gap-1 rounded-2xl px-4 py-2 transition hover:opacity-100"
            style={{ opacity: 0.85 }}
          >
            <span className="text-[11px] font-medium tracking-wide" style={{ color: t.muted }}>
              Crie o seu grátis com
            </span>
            <BrandLogo dark={!t.light} size="sm" />
          </a>
        </footer>
      ) : <div className="pb-8" />}
    </div>
  );
}
