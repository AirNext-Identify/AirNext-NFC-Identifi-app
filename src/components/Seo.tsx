import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  SITE_NAME,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SEO_HOME_TITLE,
  DEFAULT_OG_IMAGE,
  TWITTER_HANDLE,
  absoluteUrl,
  fullTitle,
  type SeoProps,
} from '../config/seo';
import { SITE_SHARE } from '../config/shareText';
import { buildOrganizationJsonLd } from '../config/organization';
import {
  buildFaqPageJsonLd,
  buildHowToJsonLd,
  buildProductJsonLd,
  buildSpeakableJsonLd,
} from '../config/aiContent';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string) {
  if (typeof document === 'undefined') return;
  document.head.querySelectorAll(`meta[${attr}="${key}"]`).forEach((el) => el.remove());
}

function removeById(id: string) {
  if (typeof document === 'undefined') return;
  document.getElementById(id)?.remove();
}

function upsertLink(rel: string, href: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(id: string, data: object) {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(id) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = id;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

/**
 * Atualiza title, description, Open Graph, Twitter Card e JSON-LD.
 * Coloque em cada página relevante (ou use SeoManager global + overrides).
 */
export function Seo({
  title,
  description = SITE_DESCRIPTION,
  path,
  image = DEFAULT_OG_IMAGE,
  type = 'website',
  noIndex = false,
  keywords = SITE_KEYWORDS,
  brandless = false,
  siteName,
  jsonLd,
}: SeoProps) {
  const location = useLocation();
  // Sem barra final: /produto/pro e /produto/pro/ têm o mesmo canonical.
  const pagePath = (path ?? location.pathname).replace(/\/+$/, '') || '/';
  const ldKey = jsonLd ? JSON.stringify(jsonLd) : '';
  const url = absoluteUrl(pagePath);
  const pageTitle = brandless && title ? title : fullTitle(title);

  useEffect(() => {
    document.title = pageTitle;

    // Perfil público: identidade do próprio perfil, sem nada da AirNext na prévia.
    if (brandless) {
      const hasImage = !!image && image !== DEFAULT_OG_IMAGE;
      upsertMeta('name', 'description', description);
      removeMeta('name', 'keywords');
      upsertMeta('name', 'author', siteName || pageTitle);
      upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
      upsertMeta('name', 'googlebot', noIndex ? 'noindex, nofollow' : 'index, follow');

      upsertMeta('property', 'og:site_name', siteName || pageTitle);
      upsertMeta('property', 'og:locale', 'pt_BR');
      upsertMeta('property', 'og:type', 'profile');
      upsertMeta('property', 'og:title', pageTitle);
      upsertMeta('property', 'og:description', description);
      upsertMeta('property', 'og:url', url);
      upsertMeta('name', 'twitter:card', 'summary');
      upsertMeta('name', 'twitter:title', pageTitle);
      upsertMeta('name', 'twitter:description', description);
      removeMeta('name', 'twitter:site');
      if (hasImage) {
        upsertMeta('property', 'og:image', image!);
        upsertMeta('property', 'og:image:alt', pageTitle);
        upsertMeta('name', 'twitter:image', image!);
      } else {
        removeMeta('property', 'og:image');
        removeMeta('property', 'og:image:width');
        removeMeta('property', 'og:image:height');
        removeMeta('property', 'og:image:alt');
        removeMeta('name', 'twitter:image');
      }
      // Remove as dimensões fixas da imagem do site (a foto do perfil tem tamanho próprio).
      removeMeta('property', 'og:image:width');
      removeMeta('property', 'og:image:height');
      ['airnext-ld-org', 'airnext-ld-website', 'airnext-ld-faq', 'airnext-ld-howto', 'airnext-ld-product', 'airnext-ld-speakable', 'airnext-ld-page-0', 'airnext-ld-page-1'].forEach(removeById);
      upsertLink('canonical', url);
      return undefined;
    }

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', keywords);
    upsertMeta('name', 'author', SITE_NAME);
    upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    upsertMeta('name', 'googlebot', noIndex ? 'noindex, nofollow' : 'index, follow');
    upsertMeta('name', 'theme-color', '#05070f');
    upsertMeta('name', 'color-scheme', 'dark light');

    // Open Graph — preview ao compartilhar (WhatsApp, LinkedIn, Facebook…)
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:locale', 'pt_BR');
    upsertMeta('property', 'og:type', type === 'profile' ? 'profile' : 'website');
    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:image', image);
    upsertMeta('property', 'og:image:width', '1200');
    upsertMeta('property', 'og:image:height', '630');
    upsertMeta('property', 'og:image:alt', pageTitle);

    // Twitter / X Card
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', pageTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', image);
    if (TWITTER_HANDLE) upsertMeta('name', 'twitter:site', TWITTER_HANDLE);

    upsertLink('canonical', url);

    upsertJsonLd('airnext-ld-org', buildOrganizationJsonLd());

    upsertJsonLd('airnext-ld-website', {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: absoluteUrl('/'),
      description: SITE_DESCRIPTION,
      inLanguage: 'pt-BR',
    });

    // Schemas para AI Overviews / AI Mode (FAQ, HowTo, Product, Speakable)
    const isHome = pagePath === '/' || pagePath === '';
    if (isHome) {
      upsertJsonLd('airnext-ld-faq', buildFaqPageJsonLd());
      upsertJsonLd('airnext-ld-howto', buildHowToJsonLd());
      upsertJsonLd('airnext-ld-product', buildProductJsonLd());
      upsertJsonLd('airnext-ld-speakable', buildSpeakableJsonLd());
    } else {
      // O JSON-LD da home (FAQ, HowTo, SoftwareApplication) não pode "vazar" para outras rotas na navegação SPA.
      ['airnext-ld-faq', 'airnext-ld-howto', 'airnext-ld-product', 'airnext-ld-speakable'].forEach(removeById);
    }

    // JSON-LD próprio da página (ex.: Product + BreadcrumbList nas páginas de produto).
    const list = ldKey ? (Array.isArray(JSON.parse(ldKey)) ? (JSON.parse(ldKey) as object[]) : [JSON.parse(ldKey) as object]) : [];
    list.slice(0, 2).forEach((obj, i) => upsertJsonLd(`airnext-ld-page-${i}`, obj));
    return () => ['airnext-ld-page-0', 'airnext-ld-page-1'].forEach(removeById);
  }, [pageTitle, description, url, image, type, noIndex, keywords, pagePath, brandless, siteName, ldKey]);

  return null;
}

/**
 * Preferências do visitante: idioma, tema e locale do sistema.
 * Aplicadas no primeiro acesso e persistidas.
 */
const PREFS_KEY = 'airnext:visitor_prefs';

export type VisitorPrefs = {
  lang: string;
  colorScheme: 'dark' | 'light' | 'system';
  reducedMotion: boolean;
  timezone?: string;
  updatedAt: number;
};

export function readVisitorPrefs(): VisitorPrefs | null {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? (JSON.parse(raw) as VisitorPrefs) : null;
  } catch {
    return null;
  }
}

export function detectSystemPrefs(): Omit<VisitorPrefs, 'updatedAt'> {
  const lang =
    (typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'pt-BR';
  let colorScheme: 'dark' | 'light' | 'system' = 'system';
  if (typeof window !== 'undefined' && window.matchMedia) {
    colorScheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  const reducedMotion =
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let timezone: string | undefined;
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    /* ignore */
  }
  return { lang, colorScheme, reducedMotion, timezone };
}

export function applyVisitorPrefs() {
  if (typeof document === 'undefined') return;
  let prefs = readVisitorPrefs();
  if (!prefs) {
    const detected = detectSystemPrefs();
    prefs = { ...detected, updatedAt: Date.now() };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
  }

  document.documentElement.lang = prefs.lang.startsWith('pt') ? 'pt-BR' : prefs.lang.split('-')[0] || 'pt-BR';
  document.documentElement.setAttribute('data-color-scheme', prefs.colorScheme);
  if (prefs.reducedMotion) {
    document.documentElement.setAttribute('data-reduced-motion', 'true');
  } else {
    document.documentElement.removeAttribute('data-reduced-motion');
  }

  // Meta de idioma / conteúdo preferido (sinais de relevância local)
  upsertMeta('name', 'language', document.documentElement.lang);
  // content-language
  let cl = document.head.querySelector('meta[http-equiv="content-language"]') as HTMLMetaElement | null;
  if (!cl) {
    cl = document.createElement('meta');
    cl.setAttribute('http-equiv', 'content-language');
    document.head.appendChild(cl);
  }
  cl.setAttribute('content', document.documentElement.lang);
}

/** Manager global: SEO padrão da rota + preferências do sistema no boot. */
export function SeoManager() {
  const location = useLocation();

  useEffect(() => {
    applyVisitorPrefs();
  }, []);

  // SEO padrão por rota (páginas específicas podem sobrescrever com <Seo />)
  // Perfis públicos (/u/:slug e /p/:slug) definem a própria prévia em <Seo brandless />.
  if (location.pathname.startsWith('/u/') || location.pathname.startsWith('/p/')) return null;
  const routeSeo = routeDefaults(location.pathname);

  return <Seo {...routeSeo} path={location.pathname} />;
}

/** "/sobre" casa com "/sobre" e "/sobre/x", mas não com "/sobre-nada" (startsWith puro casava). */
const isRoute = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

function routeDefaults(pathname: string): SeoProps {
  if (pathname === '/' || pathname === '') {
    return {
      title: SEO_HOME_TITLE,
      description: SITE_DESCRIPTION,
    };
  }

  // Telas que dependem de conta, de link de e-mail ou de leitura de placa: nunca devem aparecer no Google.
  // (Antes só login, register, ativar, dashboard, admin e onboarding tinham noindex; as demais caíam no padrão "index".)
  if (isRoute(pathname, '/login')) {
    return { title: 'Entrar', description: 'Acesse sua conta AirNext.', noIndex: true };
  }
  if (isRoute(pathname, '/register')) {
    return { title: 'Criar conta', description: 'Cadastre-se na AirNext e ative seu perfil digital NFC.', noIndex: true };
  }
  if (isRoute(pathname, '/recuperar-senha') || isRoute(pathname, '/redefinir-senha')) {
    return { title: 'Recuperar senha', description: 'Redefina a senha da sua conta AirNext.', noIndex: true };
  }
  if (isRoute(pathname, '/confirmado') || isRoute(pathname, '/comecar')) {
    return { title: 'Começar', description: 'Monte seu perfil digital AirNext.', noIndex: true };
  }
  if (isRoute(pathname, '/ativar') || isRoute(pathname, '/a') || isRoute(pathname, '/n')) {
    return { title: 'Ativar produto', description: 'Ative seu cartão, tag ou pulseira AirNext.', noIndex: true };
  }
  if (
    isRoute(pathname, '/dashboard') || isRoute(pathname, '/admin') || isRoute(pathname, '/admin-legacy') ||
    isRoute(pathname, '/onboarding') || isRoute(pathname, '/painel-imagens')
  ) {
    return { title: 'Painel', noIndex: true };
  }

  // Páginas públicas (mesmos títulos e descrições que o prerender grava em dist/_seo/).
  if (pathname === '/loja') {
    return { title: 'Loja NFC: Placa de Avaliação Google, Cartão e Tag Pet', description: 'Compre placa de avaliação NFC Google, cartão de visita NFC, tag pet e pulseiras NFC. Pix ou cartão, frete grátis acima de R$150 e 1º mês do link na bio Pro grátis.' };
  }
  if (isRoute(pathname, '/o-que-e-nfc')) {
    return { title: 'O que é NFC? Como funciona e para que serve', description: 'Entenda o que é NFC, como funciona no celular e como usar cartões, placas e tags NFC com QR Code para compartilhar contatos, Pix, Wi-Fi, Instagram e avaliações no Google.' };
  }
  if (isRoute(pathname, '/suporte')) {
    return { title: 'Suporte e tutoriais', description: 'Vídeos tutoriais AirNext: ativar produto, NFC, personalizar perfil, pet, TEA e privacidade.' };
  }
  if (isRoute(pathname, '/sobre')) {
    return { title: 'Sobre a AirNext', description: 'Conheça a AirNext: cartões, tags e pulseiras NFC com perfil digital, QR Code de reserva e privacidade conforme a LGPD.' };
  }
  if (isRoute(pathname, '/contato')) {
    return { title: 'Contato', description: 'Fale com a AirNext por WhatsApp, e-mail ou telefone: vendas, suporte técnico e privacidade.' };
  }
  if (isRoute(pathname, '/politica-de-trocas-e-entregas')) {
    return { title: 'Entrega, trocas e devoluções', description: 'Frete grátis a partir de R$ 150, entrega em 3 a 10 dias úteis e 7 dias para desistir da compra. Veja a política da AirNext.' };
  }
  if (isRoute(pathname, '/politica-de-privacidade')) {
    return { title: 'Política de Privacidade', description: 'Como a AirNext trata e protege seus dados pessoais (LGPD).' };
  }
  if (isRoute(pathname, '/termos-de-uso')) {
    return { title: 'Termos de Uso', description: 'Condições de uso da plataforma e dos produtos AirNext.' };
  }
  if (isRoute(pathname, '/politica-de-cookies')) {
    return { title: 'Política de Cookies', description: 'Transparência sobre cookies e tecnologias semelhantes na AirNext.' };
  }
  // Perfis públicos (/u/ e /p/) nem chegam aqui: o SeoManager devolve null e o próprio perfil monta o <Seo brandless />.
  return { title: SITE_NAME, description: SITE_DESCRIPTION };
}
