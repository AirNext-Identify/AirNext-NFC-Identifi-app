
import {
  ArrowUpRight,
  AtSign,
  Briefcase,
  Camera,
  Globe,
  Headphones,
  MessageCircle,
  Music2,
  Play,
  User,
  Users,
} from 'lucide-react';

import type { ElementType } from 'react';

import BrandLogo from '../BrandLogo';

import {
  BUTTON_RADIUS,
  resolveFreeBioTheme,
  socialLinks,
  type FreeBioData,
} from '../../lib/freeBio';

import { visibleFreeLinks } from '../../lib/freeLinks';

interface Props {
  data: FreeBioData;
  /** Prévia dentro do editor: cliques desativados e altura própria. */
  preview?: boolean;
  onLinkClick?: (linkId: string) => void;
  /** Rodapé da marca AirNext. Só o plano Pro pode desligar (showBrand={false}). */
  showBrand?: boolean;
  /** Mostra a fileira de redes sociais (Pro). */
  showSocial?: boolean;
}

/**
 * Ícones compatíveis com lucide-react.
 * Utiliza alternativas visuais para redes sociais,
 * sem depender de ícones de marcas externas.
 */
const SOCIAL_ICON: Record<string, ElementType> = {
  instagram: Camera,
  whatsapp: MessageCircle,
  tiktok: Music2,
  youtube: Play,
  facebook: Users,
  linkedin: Briefcase,
  twitter: AtSign,
  spotify: Headphones,
  site: Globe,
};

/**
 * Link na bio grátis:
 * capa, foto, nome, bio e botões de link.
 *
 * O rodapé com a marca AirNext é fixo e faz parte
 * deste componente. Não depende de nenhum campo
 * salvo no perfil.
 */
export default function FreeBioView({
  data,
  preview = false,
  onLinkClick,
  showBrand = true,
  showSocial = false,
}: Props) {
  const t = resolveFreeBioTheme(data);

  const links = visibleFreeLinks(data.linksLivres);

  const radius = BUTTON_RADIUS[data.__buttonStyle || 'pill'];

  const name = data.nome?.trim() || 'Seu nome';

  const socials = showSocial ? socialLinks(data) : [];

  return (
    <div
      className={`relative flex w-full flex-col ${
        preview ? 'min-h-[640px]' : 'min-h-[100dvh]'
      }`}
      style={{
        background: t.background,
        color: t.text,
      }}
    >
      {/* Capa */}
      <div className="relative h-44 w-full shrink-0 overflow-hidden sm:h-52">
        {data.capa ? (
          <img
            src={data.capa}
            alt=""
            className="h-full w-full object-cover"
            loading="eager"
            decoding="async"
          />
        ) : (
          <div
            aria-hidden="true"
            className="h-full w-full"
            style={{
              background: `linear-gradient(135deg, ${t.accent}, ${t.buttonBg})`,
              opacity: 0.85,
            }}
          />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-24"
          style={{
            background: `linear-gradient(to top, ${
              t.light
                ? 'rgba(255,255,255,0.0)'
                : 'rgba(0,0,0,0.0)'
            }, transparent)`,
          }}
        />
      </div>

      <main className="mx-auto -mt-14 flex w-full max-w-md flex-1 flex-col items-center px-5 pb-6">
        {/* Foto */}
        <div
          className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full shadow-xl"
          style={{
            border: `4px solid ${
              t.light ? '#ffffff' : 'rgba(255,255,255,0.9)'
            }`,
            background: t.surface,
          }}
        >
          {data.foto ? (
            <img
              src={data.foto}
              alt={name}
              className="h-full w-full object-cover"
              decoding="async"
            />
          ) : (
            <User
              size={44}
              style={{ color: t.muted }}
              aria-hidden="true"
            />
          )}
        </div>

        <h1 className="mt-4 text-center text-2xl font-extrabold tracking-tight">
          {name}
        </h1>

        {data.bio?.trim() && (
          <p
            className="mt-2 max-w-sm whitespace-pre-line text-center text-[15px] leading-relaxed"
            style={{ color: t.muted }}
          >
            {data.bio}
          </p>
        )}

        {/* Redes sociais */}
        {socials.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {socials.map((sl) => {
              const Icon = SOCIAL_ICON[sl.key] || Globe;

              return (
                <a
                  key={sl.key}
                  href={preview ? undefined : sl.href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={sl.label}
                  onClick={(e) => {
                    if (preview) {
                      e.preventDefault();
                      return;
                    }

                    onLinkClick?.(`social-${sl.key}`);
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-full transition active:scale-95"
                  style={{
                    background: t.surface,
                    border: `1px solid ${t.border}`,
                    color: t.text,
                  }}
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
            <li
              className="rounded-2xl border border-dashed px-4 py-5 text-center text-sm"
              style={{
                borderColor: t.border,
                color: t.muted,
              }}
            >
              Seus links aparecem aqui
            </li>
          )}

          {links.map((l) => (
            <li key={l.id}>
              <a
                href={preview ? undefined : l.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                onClick={(e) => {
                  if (preview) {
                    e.preventDefault();
                    return;
                  }

                  onLinkClick?.(l.id);
                }}
                className="group flex min-h-[54px] w-full items-center justify-center gap-2 px-5 py-3 text-center text-[16px] font-semibold shadow-sm transition active:scale-[0.98]"
                style={{
                  borderRadius: radius,
                  background:
                    l.destaque === false ? t.surface : t.buttonBg,
                  color:
                    l.destaque === false ? t.text : t.buttonText,
                  border: `1px solid ${
                    l.destaque === false ? t.border : 'transparent'
                  }`,
                }}
              >
                {l.icone && (
                  <span aria-hidden="true">{l.icone}</span>
                )}

                <span className="truncate">{l.titulo}</span>

                <ArrowUpRight
                  size={16}
                  className="shrink-0 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
            </li>
          ))}
        </ul>
      </main>

      {/* Marca AirNext (fixa no plano grátis) */}
      {showBrand ? (
        <footer className="px-5 pb-8 pt-2">
          <a
            href={
              preview
                ? undefined
                : '/?utm_source=link_bio&utm_medium=gratis&utm_campaign=marca_rodape'
            }
            target="_blank"
            rel="noopener"
            onClick={(e) => {
              if (preview) e.preventDefault();
            }}
            aria-label="Crie seu link na bio grátis com a AirNext"
            className="mx-auto flex w-fit flex-col items-center gap-1 rounded-2xl px-4 py-2 transition hover:opacity-100"
            style={{ opacity: 0.85 }}
          >
            <span
              className="text-[11px] font-medium tracking-wide"
              style={{ color: t.muted }}
            >
              Crie o seu grátis com
            </span>

            <BrandLogo dark={!t.light} size="sm" />
          </a>
        </footer>
      ) : (
        <div className="pb-8" />
      )}
    </div>
  );
}
