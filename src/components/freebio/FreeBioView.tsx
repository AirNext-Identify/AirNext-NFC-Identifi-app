import { ChevronRight, Globe, User } from 'lucide-react';

import BrandLogo from '../BrandLogo';
import ShareSheet from '../ShareSheet';
import {
  AIRNEXT_BRAND_URL,
  AIRNEXT_INSTAGRAM_HANDLE,
  AIRNEXT_INSTAGRAM_URL,
  BUTTON_RADIUS,
  PHOTO_RADIUS,
  resolveFreeBioTheme,
  resolveLayout,
  socialLinks,
  type FreeBioData,
} from '../../lib/freeBio';
import { APP_BY_ID, visibleBioLinks, type BioLink } from '../../lib/appsCatalog';
import { BRAND_PATHS } from '../../lib/brandGlyphs';
import { ICON_MAP } from '../profile/StudioTile';

interface Props {
  data: FreeBioData;
  /** Prévia dentro do editor: cliques desativados e altura própria. */
  preview?: boolean;
  onLinkClick?: (linkId: string) => void;
  /** Rodapé da marca AirNext. Só o plano Pro pode desligar (showBrand={false}). */
  showBrand?: boolean;
  /** Mostra a fileira de redes sociais (Pro). */
  showSocial?: boolean;
  /** Link público para o botão compartilhar (some na prévia do editor). */
  shareUrl?: string;
}

/** Glifo oficial da marca (Simple Icons, 24x24), pintado com `currentColor`. */
export function BrandGlyph({ id, size = 20, ...rest }: { id: string; size?: number } & Omit<React.SVGProps<SVGSVGElement>, 'ref'>) {
  const d = BRAND_PATHS[id];
  if (!d) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" focusable="false" aria-hidden="true" {...rest}>
      <path d={d} />
    </svg>
  );
}

/** Preto ou branco, o que ficar mais legível sobre a cor da marca. */
function onColor(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#ffffff';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.68 ? '#111827' : '#ffffff';
}

/**
 * Ícone moderno do botão, em "squircle":
 *  • app do catálogo → glifo oficial da marca sobre a cor da marca (ou ícone Lucide quando não há glifo);
 *  • ícone escolhido no Estúdio → traço Lucide sobre fundo suave;
 *  • emoji → como digitado.
 * `size` é o tamanho do quadrado em px.
 */
export function LinkIcon({ link, size = 36 }: { link: Pick<BioLink, 'app' | 'icone'>; size?: number }) {
  const def = link.app ? APP_BY_ID[link.app] : undefined;
  const glyph = Math.round(size * 0.54);
  const tile = {
    width: size, height: size, borderRadius: '30%',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.16), 0 1px 2px rgba(0,0,0,0.18)',
  } as const;
  if (def) {
    const Lucide = !BRAND_PATHS[def.id] && def.icon ? ICON_MAP[def.icon] : undefined;
    return (
      <span aria-hidden="true" className="flex shrink-0 items-center justify-center" style={{ ...tile, background: def.color, color: onColor(def.color) }}>
        {BRAND_PATHS[def.id] ? <BrandGlyph id={def.id} size={glyph} /> : Lucide ? <Lucide size={glyph} strokeWidth={2} /> : <b style={{ fontSize: glyph }}>{def.label.charAt(0)}</b>}
      </span>
    );
  }
  const ic = link.icone || '';
  if (ic.startsWith('lucide:')) {
    const Cmp = ICON_MAP[ic.slice(7)] || Globe;
    return (
      <span aria-hidden="true" className="flex shrink-0 items-center justify-center" style={{ ...tile, background: 'rgba(127,127,127,0.2)', boxShadow: 'inset 0 0 0 1px rgba(127,127,127,0.25)' }}>
        <Cmp size={glyph} strokeWidth={2} />
      </span>
    );
  }
  return ic ? <span aria-hidden="true" className="flex shrink-0 items-center justify-center" style={{ width: size, height: size, fontSize: glyph }}>{ic}</span> : null;
}

const hostOf = (href: string) => {
  try { return new URL(href).hostname.replace(/^www\./, ''); } catch { return href.startsWith('mailto:') ? 'E-mail' : href.startsWith('tel:') ? 'Telefone' : ''; }
};

/**
 * Link na bio grátis: capa, foto, nome, bio e links/apps (lista, cartões, grade ou ícones).
 * O rodapé com a marca AirNext é fixo e faz parte deste componente — não depende de
 * nenhum campo salvo no perfil, então o cliente não consegue removê-lo.
 */
export default function FreeBioView({ data, preview = false, onLinkClick, showBrand = true, showSocial = false, shareUrl }: Props) {
  const t = resolveFreeBioTheme(data);
  const links = visibleBioLinks(data.linksLivres);
  const layout = resolveLayout(data);
  const radius = BUTTON_RADIUS[data.__buttonStyle || 'pill'];
  // Em tela cheia, "arredondado" (pílula) vira cantos grandes para cartões e grade não virarem bolhas.
  const boxRadius = radius === '9999px' ? '24px' : radius;
  const name = data.nome?.trim() || 'Seu nome';
  const socials = showSocial ? socialLinks(data) : [];

  const open = (e: React.MouseEvent, id: string) => {
    if (preview) { e.preventDefault(); return; }
    onLinkClick?.(id);
  };
  const solid = (l: { destaque?: boolean }) => l.destaque !== false;
  const boxStyle = (l: { destaque?: boolean }): React.CSSProperties => ({
    borderRadius: boxRadius,
    background: solid(l) ? t.buttonBg : t.surface,
    color: solid(l) ? t.buttonText : t.text,
    border: `1px solid ${solid(l) ? 'transparent' : t.border}`,
  });

  return (
    <div
      className={`relative flex w-full flex-col ${preview ? 'min-h-[640px]' : 'min-h-[100dvh]'}`}
      style={{ background: t.background, color: t.text }}
    >
      {/* Compartilhar (estilo Instagram) */}
      <div className="absolute right-4 top-4 z-20 pt-[env(safe-area-inset-top)]">
        <ShareSheet
          url={shareUrl || (typeof window !== 'undefined' ? window.location.href.split('#')[0] : '')}
          title={name}
          subtitle={data.cargo?.trim() || undefined}
          text={`Oi! Veja meus links e contatos${data.nome?.trim() ? ` (${data.nome.trim()})` : ''}:`}
          photo={data.foto || undefined}
          accent={t.accent}
          disabled={preview}
          onAction={a => onLinkClick?.(a)}
          cta={showBrand ? { label: `Junte-se a ${name}`, hint: 'Crie seu link na bio grátis, com NFC e QR Code.', href: AIRNEXT_BRAND_URL } : undefined}
        />
      </div>

      {/* Capa */}
      <div className="relative h-44 w-full shrink-0 overflow-hidden sm:h-52">
        {data.capa ? (
          <img src={data.capa} alt="" className="h-full w-full object-cover" loading="eager" decoding="async" />
        ) : (
          <div aria-hidden="true" className="h-full w-full" style={{ background: `linear-gradient(135deg, ${t.accent}, ${t.buttonBg})`, opacity: 0.85 }} />
        )}
      </div>

      <main className="relative z-10 mx-auto -mt-14 flex w-full max-w-md flex-1 flex-col items-center px-5 pb-6">
        {/* Foto */}
        <div
          className="flex h-28 w-28 items-center justify-center overflow-hidden shadow-xl"
          style={{ borderRadius: PHOTO_RADIUS[layout.photo], border: `4px solid ${t.light ? '#ffffff' : 'rgba(255,255,255,0.9)'}`, background: t.surface }}
        >
          {data.foto ? (
            <img src={data.foto} alt={name} className="h-full w-full object-cover" decoding="async" />
          ) : (
            <User size={44} style={{ color: t.muted }} aria-hidden="true" />
          )}
        </div>

        <h1 className="mt-4 text-center text-2xl font-extrabold tracking-tight">{name}</h1>
        {data.cargo?.trim() && (
          <p className="mt-1 text-center text-sm font-semibold uppercase tracking-wide" style={{ color: t.muted }}>{data.cargo}</p>
        )}
        {data.bio?.trim() && (
          <p className="mt-2 max-w-sm whitespace-pre-line text-center text-[15px] leading-relaxed" style={{ color: t.muted }}>{data.bio}</p>
        )}

        {socials.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {socials.map(sl => (
              <a
                key={sl.key}
                href={preview ? undefined : sl.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={sl.label}
                onClick={e => { if (preview) { e.preventDefault(); return; } onLinkClick?.(`social-${sl.key}`); }}
                className="flex h-11 w-11 items-center justify-center rounded-[30%] transition active:scale-95"
                style={{ background: t.surface, border: `1px solid ${t.border}`, color: t.text }}
              >
                {BRAND_PATHS[sl.key] ? <BrandGlyph id={sl.key} size={20} /> : <Globe size={20} aria-hidden="true" />}
              </a>
            ))}
          </div>
        )}

        {/* Links e apps */}
        {links.length === 0 && preview && (
          <div className="mt-7 w-full rounded-2xl border border-dashed px-4 py-5 text-center text-sm" style={{ borderColor: t.border, color: t.muted }}>
            Seus apps e links aparecem aqui
          </div>
        )}

        {layout.links === 'list' && (
          <ul className="mt-7 w-full space-y-3">
            {links.map(l => (
              <li key={l.id}>
                <a
                  href={preview ? undefined : l.href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  onClick={e => open(e, l.id)}
                  className="group relative flex min-h-[56px] w-full items-center gap-3 px-3 py-2 text-[16px] font-semibold shadow-sm transition active:scale-[0.98]"
                  style={{ ...boxStyle(l), borderRadius: radius }}
                >
                  <LinkIcon link={l} size={38} />
                  <span className="min-w-0 flex-1 truncate text-center">{l.titulo}</span>
                  <span aria-hidden="true" className="w-[38px] shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        )}

        {layout.links === 'cards' && (
          <ul className="mt-7 w-full space-y-3">
            {links.map(l => (
              <li key={l.id}>
                <a
                  href={preview ? undefined : l.href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  onClick={e => open(e, l.id)}
                  className="group flex min-h-[68px] w-full items-center gap-3.5 p-3 text-left shadow-sm transition active:scale-[0.98]"
                  style={boxStyle(l)}
                >
                  <LinkIcon link={l} size={46} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-bold leading-tight">{l.titulo}</span>
                    <span className="block truncate text-[12.5px] opacity-65">{hostOf(l.href)}</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 opacity-50 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}

        {layout.links === 'grid' && (
          <ul className="mt-7 grid w-full grid-cols-2 gap-3">
            {links.map(l => (
              <li key={l.id} className="min-w-0">
                <a
                  href={preview ? undefined : l.href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  onClick={e => open(e, l.id)}
                  className="flex h-full min-h-[116px] w-full flex-col items-center justify-center gap-2.5 px-3 py-4 text-center shadow-sm transition active:scale-[0.97]"
                  style={boxStyle(l)}
                >
                  <LinkIcon link={l} size={52} />
                  <span className="line-clamp-2 w-full break-words text-[14.5px] font-bold leading-tight">{l.titulo}</span>
                </a>
              </li>
            ))}
          </ul>
        )}

        {layout.links === 'icons' && (
          <ul className="mt-7 flex w-full flex-wrap items-start justify-center gap-4">
            {links.map(l => (
              <li key={l.id}>
                <a
                  href={preview ? undefined : l.href}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={l.titulo}
                  title={l.titulo}
                  onClick={e => open(e, l.id)}
                  className="flex flex-col items-center gap-1.5 transition active:scale-90"
                >
                  <LinkIcon link={l} size={64} />
                  <span className="max-w-[76px] truncate text-[11.5px] font-semibold" style={{ color: t.muted }}>{l.titulo}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>

      {/* Marca AirNext (fixa no plano grátis) */}
      {showBrand ? (
        <footer className="px-5 pb-8 pt-3">
          <div className="mx-auto flex w-fit flex-col items-center gap-1.5">
            <a
              href={preview ? undefined : AIRNEXT_BRAND_URL}
              target="_blank"
              rel="noopener"
              onClick={e => { if (preview) e.preventDefault(); }}
              aria-label="AirNext"
              className="transition hover:opacity-100"
              style={{ opacity: 0.9 }}
            >
              <BrandLogo dark={!t.light} size="sm" />
            </a>
            <a
              href={preview ? undefined : AIRNEXT_BRAND_URL}
              target="_blank"
              rel="noopener"
              onClick={e => { if (preview) e.preventDefault(); }}
              className="text-[12px] font-semibold tracking-wide underline-offset-2 hover:underline"
              style={{ color: t.muted }}
            >
              Crie o seu grátis com AirNext
            </a>
            <a
              href={preview ? undefined : AIRNEXT_INSTAGRAM_URL}
              target="_blank"
              rel="noopener"
              onClick={e => { if (preview) e.preventDefault(); }}
              aria-label={`Instagram da AirNext ${AIRNEXT_INSTAGRAM_HANDLE}`}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium"
              style={{ color: t.muted }}
            >
              <BrandGlyph id="instagram" size={13} /> {AIRNEXT_INSTAGRAM_HANDLE}
            </a>
          </div>
        </footer>
      ) : <div className="pb-8" />}
    </div>
  );
}
