import { useEffect } from 'react';
import { ChevronRight, Globe, User } from 'lucide-react';

import BrandLogo from '../BrandLogo';
import AirNextTopButton from '../AirNextTopButton';
import { VerifiedPill, VerifiedBadge } from '../VerifiedBadge';
import ShareSheet from '../ShareSheet';
import DesktopQr from '../DesktopQr';
import { coverMaskStyle, coverObjectPosition } from '../../lib/coverFade';
import {
  AIRNEXT_BRAND_URL,
  AIRNEXT_INSTAGRAM_HANDLE,
  AIRNEXT_INSTAGRAM_URL,
  AIRNEXT_PRIVACY_URL,
  AIRNEXT_STORE_URL,
  BUTTON_RADIUS,
  PHOTO_RADIUS,
  resolveFreeBioTheme,
  resolveLayout,
  socialLinks,
  type FreeBioData,
} from '../../lib/freeBio';
import { PHOTO_SIZES, SPACINGS, TEXT_SIZES, TITLE_WEIGHTS, shadowColorOf, buttonShadowCss, type ButtonFill, type TitleAlign } from '../../lib/bioDesign';
import { getFontOption, loadGoogleFont } from '../../lib/fonts';
import { legibleText } from '../../lib/palette';
import { APP_BY_ID, visibleBioLinks, type BioLink } from '../../lib/appsCatalog';
import { OPEN_COOKIE_SETTINGS_EVENT } from '../../lib/cookieConsent';
import { BRAND_PATHS } from '../../lib/brandGlyphs';
import { ICON_MAP } from '../profile/StudioTile';
import { getEmbed } from '../../lib/mediaEmbed';
import { resolveHours, resolveSecondary } from '../../lib/bioExtras';
import ProfileTabs from '../profile/ProfileTabs';
import MediaBanner from './MediaBanner';
import HoursCard from './HoursCard';

interface Props {
  data: FreeBioData;
  /** Prévia dentro do editor: cliques desativados e altura própria. */
  preview?: boolean;
  onLinkClick?: (linkId: string) => void;
  /** Marca AirNext no rodapé e convite do compartilhar. Só o plano Pro pode desligar (showBrand={false}). O ícone do topo é sempre exibido. */
  showBrand?: boolean;
  /** Abre a aba “Denunciar perfil” (só na página pública; na prévia do editor não vem). */
  onReport?: () => void;
  /** Abre a aba “Sobre esta conta” (só na página pública). */
  onAbout?: () => void;
  /** Selo azul: vem de products.verified (nunca de dados editáveis pelo dono). */
  verified?: boolean;
  /** Mostra a fileira de redes sociais antigas (Pro). */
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
 *  • imagem enviada → miniatura recortada;
 *  • app do catálogo → glifo oficial da marca sobre a cor da marca (ou ícone Lucide quando não há glifo);
 *  • ícone escolhido no Estúdio → traço Lucide sobre fundo suave;
 *  • emoji → como digitado.
 * `size` é o tamanho do quadrado em px.
 */
export function LinkIcon({ link, size = 36 }: { link: Pick<BioLink, 'app' | 'icone' | 'imagem'>; size?: number }) {
  const def = link.app ? APP_BY_ID[link.app] : undefined;
  const glyph = Math.round(size * 0.54);
  const tile = {
    width: size, height: size, borderRadius: '30%',
    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.16), 0 1px 2px rgba(0,0,0,0.18)',
  } as const;
  if (link.imagem) {
    return (
      <span aria-hidden="true" className="flex shrink-0 overflow-hidden" style={tile}>
        <img src={link.imagem} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
      </span>
    );
  }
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

/** Carrega as fontes escolhidas (Google Fonts) assim que o componente monta. */
function useBioFonts(ids: string[]) {
  const key = ids.filter(Boolean).join(',');
  useEffect(() => { key.split(',').filter(Boolean).forEach(id => { void loadGoogleFont(id); }); }, [key]);
}


/** Tamanho em px que respeita a escala tipográfica escolhida. */
const fs = (n: number) => `calc(${n}px * var(--ts, 1))`;

/**
 * Link na bio: capa, foto ou logo, nome, bio e links/apps (lista, botões largos, cartões, grade ou ícones).
 * A marca AirNext (ícone no topo e rodapé) é fixa e faz parte deste componente — não depende de
 * nenhum campo salvo no perfil, então o cliente do plano grátis não consegue removê-la.
 */
export default function FreeBioView({ data, preview = false, onLinkClick, showBrand = true, showSocial = false, shareUrl, onReport, onAbout, verified = false }: Props) {
  const t = resolveFreeBioTheme(data);
  const layout = resolveLayout(data);
  const D = layout.design;
  const all = visibleBioLinks(data.linksLivres);
  // Apps secundários saem da lista principal e vão para a área compacta (topo ou perto do rodapé).
  const secondaryLinks = all.filter(l => l.secondary);
  // Links marcados como "Shop" saem da página inicial e vão para a aba da loja (seletor Links | Shop).
  const shopLinks = all.filter(l => l.shop && !l.secondary);
  const mainAll = all.filter(l => !l.secondary && !l.shop);
  const links = mainAll.filter(l => !l.asIcon || layout.links === 'icons');
  const iconLinks = layout.links === 'icons' ? [] : mainAll.filter(l => l.asIcon);
  const secondary = resolveSecondary(data.__layout?.secondary);
  const hours = resolveHours(data.__layout?.hours);
  // Música/vídeo reconhecido vira banner com player (a menos que o cliente tenha escolhido o botão simples).
  const embedOf = (l: BioLink & { href: string }) => getEmbed(l.href);
  const radius = BUTTON_RADIUS[data.__buttonStyle || 'pill'];
  // Em tela cheia, "arredondado" (pílula) vira cantos grandes para cartões e grade não virarem bolhas.
  const boxRadius = radius === '9999px' ? '24px' : radius;
  const name = data.nome?.trim() || 'Seu nome';
  const socials = showSocial ? socialLinks(data) : [];

  const bodyFont = D.fontBody ? getFontOption(D.fontBody).family : undefined;
  const titleFont = D.fontTitle ? getFontOption(D.fontTitle).family : bodyFont;
  useBioFonts([D.fontBody, D.fontTitle]);

  const scale = TEXT_SIZES.find(s => s.id === D.textSize)?.scale ?? 1;
  const gap = SPACINGS.find(s => s.id === D.spacing)?.gap ?? 12;
  const photoPx = PHOTO_SIZES.find(s => s.id === D.photoSize)?.px ?? 112;
  const titleWeight = TITLE_WEIGHTS.find(w => w.id === D.titleWeight)?.css ?? 700;
  const hasCover = D.cover === 'auto';
  const coverHasImage = hasCover && !!data.capa;
  // Selo verificado só com o ícone: no canto da foto (se ela aparece) ou ao lado do nome/logo. `verified` vem de products.verified.
  const iconOnly = verified && D.verifiedStyle === 'icon';
  const badgeOnPhoto = iconOnly && D.verifiedPos === 'photo' && D.showPhoto;
  const badgeAtName = iconOnly && !badgeOnPhoto;
  // Alinhamento do título de seção: sem escolha do cliente, mantém o centralizado de sempre.
  const titleAlign: TitleAlign = data.__layout?.design?.titleAlign ? D.titleAlign : 'center';

  const open = (e: React.MouseEvent, id: string) => {
    if (preview) { e.preventDefault(); return; }
    onLinkClick?.(id);
  };

  /* ── Botões: preenchimento, contorno, sombra ── */
  const hardColor = shadowColorOf(D, t.light);
  // Fundo de referência para botões sem preenchimento (contorno/suave/vidro): o fundo real da página (ou claro/escuro).
  const pageBg = /^#[0-9a-f]{6}$/i.test(t.background) ? t.background : (t.light ? '#ffffff' : '#0b0b0f');
  const shadow = buttonShadowCss(D, t.light);
  const fillOf = (l: { destaque?: boolean }): ButtonFill => (D.btnFill !== 'solid' ? D.btnFill : l.destaque === false ? 'soft' : 'solid');
  const boxStyle = (l: { destaque?: boolean }): React.CSSProperties => {
    const fill = fillOf(l);
    const strong = D.btnShadow === 'hard' ? `2px solid ${hardColor}` : undefined;
    const base: React.CSSProperties = { borderRadius: boxRadius, boxShadow: shadow };
    if (fill === 'solid') {
      return { ...base, background: t.buttonBg, color: legibleText(D.btnText, t.buttonBg, t.buttonText), border: strong || '1px solid transparent' };
    }
    if (fill === 'outline') {
      return { ...base, background: 'transparent', color: legibleText(D.btnText, pageBg, t.text), border: D.btnShadow === 'hard' ? `2px solid ${hardColor}` : `2px solid ${t.buttonBg}` };
    }
    if (fill === 'soft') {
      return {
        ...base,
        background: `color-mix(in srgb, ${t.buttonBg} ${Math.round(D.surfaceOpacity * 0.3)}%, transparent)`,
        color: legibleText(D.btnText, pageBg, t.text),
        border: strong || `1px solid ${t.border}`,
      };
    }
    return {
      ...base,
      background: t.light ? `rgba(255,255,255,${(D.surfaceOpacity / 100) * 0.8})` : `rgba(255,255,255,${0.04 + (D.surfaceOpacity / 100) * 0.16})`,
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
      color: legibleText(D.btnText, pageBg, t.text),
      border: strong || `1px solid ${t.border}`,
    };
  };

  const anchor = (l: BioLink & { href: string }) => ({
    href: preview ? undefined : l.href,
    target: '_blank' as const,
    rel: 'noopener noreferrer nofollow',
    onClick: (e: React.MouseEvent) => open(e, l.id),
  });

  /* ── Um item da lista, conforme a organização escolhida ── */
  const renderLink = (l: BioLink & { href: string }) => {
    const style = boxStyle(l);
    const press = 'transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';

    const em = embedOf(l);
    if (em) {
      return <MediaBanner embed={em} title={l.titulo} href={l.href} cover={l.imagem} radius={boxRadius} preview={preview} fontSize={fs} onInteract={() => onLinkClick?.(l.id)} />;
    }

    if (layout.links === 'icons') {
      return (
        <a {...anchor(l)} aria-label={l.titulo} title={l.titulo} className="flex flex-col items-center gap-1.5 transition active:scale-90">
          <LinkIcon link={l} size={64} />
          <span className="max-w-[76px] truncate font-semibold" style={{ color: t.muted, fontSize: fs(11.5) }}>{l.titulo}</span>
        </a>
      );
    }

    if (l.featured && l.imagem) {
      return (
        <a {...anchor(l)} className={`block overflow-hidden ${press}`} style={{ ...style, borderRadius: boxRadius }}>
          <img src={l.imagem} alt="" className="aspect-[16/10] w-full object-cover" loading="lazy" decoding="async" />
          <span className="flex items-center gap-3 px-4 py-3">
            {(l.app || l.icone) && <LinkIcon link={{ app: l.app, icone: l.icone }} size={30} />}
            <span className="min-w-0 flex-1 truncate font-bold" style={{ fontSize: fs(15.5) }}>{l.titulo}</span>
            <ChevronRight size={18} className="shrink-0 opacity-50" aria-hidden="true" />
          </span>
        </a>
      );
    }

    if (layout.links === 'cards') {
      return (
        <a {...anchor(l)} className={`group flex min-h-[68px] w-full items-center gap-3.5 p-3 text-left ${press}`} style={style}>
          <LinkIcon link={l} size={46} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold leading-tight" style={{ fontSize: fs(16) }}>{l.titulo}</span>
            <span className="block truncate opacity-65" style={{ fontSize: fs(12.5) }}>{hostOf(l.href)}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 opacity-50 transition group-hover:translate-x-0.5" aria-hidden="true" />
        </a>
      );
    }

    if (layout.links === 'grid') {
      return (
        <a {...anchor(l)} className={`flex h-full min-h-[116px] w-full flex-col items-center justify-center gap-2.5 px-3 py-4 text-center ${press}`} style={style}>
          <LinkIcon link={l} size={52} />
          <span className="line-clamp-2 w-full break-words font-bold leading-tight" style={{ fontSize: fs(14.5) }}>{l.titulo}</span>
        </a>
      );
    }

    if (layout.links === 'wide') {
      return (
        <a {...anchor(l)} className={`flex min-h-[76px] w-full items-center gap-3 px-4 py-3 ${press}`} style={{ ...style, borderRadius: radius === '9999px' ? '9999px' : boxRadius }}>
          <span className="flex w-12 shrink-0 justify-start"><LinkIcon link={l} size={46} /></span>
          <span className="min-w-0 flex-1 truncate text-center font-extrabold tracking-tight" style={{ fontSize: fs(18) }}>{l.titulo}</span>
          <span aria-hidden="true" className="w-12 shrink-0" />
        </a>
      );
    }

    // list
    return (
      <a {...anchor(l)} className={`relative flex min-h-[56px] w-full items-center gap-3 px-3 py-2 font-semibold ${press}`} style={{ ...style, borderRadius: radius, fontSize: fs(16) }}>
        <LinkIcon link={l} size={38} />
        <span className="min-w-0 flex-1 truncate text-center">{l.titulo}</span>
        <span aria-hidden="true" className="w-[38px] shrink-0" />
      </a>
    );
  };

  /* ── Fileira de ícones (redes do Pro + links marcados "só ícone") ── */
  const iconRow = (socials.length > 0 || iconLinks.length > 0) && (
    <div className="flex flex-wrap items-center justify-center gap-3">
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
      {iconLinks.map(l => (
        <a key={l.id} {...anchor(l)} aria-label={l.titulo} title={l.titulo} className="transition active:scale-90">
          <LinkIcon link={l} size={44} />
        </a>
      ))}
    </div>
  );

  /* ── Apps secundários: azulejos compactos com rótulo, no estilo das redes do Linktree ── */
  const secondaryBlock = secondaryLinks.length > 0 && (
    <section aria-label={secondary.title || 'Mais apps'}>
      {secondary.title && (
        <h2 className="mb-3 font-bold uppercase tracking-[0.14em]" style={{ color: t.muted, fontSize: fs(11.5), textAlign: titleAlign }}>{secondary.title}</h2>
      )}
      <ul className="flex flex-wrap items-start justify-center gap-x-4 gap-y-4">
        {secondaryLinks.map(l => embedOf(l) ? <li key={l.id} className="w-full">{renderLink(l)}</li> : (
          <li key={l.id}>
            <a {...anchor(l)} aria-label={l.titulo} title={l.titulo} className="flex w-[72px] flex-col items-center gap-1.5 transition active:scale-90">
              <LinkIcon link={l} size={52} />
              <span className="w-full truncate text-center font-semibold" style={{ color: t.muted, fontSize: fs(11.5) }}>{l.titulo}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );

  const isGrid = layout.links === 'grid';
  const isIcons = layout.links === 'icons';

  const linksBlock = (
    <>
        {links.length === 0 && preview && (
          <div className="mt-7 w-full rounded-2xl border border-dashed px-4 py-5 text-center text-sm" style={{ borderColor: t.border, color: t.muted }}>
            Seus apps e links aparecem aqui
          </div>
        )}

        {links.length > 0 && (isIcons ? (
          <ul className="mt-7 flex w-full flex-wrap items-start justify-center" style={{ gap: gap + 4 }}>
            {links.map(l => <li key={l.id} className={embedOf(l) ? 'w-full' : undefined}>{renderLink(l)}</li>)}
          </ul>
        ) : (
          <ul className="mt-7 grid w-full" style={{ gap, gridTemplateColumns: isGrid ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)' }}>
            {links.map(l => (
              <li key={l.id} className={`min-w-0 ${isGrid && ((l.featured && l.imagem) || embedOf(l)) ? 'col-span-2' : ''}`}>{renderLink(l)}</li>
            ))}
          </ul>
        ))}
    </>
  );
  // Aba Shop do link na bio: vitrine em grade (2 por linha, foto grande em cima), como a do Linktree.
  const shopBlock = (
    <ul className="grid w-full grid-cols-2 pt-5" style={{ gap: Math.max(gap, 12) }}>
      {shopLinks.map(l => {
        const host = (() => { try { return new URL(l.href).hostname.replace(/^www\./, ''); } catch { return ''; } })();
        return (
          <li key={l.id} className="min-w-0">
            <a
              href={preview ? undefined : l.href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              onClick={e => { if (preview) { e.preventDefault(); return; } onLinkClick?.(l.id); }}
              className="group flex h-full flex-col overflow-hidden text-left transition active:scale-[0.97]"
              style={{ borderRadius: 24, background: t.surface, border: `1px solid ${t.border}`, color: t.text }}
            >
              <span className="relative block aspect-[4/5] w-full overflow-hidden" style={{ background: t.light ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)' }}>
                {l.imagem ? (
                  <img src={l.imagem} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center"><LinkIcon link={l} size={40} /></span>
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 p-3">
                <span className="line-clamp-2 font-semibold leading-tight" style={{ fontSize: fs(14) }}>{l.titulo}</span>
                {host && <span className="truncate" style={{ color: t.muted, fontSize: fs(11.5) }}>{host}</span>}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div
      className={`relative isolate flex w-full flex-col ${preview ? 'min-h-[640px]' : 'min-h-[100dvh]'}`}
      style={{ background: t.background, color: t.text, fontFamily: bodyFont, ['--ts' as string]: scale } as React.CSSProperties}
    >
      {/* Imagem de fundo + escurecimento/clareamento (transparência ajustável) */}
      {D.bgImage && (
        <>
          <div
            aria-hidden="true"
            className={`${preview ? 'absolute' : 'fixed'} inset-0 -z-10 bg-cover bg-center`}
            style={{ backgroundImage: `url("${D.bgImage}")`, filter: D.bgBlur ? `blur(${D.bgBlur}px)` : undefined, transform: D.bgBlur ? 'scale(1.08)' : undefined }}
          />
          <div
            aria-hidden="true"
            className={`${preview ? 'absolute' : 'fixed'} inset-0 -z-10`}
            style={{ background: D.bgTone === 'light' ? `rgba(255,255,255,${D.bgDim / 100})` : `rgba(0,0,0,${D.bgDim / 100})` }}
          />
        </>
      )}

      {/* Computador: capa desfocada preenche as laterais e o perfil vira uma coluna de celular */}
      {!preview && coverHasImage && !D.bgImage && (
        <div aria-hidden="true" className="fixed inset-0 -z-10 hidden overflow-hidden lg:block">
          <div className="absolute" style={{ inset: '-10%', backgroundImage: `url("${data.capa}")`, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'blur(40px) saturate(1.15)' }} />
          <div className="absolute inset-0 bg-black/35" />
        </div>
      )}

      <div
        className={preview ? 'relative flex flex-1 flex-col' : 'relative mx-auto flex w-full flex-1 flex-col lg:my-8 lg:min-h-[calc(100dvh-4rem)] lg:max-w-[480px] lg:overflow-hidden lg:rounded-[36px] lg:shadow-2xl lg:shadow-black/40'}
        style={{ background: D.bgImage ? undefined : t.background }}
      >
      {/* Topo: ícone AirNext (esquerda) e compartilhar (direita), quase transparentes */}
      <div className="absolute inset-x-0 top-0 z-30 flex items-start justify-between px-4 pt-[calc(env(safe-area-inset-top,0px)+16px)]">
        <AirNextTopButton href={AIRNEXT_BRAND_URL} preview={preview} />
        <ShareSheet
          tone="light"
          url={shareUrl || (typeof window !== 'undefined' ? window.location.href.split('#')[0] : '')}
          title={name}
          subtitle={D.showCargo ? data.cargo?.trim() || undefined : undefined}
          text={`${data.nome?.trim() ? `${data.nome.trim()} · ` : ''}Página oficial. Acesse minhas informações:`}
          photo={data.foto || undefined}
          accent={t.accent}
          verified={verified}
          disabled={preview}
          onAction={a => onLinkClick?.(a)}
          cta={showBrand ? { label: `Junte-se a ${name}`, hint: 'Crie seu link na bio grátis, com NFC e QR Code.', href: AIRNEXT_BRAND_URL } : undefined}
        />
      </div>

      {/* Capa: some em degradê para o fundo, sem linha de corte entre a imagem e a seção de baixo */}
      {hasCover && (
        <div
          className="relative h-[calc(18rem+var(--ct,0px))] w-full shrink-0 overflow-hidden sm:h-[calc(20rem+var(--ct,0px))]"
          style={{ ['--ct' as any]: `${D.coverTop > 0 ? D.coverTop : 0}px`, ...(D.coverH > 0 ? { height: D.coverH + (D.coverTop > 0 ? D.coverTop : 0) } : {}) }}
        >
          <div className="absolute inset-0" style={coverMaskStyle({ ...D, coverTopBlend: 0 })}>
            {data.capa ? (
              <img src={data.capa} alt="" className="h-full w-full object-cover" style={{ objectPosition: coverObjectPosition(D, '50% 0%') }} loading="eager" decoding="async" />
            ) : (
              <div aria-hidden="true" className="h-full w-full" style={{ background: `linear-gradient(135deg, ${t.accent}, ${t.buttonBg})`, opacity: 0.85 }} />
            )}
          </div>
        </div>
      )}

      <main className={`relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center px-5 pb-6 ${hasCover ? (D.showPhoto ? '-mt-20' : '-mt-12') : 'pt-16'}`}>
        {/* Foto */}
        {D.showPhoto && (
          <div className="relative">
          <div
            className="flex items-center justify-center overflow-hidden shadow-xl"
            style={{
              width: photoPx, height: photoPx,
              borderRadius: PHOTO_RADIUS[layout.photo],
              border: D.photoBorder ? `4px solid ${t.light ? '#ffffff' : 'rgba(255,255,255,0.9)'}` : undefined,
              background: t.surface,
            }}
          >
            {data.foto ? (
              <img src={data.foto} alt={D.nameImage ? name : ''} className="h-full w-full object-cover" decoding="async" />
            ) : (
              <User size={Math.round(photoPx * 0.4)} style={{ color: t.muted }} aria-hidden="true" />
            )}
          </div>
          {badgeOnPhoto && (
            <span
              className="absolute bottom-0.5 right-0.5 flex translate-x-[22%] translate-y-[10%] items-center justify-center rounded-full"
              style={{ padding: 2.5, backgroundColor: t.light ? '#ffffff' : '#0a0a0c', boxShadow: '0 2px 8px rgba(0,0,0,0.35)' }}
            >
              <VerifiedBadge size={26} />
            </span>
          )}
          </div>
        )}

        {/* Nome: texto ou logo */}
        {D.nameImage ? (
          <h1 className={D.showPhoto ? 'mt-4' : 'mt-2'}>
            <img src={D.nameImage} alt={name} style={{ height: D.nameImageSize, maxWidth: '100%' }} className="mx-auto w-auto object-contain" decoding="async" />
            {badgeAtName && <VerifiedBadge size={Math.max(22, Math.min(34, Math.round(D.nameImageSize * 0.34)))} className="ml-2 inline-block align-middle" />}
          </h1>
        ) : (
          <h1
            className={`${D.showPhoto ? 'mt-4' : 'mt-2'} text-center leading-tight tracking-tight`}
            style={{ fontSize: fs(26), fontWeight: titleWeight, fontFamily: titleFont }}
          >
            {name}
            {badgeAtName && <VerifiedBadge size={24} className="ml-2 inline-block align-[-0.12em]" />}
          </h1>
        )}
        {verified && !iconOnly && <div className="mt-2.5 flex justify-center"><VerifiedPill light={t.light} /></div>}
        {D.showCargo && data.cargo?.trim() && (
          <p
            className={`mt-1 text-center font-semibold ${D.upperCargo ? 'uppercase tracking-wide' : ''}`}
            style={{ color: t.muted, fontSize: fs(14), fontFamily: titleFont }}
          >
            {data.cargo}
          </p>
        )}
        {data.bio?.trim() && (
          <p className="mt-2 max-w-sm whitespace-pre-line text-center leading-relaxed" style={{ color: t.muted, fontSize: fs(15) }}>{data.bio}</p>
        )}

        {D.socials === 'top' && iconRow && <div className="mt-5 w-full">{iconRow}</div>}

        {hours.enabled && <div className="mt-6 w-full"><HoursCard hours={hours} theme={t} radius={boxRadius} fontSize={fs} /></div>}

        {secondary.pos === 'top' && secondaryBlock && <div className="mt-6 w-full">{secondaryBlock}</div>}

        {/* Links e apps (e, se houver, a aba Shop) */}
        {shopLinks.length > 0 ? (
          <div className="w-full">
            <ProfileTabs
              light={t.light}
              accent={t.buttonBg}
              homeLabel={(data.__layout?.tabs?.home || '').trim().slice(0, 14) || 'Links'}
              shopLabel={(data.__layout?.tabs?.shop || '').trim().slice(0, 14) || 'Shop'}
              shopCount={shopLinks.length}
              initial={data.__layout?.tabs?.first === 'shop' ? 'shop' : 'home'}
              home={linksBlock}
              shop={shopBlock}
            />
          </div>
        ) : linksBlock}

        {secondary.pos === 'bottom' && secondaryBlock && <div className="mt-9 w-full">{secondaryBlock}</div>}

        {D.socials === 'bottom' && iconRow && <div className="mt-8 w-full">{iconRow}</div>}
      </main>

      {/* Selo verificado no rodapé (opcional — Editor → Foto do perfil). Só em conta verificada. */}
      {verified && D.verifiedFooter && (
        <div className="relative z-10 flex justify-center px-5 pt-2">
          {onAbout ? (
            <button type="button" onClick={onAbout} className="inline-flex items-center gap-1.5 text-[12px] font-semibold hover:underline" style={{ color: t.muted }} title="Conta verificada pela equipe AirNext">
              <VerifiedBadge size={16} /> Perfil verificado
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: t.muted }}>
              <VerifiedBadge size={16} /> Perfil verificado
            </span>
          )}
        </div>
      )}

      {/* Rodapé da marca (fixo no plano grátis) */}
      {showBrand ? (
        <footer className="relative z-10 px-5 pb-10 pt-6">
          <div className="mx-auto flex w-fit max-w-full flex-col items-center gap-5">
            <a
              href={preview ? undefined : AIRNEXT_BRAND_URL}
              target="_blank"
              rel="noopener"
              onClick={e => { if (preview) e.preventDefault(); }}
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full px-6 font-bold shadow-lg transition active:scale-95"
              style={{
                background: t.light ? '#ffffff' : 'rgba(255,255,255,0.94)',
                color: '#111827',
                fontSize: fs(15),
                boxShadow: '0 10px 28px -12px rgba(0,0,0,0.55)',
              }}
            >
              <BrandLogo size="xs" className="[&>img]:!h-5" />
              Crie seu link na bio grátis
            </a>
            <nav aria-label="Informações da AirNext" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] font-medium" style={{ color: t.muted }}>
              <a href={preview ? undefined : AIRNEXT_BRAND_URL} target="_blank" rel="noopener" onClick={e => { if (preview) e.preventDefault(); }} className="hover:underline">Sobre a AirNext</a>
              <span aria-hidden="true">•</span>
              <a href={preview ? undefined : AIRNEXT_STORE_URL} target="_blank" rel="noopener" onClick={e => { if (preview) e.preventDefault(); }} className="hover:underline">Explorar</a>
              <span aria-hidden="true">•</span>
              <a href={preview ? undefined : AIRNEXT_PRIVACY_URL} target="_blank" rel="noopener" onClick={e => { if (preview) e.preventDefault(); }} className="hover:underline">Privacidade</a>
              <span aria-hidden="true">•</span>
              <button type="button" onClick={() => { if (!preview) window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT)); }} className="hover:underline">Cookies</button>
              <span aria-hidden="true">•</span>
              {onAbout && (<><button type="button" onClick={onAbout} className="hover:underline">Sobre esta conta</button><span aria-hidden="true">•</span></>)}
              {onReport && (<><button type="button" onClick={onReport} className="hover:underline">Denunciar perfil</button><span aria-hidden="true">•</span></>)}
              <a
                href={preview ? undefined : AIRNEXT_INSTAGRAM_URL}
                target="_blank"
                rel="noopener"
                onClick={e => { if (preview) e.preventDefault(); }}
                aria-label={`Instagram da AirNext ${AIRNEXT_INSTAGRAM_HANDLE}`}
                className="inline-flex items-center gap-1 hover:underline"
              >
                <BrandGlyph id="instagram" size={12} /> {AIRNEXT_INSTAGRAM_HANDLE}
              </a>
            </nav>
          </div>
        </footer>
      ) : (onReport || onAbout) ? (
        <footer className="relative z-10 px-5 pb-8 pt-6">
          <nav aria-label="Informações do perfil" className="flex items-center justify-center gap-x-2 text-[12px] font-medium" style={{ color: t.muted }}>
            {onAbout && (<><button type="button" onClick={onAbout} className="hover:underline">Sobre esta conta</button><span aria-hidden="true">•</span></>)}
            {onReport && (<><button type="button" onClick={onReport} className="hover:underline">Denunciar perfil</button><span aria-hidden="true">•</span></>)}
            <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))} className="hover:underline">Cookies</button>
          </nav>
        </footer>
      ) : <div className="pb-8" />}
      </div>

      {!preview && <DesktopQr url={shareUrl} />}
    </div>
  );
}
