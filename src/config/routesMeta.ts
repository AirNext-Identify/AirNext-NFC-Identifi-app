/**
 * Meta tags padrão por rota — título, descrição, imagem e indexação.
 * Páginas específicas (ex.: PublicProfile) sobrescrevem via <Seo />.
 */

import { DEFAULT_OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SEO_HOME_TITLE, type SeoProps } from './seo';

export type RouteMeta = SeoProps & { match: RegExp | string };

export const ROUTES_META: RouteMeta[] = [
  {
    match: /^\/$/,
    title: SEO_HOME_TITLE,
    description: SITE_DESCRIPTION,
    image: DEFAULT_OG_IMAGE,
    type: 'website',
  },
  {
    match: /^\/loja\/?$/,
    title: 'Loja NFC: Placa de Avaliação Google, Cartão e Tag Pet | AirNext',
    description:
      'Compre placa de avaliação NFC Google, cartão de visita NFC, tag pet e pulseiras NFC. Pix ou cartão em até 12x, frete grátis acima de R$150 e 1º mês do link na bio Pro grátis.',
    image: DEFAULT_OG_IMAGE,
  },
  {
    match: /^\/loja\/[^/]+\/?$/,
    title: 'Produto AirNext — comprar na loja',
    description:
      'Veja fotos, formatos e preço e compre o seu AirNext com Pix ou cartão em até 12x. Perfil digital NFC, sem app, com 1º mês do link na bio Pro grátis.',
    image: DEFAULT_OG_IMAGE,
  },
  {
    match: /^\/produto\/[^/]+\/?$/,
    title: 'Conheça o produto AirNext',
    description:
      'Saiba como funciona, para quem é e o que vem em cada produto AirNext: cartões, tags e pulseiras NFC com perfil digital.',
    image: DEFAULT_OG_IMAGE,
  },
  {
    match: /^\/suporte\/?$/,
    title: 'Suporte e tutoriais',
    description:
      'Vídeos tutoriais AirNext: como ativar o produto, usar NFC e QR Code, personalizar o perfil, pet, TEA e privacidade.',
    image: DEFAULT_OG_IMAGE,
  },
  {
    match: /^\/sobre\/?$/,
    title: 'Sobre a AirNext | Perfil digital para pessoas, negócios e pets',
    description:
      'A AirNext une todas as suas informações em uma só página e as leva a qualquer lugar: link, QR Code, cartões, tags, pulseiras e suportes.',
  },
  {
    match: /^\/contato\/?$/,
    title: 'Contato',
    description: 'Fale com a AirNext por WhatsApp, e-mail ou telefone: vendas, suporte técnico e privacidade.',
  },
  {
    match: /^\/politica-de-privacidade\/?$/,
    title: 'Política de Privacidade',
    description:
      'Como a AirNext coleta, usa e protege seus dados pessoais, em conformidade com a LGPD.',
  },
  {
    match: /^\/termos-de-uso\/?$/,
    title: 'Termos de Uso',
    description: 'Condições de uso da plataforma AirNext, produtos NFC e perfis digitais.',
  },
  {
    match: /^\/politica-de-cookies\/?$/,
    title: 'Política de Cookies',
    description: 'Transparência sobre cookies e tecnologias semelhantes utilizados na AirNext.',
  },
  {
    match: /^\/u\/[^/]+\/?$/,
    title: `Perfil · ${SITE_NAME}`,
    description: 'Perfil digital AirNext — contatos e informações em um toque.',
    type: 'profile',
  },
  {
    match: /^\/p\/[^/]+\/?$/,
    title: `Perfil · ${SITE_NAME}`,
    description: 'Perfil digital AirNext — contatos e informações em um toque.',
    type: 'profile',
  },
  {
    match: /^\/login\/?$/,
    title: 'Entrar',
    description: 'Acesse sua conta AirNext.',
    noIndex: true,
  },
  {
    match: /^\/register\/?$/,
    title: 'Criar conta',
    description: 'Cadastre-se na AirNext e ative seu perfil digital NFC.',
    noIndex: true,
  },
  {
    match: /^\/ativar/,
    title: 'Ativar produto',
    description: 'Ative seu cartão, tag ou pulseira AirNext.',
    noIndex: true,
  },
  {
    match: /^\/onboarding/,
    title: 'Onboarding',
    description: 'Configure sua conta AirNext.',
    noIndex: true,
  },
  {
    match: /^\/dashboard/,
    title: 'Painel',
    description: 'Painel do usuário AirNext.',
    noIndex: true,
  },
  {
    match: /^\/admin/,
    title: 'Admin',
    description: 'Painel administrativo AirNext.',
    noIndex: true,
  },
  {
    match: /^\/painel-imagens/,
    title: 'Imagens do site',
    noIndex: true,
  },
];

export function metaForPath(pathname: string): SeoProps {
  const path = pathname.split('?')[0] || '/';
  for (const route of ROUTES_META) {
    const ok =
      typeof route.match === 'string' ? path === route.match : route.match.test(path);
    if (ok) {
      const { match: _m, ...meta } = route;
      return {
        description: SITE_DESCRIPTION,
        image: DEFAULT_OG_IMAGE,
        type: 'website',
        noIndex: false,
        ...meta,
      };
    }
  }
  return {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    image: DEFAULT_OG_IMAGE,
    type: 'website',
  };
}
