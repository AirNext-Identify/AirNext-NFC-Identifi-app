import { supabase } from './supabase';
import { getSegment, getSegmentDisplayName } from '../config/businessSegments';
import { isLinkBio, isProBio } from './freeBio';
import { readActiveLogo } from './logoAvatar';

/**
 * "Sobre esta conta": só informações JÁ públicas no perfil + a data de cadastro do titular.
 * Nunca inclui e-mail, telefone pessoal, CPF/CNPJ de verificação, documentos ou user_id.
 */

export interface AboutRow { id: string; label: string; value: string; hint?: string }
export interface AboutInfo {
  name: string;
  subtitle: string;
  photo?: string;
  /** true = a imagem é um logo (mostrar inteiro, sem cortar). */
  photoIsLogo?: boolean;
  verified: boolean;
  verifiedAt?: string | null;
  memberSince?: string | null;
  rows: AboutRow[];
  channels: string[];
}

const CATEGORY_LABEL: Record<string, string> = {
  PERSONAL: 'Pessoal', BUSINESS: 'Empresarial', PET: 'Pet', KIDS: 'Kids', SENIOR: 'Sênior', TEA: 'TEA',
};
const PRODUCT_LABEL: Record<string, string> = {
  CARTAO: 'Cartão NFC', PULSEIRA: 'Pulseira NFC', CHAVEIRO: 'Chaveiro NFC', PLAQUINHA_PET: 'Plaquinha Pet', ETIQUETA: 'Etiqueta NFC',
};
/** Redes/contatos que viram "canais vinculados" (só o nome, sem o endereço). */
const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', threads: 'Threads', twitter: 'X',
  youtube: 'YouTube', linkedin: 'LinkedIn', telegram: 'Telegram', discord: 'Discord', pinterest: 'Pinterest', github: 'GitHub',
  spotify: 'Spotify', twitch: 'Twitch', snapchat: 'Snapchat', site: 'Site', email: 'E-mail', telefone: 'Telefone', googlemaps: 'Google Maps',
};

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "novembro de 2020" (fuso local; datas inválidas viram vazio). */
export function monthYear(iso?: string | null): string {
  if (!iso) return '';
  const t = new Date(iso);
  if (isNaN(t.getTime())) return '';
  return `${MONTHS[t.getMonth()]} de ${t.getFullYear()}`;
}

/** "há 6 anos", "há 3 meses", "há poucos dias" — só para dar contexto à data. */
export function timeAgo(iso?: string | null, now = Date.now()): string {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (isNaN(t)) return '';
  const days = Math.floor((now - t) / 86400000);
  if (days < 0) return '';
  if (days < 30) return 'há poucos dias';
  const months = Math.floor(days / 30.44);
  if (months < 12) return `há ${months} ${months === 1 ? 'mês' : 'meses'}`;
  const years = Math.floor(months / 12);
  return `há ${years} ${years === 1 ? 'ano' : 'anos'}`;
}

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

export function buildAboutInfo(product: any, memberSince?: string | null): AboutInfo {
  const d: Record<string, any> = product?.profileData || {};
  const hidden: string[] = Array.isArray(d.__hiddenFields) ? d.__hiddenFields : [];
  const vis = (k: string): string => (d[k] && !hidden.includes(k) ? String(d[k]).trim() : '');
  const linkBio = isLinkBio(product) && !(isProBio(product) && d.__fullProfile === true);
  const cat: string = product?.category || 'PERSONAL';
  const isBusiness = cat === 'BUSINESS' && !linkBio;

  const name = vis('nomeEmpresa') || vis('nome') || 'Perfil AirNext';
  const typeLabel = linkBio ? 'Link na bio' : CATEGORY_LABEL[cat] || cap(cat.toLowerCase());
  const segment = isBusiness ? getSegmentDisplayName(getSegment(d.__segment), d.__segmentOutro) : '';

  const rows: AboutRow[] = [];
  rows.push({ id: 'type', label: 'Tipo de perfil', value: segment ? `${typeLabel} · ${segment}` : typeLabel });
  if (!linkBio && product?.productType && PRODUCT_LABEL[product.productType]) {
    rows.push({ id: 'product', label: 'Produto', value: PRODUCT_LABEL[product.productType], hint: monthYear(product.activatedAt) ? `Ativo desde ${monthYear(product.activatedAt)}` : undefined });
  }
  if (isBusiness) {
    const razao = vis('razaoSocial');
    const cnpj = vis('cnpj');
    const founded = vis('dataFundacao');
    const address = vis('endereco');
    if (razao) rows.push({ id: 'razao', label: 'Razão social', value: razao });
    if (cnpj) rows.push({ id: 'cnpj', label: 'CNPJ', value: cnpj });
    if (founded) rows.push({ id: 'founded', label: 'Fundação', value: founded });
    if (address) rows.push({ id: 'address', label: 'Endereço', value: address });
  } else if (vis('cargo')) {
    rows.push({ id: 'cargo', label: 'Atividade', value: vis('cargo') });
  }

  const channels: string[] = [];
  for (const k of Object.keys(CHANNEL_LABEL)) {
    if (vis(k) && !channels.includes(CHANNEL_LABEL[k])) channels.push(CHANNEL_LABEL[k]);
  }
  if (Array.isArray(d.linksLivres) && d.linksLivres.length) {
    const n = d.linksLivres.length;
    rows.push({ id: 'links', label: 'Links publicados', value: `${n} ${n === 1 ? 'link' : 'links'}` });
  }

  // Logo (quando ligado no lugar da foto) ou foto do perfil. Perfis de segurança (crianças/idosos/TEA) não expõem imagem.
  const private_ = ['KIDS', 'SENIOR', 'TEA'].includes(cat);
  const logo = private_ ? null : readActiveLogo(d);
  const foto = typeof d.foto === 'string' && !hidden.includes('foto') && /^https?:\/\//i.test(d.foto) ? d.foto : undefined;
  const photo = private_ ? undefined : logo?.url || foto;

  return {
    name,
    subtitle: segment ? `${typeLabel} · ${segment}` : `Perfil ${typeLabel}`,
    photo,
    photoIsLogo: !!logo,
    verified: product?.verified === true,
    verifiedAt: product?.verifiedAt ?? null,
    memberSince: memberSince || product?.activatedAt || product?.createdAt || null,
    rows,
    channels,
  };
}

/** Data de cadastro do titular (RPC pública e segura). Sem a migração, devolve null e a tela usa a ativação do perfil. */
export async function fetchMemberSince(slug?: string): Promise<string | null> {
  if (!slug) return null;
  try {
    const { data, error } = await supabase.rpc('public_account_about', { p_slug: slug });
    if (error || !data) return null;
    return (data as any).member_since ?? null;
  } catch {
    return null;
  }
}
