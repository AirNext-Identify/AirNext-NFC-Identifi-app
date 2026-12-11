/**
 * Textos de compartilhamento.
 *  • Perfis públicos NÃO citam a AirNext: usam a identidade e a descrição da categoria de cada perfil.
 *  • SITE: o que aparece ao compartilhar airnext.com.br (descrição oficial).
 *  • PROFILE: convite padrão ao compartilhar o perfil de uma pessoa/pet/negócio.
 * Cada perfil tem prévia e convite próprios, diferentes dos do site.
 */

export const SITE_SHARE = {
  title: 'AirNext | Tudo conectado, tudo em um só lugar',
  description:
    'Pessoas, negócios e pets com todas as informações em uma única página, compartilhada por link, QR Code, cartão ou tag.',
  /** Mensagem pronta ao compartilhar o site. */
  message: 'Conheça a AirNext: todas as suas informações em uma só página, compartilhadas com um único link, QR Code, cartão ou tag. Para pessoas, negócios e pets.',
};

type Cat = 'PERSONAL' | 'BUSINESS' | 'PET' | 'KIDS' | 'SENIOR' | 'TEA' | string;

interface ProfileShareInput {
  cat: Cat;
  name?: string;
  cargo?: string;
  bio?: string;
  segment?: string;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);

/** Prévia (título + descrição do link) do perfil, por categoria. */
export function profilePreview({ cat, name, cargo, bio }: ProfileShareInput) {
  const n = (name || '').trim();
  // Texto do próprio perfil (sem quebras de linha), só para categorias sem dados sensíveis.
  const own = clip((bio || '').replace(/\s+/g, ' ').trim(), 160);
  switch (cat) {
    case 'BUSINESS':
      return {
        title: n ? `${n} · Página oficial` : 'Página oficial',
        description: own || (n ? `Página oficial de ${n}. Acesse nossas informações: contatos, localização, horários e links.` : 'Página oficial. Acesse nossas informações: contatos, localização, horários e links.'),
      };
    case 'PET':
      return {
        title: n ? `${n} — perfil do pet` : 'Perfil do pet',
        description: own || 'Identificação digital do pet: contato do tutor e informações importantes. Se encontrou, toque para ajudar.',
      };
    case 'KIDS':
      return {
        title: n ? `${n} — perfil de segurança` : 'Perfil de segurança infantil',
        description: 'Contatos de emergência dos responsáveis e informações importantes. Toque para ver.',
      };
    case 'SENIOR':
      return {
        title: n ? `${n} — perfil de cuidado` : 'Perfil de cuidado',
        description: 'Contatos de emergência e informações de saúde essenciais. Toque para ver.',
      };
    case 'TEA':
      return {
        title: n ? `${n} — cartão de apoio` : 'Cartão de apoio TEA',
        description: 'Como se comunicar e ajudar com respeito, e contatos dos responsáveis. Toque para ver.',
      };
    default:
      return {
        title: n ? `${n}${cargo ? ` · ${cargo}` : ''}` : 'Página oficial',
        description: own || (n ? `Página oficial de ${n}. Acesse minhas informações: contatos, redes e links.` : 'Página oficial. Acesse minhas informações: contatos, redes e links.'),
      };
  }
}

/** Convite padrão enviado junto com o link ao tocar em compartilhar o perfil. */
export function profileInvite({ cat, name }: ProfileShareInput) {
  const n = (name || '').trim();
  switch (cat) {
    case 'BUSINESS':
      return `${n ? `${n} · ` : ''}Página oficial. Acesse nossas informações:`;
    case 'PET':
      return `${n ? `${n} · ` : ''}Página oficial do pet. Acesse as informações:`;
    case 'KIDS':
    case 'SENIOR':
    case 'TEA':
      return `${n ? `${n} · ` : ''}Página oficial. Acesse as informações importantes:`;
    default:
      return `${n ? `${n} · ` : ''}Página oficial. Acesse minhas informações:`;
  }
}
