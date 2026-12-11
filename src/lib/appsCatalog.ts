/**
 * Catálogo de apps do link na bio.
 *
 * O cliente descreve qual app usa numa barra de busca (ex.: "insta", "zap", "spotify").
 * Os principais ficam em destaque; se o app não estiver aqui, ele busca um ícone no
 * Estúdio de ícones e cria um link com ícone próprio.
 *
 * Um app vira um item normal de `linksLivres` com o campo extra `app` (id do catálogo),
 * então conta dentro do mesmo limite de links (6 no grátis, ilimitado no Pro) e não precisa de
 * mudança no banco: `linksLivres` já é uma chave permitida.
 */
import { normalizeFreeLink, type FreeLink } from './freeLinks';

export type AppKind = 'handle' | 'phone' | 'email' | 'url';

export interface AppDef {
  id: string;
  label: string;
  /** Texto de ajuda no campo (o que o cliente digita). */
  placeholder: string;
  /** Cor da marca (usada no ícone de letra quando não há glifo). */
  color: string;
  kind: AppKind;
  /** Para kind 'handle': endereço base ao qual se junta o @usuário. */
  base?: string;
  /** Nome do ícone lucide (ver ICON_MAP) usado quando não há glifo de marca. */
  icon?: string;
  /** Aparece na vitrine antes da busca. */
  featured?: boolean;
  /** Outras palavras que o cliente pode digitar. */
  aliases?: string[];
}

export const APPS: AppDef[] = [
  // ── Principais (vitrine) ──
  { id: 'instagram', label: 'Instagram', placeholder: '@usuario', color: '#e1306c', kind: 'handle', base: 'https://instagram.com/', featured: true, aliases: ['insta', 'ig'] },
  { id: 'whatsapp', label: 'WhatsApp', placeholder: '5547999999999', color: '#25d366', kind: 'phone', icon: 'MessageCircle', featured: true, aliases: ['zap', 'zapzap', 'whats', 'wpp'] },
  { id: 'tiktok', label: 'TikTok', placeholder: '@usuario', color: '#111111', kind: 'handle', base: 'https://tiktok.com/@', icon: 'Music', featured: true, aliases: ['tik tok'] },
  { id: 'youtube', label: 'YouTube', placeholder: '@canal', color: '#ff0000', kind: 'handle', base: 'https://youtube.com/@', featured: true, aliases: ['yt', 'canal', 'video'] },
  { id: 'facebook', label: 'Facebook', placeholder: 'link da página', color: '#1877f2', kind: 'url', featured: true, aliases: ['face', 'fb'] },
  { id: 'linkedin', label: 'LinkedIn', placeholder: 'link do perfil', color: '#0a66c2', kind: 'url', featured: true, aliases: ['linkedin'] },
  { id: 'twitter', label: 'X (Twitter)', placeholder: '@usuario', color: '#111111', kind: 'handle', base: 'https://x.com/', featured: true, aliases: ['x', 'twitter', 'tuite'] },
  { id: 'telegram', label: 'Telegram', placeholder: '@usuario', color: '#26a5e4', kind: 'handle', base: 'https://t.me/', icon: 'Send', featured: true, aliases: ['tele'] },
  { id: 'spotify', label: 'Spotify', placeholder: 'link do perfil ou playlist', color: '#1db954', kind: 'url', icon: 'Music', featured: true, aliases: ['musica', 'playlist', 'podcast'] },
  { id: 'site', label: 'Site', placeholder: 'https://...', color: '#3b82f6', kind: 'url', icon: 'Globe', featured: true, aliases: ['website', 'pagina', 'blog'] },

  // ── Redes e mensagens ──
  { id: 'threads', label: 'Threads', placeholder: '@usuario', color: '#111111', kind: 'handle', base: 'https://threads.net/@', icon: 'MessageCircle' },
  { id: 'kwai', label: 'Kwai', placeholder: 'link do perfil', color: '#ff5000', kind: 'url', icon: 'Video' },
  { id: 'snapchat', label: 'Snapchat', placeholder: '@usuario', color: '#fffc00', kind: 'handle', base: 'https://snapchat.com/add/', icon: 'Camera', aliases: ['snap'] },
  { id: 'pinterest', label: 'Pinterest', placeholder: '@usuario', color: '#e60023', kind: 'handle', base: 'https://pinterest.com/', icon: 'Bookmark' },
  { id: 'discord', label: 'Discord', placeholder: 'link do convite', color: '#5865f2', kind: 'url', icon: 'MessageSquare' },
  { id: 'signal', label: 'Signal', placeholder: 'link do contato', color: '#3a76f0', kind: 'url', icon: 'MessageCircle' },
  { id: 'messenger', label: 'Messenger', placeholder: 'usuario', color: '#0084ff', kind: 'handle', base: 'https://m.me/', icon: 'MessageCircle' },
  { id: 'reddit', label: 'Reddit', placeholder: 'u/usuario', color: '#ff4500', kind: 'url', icon: 'Users' },
  { id: 'tumblr', label: 'Tumblr', placeholder: 'link do blog', color: '#36465d', kind: 'url', icon: 'BookOpen' },
  { id: 'skype', label: 'Skype', placeholder: 'link do perfil', color: '#00aff0', kind: 'url', icon: 'Video' },
  { id: 'teams', label: 'Microsoft Teams', placeholder: 'link da reunião', color: '#6264a7', kind: 'url', icon: 'Users' },
  { id: 'slack', label: 'Slack', placeholder: 'link do convite', color: '#4a154b', kind: 'url', icon: 'MessageSquare' },

  // ── Vídeo, música e lives ──
  { id: 'twitch', label: 'Twitch', placeholder: 'usuario', color: '#9146ff', kind: 'handle', base: 'https://twitch.tv/', icon: 'Video' },
  { id: 'kick', label: 'Kick', placeholder: 'usuario', color: '#53fc18', kind: 'handle', base: 'https://kick.com/', icon: 'Video' },
  { id: 'applemusic', label: 'Apple Music', placeholder: 'link do artista', color: '#fa243c', kind: 'url', icon: 'Music' },
  { id: 'deezer', label: 'Deezer', placeholder: 'link do perfil', color: '#a238ff', kind: 'url', icon: 'Music' },
  { id: 'soundcloud', label: 'SoundCloud', placeholder: 'link do perfil', color: '#ff5500', kind: 'url', icon: 'Headphones' },
  { id: 'youtubemusic', label: 'YouTube Music', placeholder: 'link do canal', color: '#ff0000', kind: 'url', icon: 'Headphones' },
  { id: 'vimeo', label: 'Vimeo', placeholder: 'link do vídeo ou canal', color: '#1ab7ea', kind: 'url', icon: 'Play' },

  // ── Trabalho e criação ──
  { id: 'github', label: 'GitHub', placeholder: 'usuario', color: '#24292f', kind: 'handle', base: 'https://github.com/', icon: 'Code' },
  { id: 'gitlab', label: 'GitLab', placeholder: 'usuario', color: '#fc6d26', kind: 'handle', base: 'https://gitlab.com/', icon: 'Code' },
  { id: 'behance', label: 'Behance', placeholder: 'usuario', color: '#1769ff', kind: 'handle', base: 'https://behance.net/', icon: 'Palette' },
  { id: 'dribbble', label: 'Dribbble', placeholder: 'usuario', color: '#ea4c89', kind: 'handle', base: 'https://dribbble.com/', icon: 'Palette' },
  { id: 'figma', label: 'Figma', placeholder: 'link do arquivo', color: '#a259ff', kind: 'url', icon: 'Palette' },
  { id: 'notion', label: 'Notion', placeholder: 'link da página', color: '#111111', kind: 'url', icon: 'FileText' },
  { id: 'medium', label: 'Medium', placeholder: '@usuario', color: '#111111', kind: 'handle', base: 'https://medium.com/@', icon: 'BookOpen' },
  { id: 'substack', label: 'Substack', placeholder: 'link da newsletter', color: '#ff6719', kind: 'url', icon: 'Newspaper' },
  { id: 'curriculo', label: 'Currículo / PDF', placeholder: 'link do arquivo', color: '#64748b', kind: 'url', icon: 'FileText', aliases: ['cv', 'curriculum', 'pdf'] },
  { id: 'portfolio', label: 'Portfólio', placeholder: 'https://meuportfolio.com', color: '#14b8a6', kind: 'url', icon: 'Briefcase', aliases: ['portifolio', 'trabalhos'] },

  // ── Vendas, pagamentos e apoio ──
  { id: 'hotmart', label: 'Hotmart', placeholder: 'link do produto', color: '#f04e23', kind: 'url', icon: 'ShoppingBag', aliases: ['curso'] },
  { id: 'mercadolivre', label: 'Mercado Livre', placeholder: 'link da loja', color: '#ffe600', kind: 'url', icon: 'ShoppingCart', aliases: ['ml'] },
  { id: 'shopee', label: 'Shopee', placeholder: 'link da loja', color: '#ee4d2d', kind: 'url', icon: 'ShoppingBag' },
  { id: 'amazon', label: 'Amazon', placeholder: 'link da loja ou lista', color: '#ff9900', kind: 'url', icon: 'ShoppingCart' },
  { id: 'loja', label: 'Loja virtual', placeholder: 'https://minhaloja.com', color: '#FF5A4D', kind: 'url', icon: 'ShoppingBag', aliases: ['store', 'vendas'] },
  { id: 'ifood', label: 'iFood', placeholder: 'link do restaurante', color: '#ea1d2c', kind: 'url', icon: 'Utensils', aliases: ['cardapio', 'delivery'] },
  { id: 'pix', label: 'Pix', placeholder: 'link de pagamento', color: '#32bcad', kind: 'url', icon: 'Wallet', aliases: ['pagamento', 'pagar'] },
  { id: 'patreon', label: 'Patreon', placeholder: 'usuario', color: '#ff424d', kind: 'handle', base: 'https://patreon.com/', icon: 'Heart', aliases: ['apoio'] },
  { id: 'kofi', label: 'Ko-fi', placeholder: 'usuario', color: '#ff5e5b', kind: 'handle', base: 'https://ko-fi.com/', icon: 'Coffee' },
  { id: 'catarse', label: 'Catarse', placeholder: 'link da campanha', color: '#ff4a4a', kind: 'url', icon: 'Heart' },
  { id: 'apoiase', label: 'Apoia.se', placeholder: 'link da campanha', color: '#ee3a43', kind: 'url', icon: 'Heart' },
  { id: 'onlyfans', label: 'OnlyFans', placeholder: 'usuario', color: '#00aff0', kind: 'handle', base: 'https://onlyfans.com/', icon: 'Star' },

  // ── Contato, agenda e local ──
  { id: 'ligar', label: 'Ligar', placeholder: '(11) 99999-9999', color: '#22c55e', kind: 'phone', icon: 'PhoneCall', aliases: ['telefone', 'celular', 'fone'] },
  { id: 'email', label: 'E-mail', placeholder: 'voce@email.com', color: '#ea4335', kind: 'email', icon: 'Mail', aliases: ['gmail', 'email', 'contato'] },
  { id: 'sms', label: 'SMS', placeholder: '(11) 99999-9999', color: '#0ea5e9', kind: 'phone', icon: 'MessageSquare' },
  { id: 'agenda', label: 'Agendar', placeholder: 'link da sua agenda', color: '#3b82f6', kind: 'url', icon: 'Calendar', aliases: ['agendamento', 'marcar', 'consulta'] },
  { id: 'calendly', label: 'Calendly', placeholder: 'link da agenda', color: '#006bff', kind: 'url', icon: 'Calendar' },
  { id: 'googlemaps', label: 'Google Maps', placeholder: 'link do local', color: '#34a853', kind: 'url', icon: 'MapPin', aliases: ['mapa', 'endereco', 'localizacao', 'waze'] },
  { id: 'googlereview', label: 'Avaliação Google', placeholder: 'link de avaliação', color: '#fbbc04', kind: 'url', icon: 'Star', aliases: ['review', 'avaliar'] },
  { id: 'newsletter', label: 'Newsletter', placeholder: 'link de inscrição', color: '#14b8a6', kind: 'url', icon: 'Send', aliases: ['lista', 'inscrever'] },
  { id: 'zoom', label: 'Zoom', placeholder: 'link da sala', color: '#2d8cff', kind: 'url', icon: 'Video', aliases: ['reuniao'] },
  { id: 'meet', label: 'Google Meet', placeholder: 'link da sala', color: '#00897b', kind: 'url', icon: 'Video' },
  { id: 'steam', label: 'Steam', placeholder: 'link do perfil', color: '#171a21', kind: 'url', icon: 'Gamepad2', aliases: ['jogos', 'game'] },
];

export const APP_BY_ID: Record<string, AppDef> = Object.fromEntries(APPS.map(a => [a.id, a]));
export const FEATURED_APPS: AppDef[] = APPS.filter(a => a.featured);

const fold = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/** Busca sem acento e sem diferenciar maiúsculas: nome, apelidos ("zap", "insta") e começo de palavra. */
export function searchApps(query: string, limit = 12): AppDef[] {
  const q = fold(query);
  if (!q) return [];
  const score = (a: AppDef): number => {
    const label = fold(a.label);
    const names = [label, ...(a.aliases || []).map(fold)];
    if (names.some(n => n === q)) return 0;
    if (names.some(n => n.startsWith(q))) return 1;
    if (names.some(n => n.split(/[\s./-]+/).some(w => w.startsWith(q)))) return 2;
    if (names.some(n => n.includes(q))) return 3;
    return 99;
  };
  return APPS.map(a => ({ a, s: score(a) }))
    .filter(x => x.s < 99)
    .sort((x, y) => x.s - y.s || (y.a.featured ? 1 : 0) - (x.a.featured ? 1 : 0))
    .slice(0, limit)
    .map(x => x.a);
}

/* ─── Endereço final do link ─────────────────────────────────── */

const handleOf = (v: string) => v.trim().replace(/^@+/, '').replace(/[^\w.\-]/g, '');

/** Converte o que o cliente digitou no endereço do app. '' = ainda incompleto/inválido. */
export function appHref(app: AppDef, raw: string): string {
  const v = (raw || '').trim();
  if (!v) return '';
  // Link completo colado: sempre passa pela regra segura (só http/https/mailto/tel).
  if (/^https?:\/\//i.test(v)) return normalizeFreeLink(v);
  switch (app.kind) {
    case 'handle': {
      const h = handleOf(v);
      return h && app.base ? `${app.base}${h}` : '';
    }
    case 'phone': {
      const d = v.replace(/\D/g, '');
      if (d.length < 8) return '';
      if (app.id === 'whatsapp') return `https://wa.me/${d}`;
      return `${app.id === 'sms' ? 'sms' : 'tel'}:${v.replace(/[^\d+]/g, '')}`;
    }
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? `mailto:${v}` : '';
    default:
      return normalizeFreeLink(v);
  }
}

/** Item de link que pertence a um app do catálogo. */
export type BioLink = FreeLink & {
  app?: string;
  /** Miniatura do botão (ou imagem do cartão em destaque). */
  imagem?: string;
  /** Cartão grande com imagem, em qualquer organização (menos "Ícones"). */
  featured?: boolean;
  /** Mostra só o ícone, numa fileira junto ao perfil (como as redes do Linktree). */
  asIcon?: boolean;
  /** Link desligado: continua salvo, mas não aparece na página pública. */
  hidden?: boolean;
  /** Música/vídeo reconhecido vira banner com player. `false` = força o botão simples. Ausente = automático. */
  embed?: boolean;
  /** App secundário: sai da lista principal e vai para a área compacta (topo ou perto do rodapé). */
  secondary?: boolean;
  /** Vai para a aba "Shop" da página (seletor Links | Shop, estilo Linktree). */
  shop?: boolean;
};

export const newAppLink = (app: AppDef): BioLink => ({
  id: `lnk${Date.now()}${Math.floor(Math.random() * 1000)}`,
  titulo: app.label,
  url: '',
  icone: '',
  destaque: true,
  app: app.id,
});

/** Link com ícone escolhido no Estúdio (quando o app não está no catálogo). */
export const newStudioLink = (iconName: string, titulo: string): BioLink => ({
  id: `lnk${Date.now()}${Math.floor(Math.random() * 1000)}`,
  titulo,
  url: '',
  icone: `lucide:${iconName}`,
  destaque: true,
});

/** Links prontos para exibir (apps usam a regra de endereço do app; os demais, a regra geral). */
export function visibleBioLinks(list: unknown): (BioLink & { href: string })[] {
  if (!Array.isArray(list)) return [];
  return (list as BioLink[])
    .filter(l => l && !l.hidden && typeof l.titulo === 'string' && l.titulo.trim())
    .map(l => {
      const def = l.app ? APP_BY_ID[l.app] : undefined;
      const href = def ? appHref(def, l.url || '') : normalizeFreeLink(l.url || '');
      return { ...l, href };
    })
    .filter(l => l.href);
}
