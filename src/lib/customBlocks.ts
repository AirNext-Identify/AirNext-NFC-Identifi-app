import {
  Award, BookOpen, Briefcase, Building2, Camera, Car, Cloud, Code, Coffee, Cpu, Database, Download, Dumbbell, ExternalLink,
  FileText, Flame, Gift, Globe, GraduationCap, Hammer, Handshake, Headphones, Heart, Home, Image as ImageIcon, Keyboard,
  Laptop, Leaf, Lightbulb, Link2, Mail, MapPin, MessageCircle, Mic, Monitor, Moon, Mouse, Music, Package, Palette,
  Pencil, Phone, Plane, Play, Rocket, Server, Shield, ShoppingBag, ShoppingCart, Smartphone, Sparkles, Star, Store, Sun,
  Tag, Terminal, ThumbsUp, Trophy, Truck, User, Users, Utensils, Video, Wrench, Zap, Brush, Calendar, Clock, Bookmark,
  type LucideIcon,
} from 'lucide-react';

/**
 * Blocos personalizados: o cliente cria quantos quiser (nome, ícone/imagem, título, estilo e itens).
 * Ficam em profileData.__customBlocks; a posição de cada um vem de __blockOrder (id `custom:<id>`) e a
 * visibilidade de __hiddenBlocks — o mesmo mecanismo dos blocos padrão.
 */

export type CBLayout = 'lista' | 'botoes' | 'cards' | 'grade' | 'iconesLista' | 'miniaturas' | 'compactos';
export type CBAlign = 'left' | 'center' | 'right';
export type CBShadow = 'none' | 'sm' | 'md' | 'lg';
export type CBSize = 'sm' | 'md' | 'lg';

export interface CBItem {
  id: string;
  titulo: string;
  url?: string;
  imagem?: string;
  /** `lucide:Nome`, emoji ou URL de imagem. */
  icone?: string;
  descricao?: string;
  /** padrão: abre em nova aba */
  novaAba?: boolean;
  /** padrão: ativo */
  ativo?: boolean;
}

export interface CBTitle {
  mostrar: boolean;
  alinhamento: CBAlign;
  /** px */
  tamanho: number;
  cor?: string;
  peso: 400 | 500 | 600 | 700 | 800;
  /** px entre o título e o conteúdo */
  espaco: number;
}

export interface CBStyle {
  /** px */
  raio: number;
  /** px entre itens */
  gap: number;
  tamanho: CBSize;
  alinhamento: CBAlign;
  /** cor de fundo do bloco todo */
  fundo?: string;
  /** cor dos textos dos itens */
  corTexto?: string;
  /** cor de fundo dos botões/itens (e destaque dos botões) */
  corItem?: string;
  sombra: CBShadow;
  borda: boolean;
}

export interface CustomBlock {
  id: string;
  nome: string;
  descricao?: string;
  /** `lucide:Nome`, emoji ou URL de imagem do bloco (aparece ao lado do título). */
  icone?: string;
  layout: CBLayout;
  titulo: CBTitle;
  estilo: CBStyle;
  itens: CBItem[];
}

export const CB_PREFIX = 'custom:';
export const isCustomBlockId = (id: string) => id.startsWith(CB_PREFIX);
export const toBlockId = (id: string) => `${CB_PREFIX}${id}`;
export const fromBlockId = (id: string) => id.slice(CB_PREFIX.length);

/** Limites de segurança (não de uso normal) para impedir dados absurdos. */
const MAX_BLOCKS = 200;
const MAX_ITEMS = 500;

let seq = 0;
export const newCbId = (p = 'b') => `${p}${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export const LAYOUTS: { id: CBLayout; label: string; hint: string }[] = [
  { id: 'lista', label: 'Lista', hint: 'Linhas simples, como no Linktree' },
  { id: 'botoes', label: 'Botões', hint: 'Botões arredondados centralizados' },
  { id: 'cards', label: 'Cards com imagem', hint: 'Um card grande por item' },
  { id: 'grade', label: 'Grade de cards', hint: 'Dois cards por linha' },
  { id: 'iconesLista', label: 'Lista com ícones', hint: 'Ícone à esquerda e texto' },
  { id: 'miniaturas', label: 'Lista com miniaturas', hint: 'Foto pequena à esquerda' },
  { id: 'compactos', label: 'Botões compactos', hint: 'Pequenos, lado a lado' },
];

export function defaultTitle(): CBTitle {
  return { mostrar: true, alinhamento: 'left', tamanho: 16, peso: 700, espaco: 14 };
}
export function defaultStyle(): CBStyle {
  return { raio: 16, gap: 10, tamanho: 'md', alinhamento: 'left', sombra: 'none', borda: true };
}
export function newItem(p: Partial<CBItem> = {}): CBItem {
  return { id: newCbId('i'), titulo: '', url: '', novaAba: true, ativo: true, ...p };
}
export function newBlock(p: Partial<CustomBlock> = {}): CustomBlock {
  return { id: newCbId(), nome: 'Novo bloco', layout: 'lista', titulo: defaultTitle(), estilo: defaultStyle(), itens: [], ...p };
}

/* ───────── Segurança e normalização ───────── */

/** Só links http(s), mailto, tel e WhatsApp: bloqueia javascript:, data: etc. Devolve '' se inválido. */
export function safeHref(raw?: string): string {
  const v = (raw || '').trim();
  if (!v) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return ''; // outro esquema (javascript:, data:, file:…)
  if (/^\/\//.test(v)) return '';
  if (/^[^\s/@]+\.[^\s/@]{2,}/.test(v)) return `https://${v}`; // "meusite.com.br/x"
  return '';
}
/** Imagem aceita: URL http(s) ou data:image. */
export function safeImg(raw?: string): string {
  const v = (raw || '').trim();
  return /^(https?:\/\/|data:image\/(png|jpe?g|webp|gif|avif);base64,)/i.test(v) ? v : '';
}
const safeColor = (c: any): string | undefined => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c.trim()) ? c.trim() : undefined);
const str = (v: any, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: any, min: number, max: number, def: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const pick = <T extends string>(v: any, all: readonly T[], def: T): T => (all.includes(v) ? v : def);
const PESOS = [400, 500, 600, 700, 800] as const;

function normItem(x: any): CBItem | null {
  if (!x || typeof x !== 'object') return null;
  return {
    id: str(x.id, 40) || newCbId('i'),
    titulo: str(x.titulo, 120),
    url: str(x.url, 2000),
    imagem: safeImg(x.imagem) || undefined,
    icone: str(x.icone, 2000) || undefined,
    descricao: str(x.descricao, 300) || undefined,
    novaAba: x.novaAba !== false,
    ativo: x.ativo !== false,
  };
}

/** Lê qualquer coisa vinda do banco e devolve blocos válidos (nunca lança). */
export function normalizeBlocks(raw: any): CustomBlock[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CustomBlock[] = [];
  for (const b of raw.slice(0, MAX_BLOCKS)) {
    if (!b || typeof b !== 'object') continue;
    let id = str(b.id, 40) || newCbId();
    if (seen.has(id)) id = newCbId();
    seen.add(id);
    const t = b.titulo && typeof b.titulo === 'object' ? b.titulo : {};
    const s = b.estilo && typeof b.estilo === 'object' ? b.estilo : {};
    out.push({
      id,
      nome: str(b.nome, 80),
      descricao: str(b.descricao, 300) || undefined,
      icone: str(b.icone, 2000) || undefined,
      layout: pick(b.layout, LAYOUTS.map(l => l.id), 'lista'),
      titulo: {
        mostrar: t.mostrar !== false,
        alinhamento: pick(t.alinhamento, ['left', 'center', 'right'] as const, 'left'),
        tamanho: num(t.tamanho, 12, 40, 16),
        cor: safeColor(t.cor),
        peso: (PESOS.includes(Number(t.peso) as any) ? Number(t.peso) : 700) as CBTitle['peso'],
        espaco: num(t.espaco, 0, 48, 14),
      },
      estilo: {
        raio: num(s.raio, 0, 40, 16),
        gap: num(s.gap, 0, 32, 10),
        tamanho: pick(s.tamanho, ['sm', 'md', 'lg'] as const, 'md'),
        alinhamento: pick(s.alinhamento, ['left', 'center', 'right'] as const, 'left'),
        fundo: safeColor(s.fundo),
        corTexto: safeColor(s.corTexto),
        corItem: safeColor(s.corItem),
        sombra: pick(s.sombra, ['none', 'sm', 'md', 'lg'] as const, 'none'),
        borda: s.borda !== false,
      },
      itens: (Array.isArray(b.itens) ? b.itens.slice(0, MAX_ITEMS) : []).map(normItem).filter(Boolean) as CBItem[],
    });
  }
  return out;
}

/** Itens que aparecem na página pública (ativos e com título). */
export const visibleItems = (b: CustomBlock) => b.itens.filter(i => i.ativo !== false && i.titulo.trim());

/** Cópia de um bloco com ids novos (duplicar). */
export function cloneBlock(b: CustomBlock): CustomBlock {
  return { ...JSON.parse(JSON.stringify(b)), id: newCbId(), nome: `${b.nome} (cópia)`.slice(0, 80), itens: b.itens.map(i => ({ ...JSON.parse(JSON.stringify(i)), id: newCbId('i') })) };
}

/* ───────── Ícones ───────── */

export const ICON_LIBRARY: Record<string, LucideIcon> = {
  Link2, Globe, Star, Heart, Camera, Video, Music, Mic, Headphones, Monitor, Laptop, Smartphone, Keyboard, Mouse, Cpu, Wrench, Hammer,
  Briefcase, Building2, Store, ShoppingBag, ShoppingCart, Gift, Tag, Package, Truck, BookOpen, GraduationCap, Lightbulb, Rocket,
  Palette, Brush, Pencil, Code, Terminal, Database, Cloud, Server, Phone, Mail, MessageCircle, MapPin, Calendar, Clock, Coffee,
  Utensils, Dumbbell, Plane, Car, Home, Users, User, Handshake, Award, Trophy, Flame, Sparkles, Zap, ThumbsUp, Bookmark, FileText,
  Image: ImageIcon, Play, Download, ExternalLink, Shield, Leaf, Sun, Moon,
};
export const ICON_NAMES = Object.keys(ICON_LIBRARY);

export type ParsedIcon = { kind: 'lucide'; Icon: LucideIcon } | { kind: 'img'; src: string } | { kind: 'text'; text: string } | null;
export function parseIcon(v?: string): ParsedIcon {
  const s = (v || '').trim();
  if (!s) return null;
  if (s.startsWith('lucide:')) { const Icon = ICON_LIBRARY[s.slice(7)] as LucideIcon | undefined; return Icon ? { kind: 'lucide', Icon } : null; }
  const img = safeImg(s);
  if (img) return { kind: 'img', src: img };
  return { kind: 'text', text: Array.from(s).slice(0, 4).join('') };
}

/* ───────── Biblioteca de modelos ───────── */

export interface BlockTemplate { id: string; label: string; hint: string; icone: string; build: () => CustomBlock }

/** Itens de exemplo nascem DESATIVADOS: como salvar já publica, nada de exemplo vai ao ar sem o cliente preencher e ativar. */
const ex = (...titles: [string, string?][]) => titles.map(([titulo, descricao]) => newItem({ titulo, descricao, ativo: false }));

export const BLOCK_TEMPLATES: BlockTemplate[] = [
  { id: 'redes', label: 'Redes sociais', hint: 'Seus perfis em um só lugar', icone: 'lucide:Users', build: () => newBlock({ nome: 'Minhas redes', icone: 'lucide:Users', layout: 'compactos', estilo: { ...defaultStyle(), alinhamento: 'center' }, titulo: { ...defaultTitle(), alinhamento: 'center' }, itens: ex(['Instagram'], ['TikTok'], ['YouTube'], ['LinkedIn']) }) },
  { id: 'equipamentos', label: 'Equipamentos', hint: 'O que você usa no dia a dia', icone: 'lucide:Camera', build: () => newBlock({ nome: 'Meus equipamentos', descricao: 'O que eu uso no dia a dia', icone: 'lucide:Camera', layout: 'miniaturas', itens: ex(['Câmera', 'Modelo e link'], ['Microfone', 'Modelo e link'], ['Notebook', 'Modelo e link']) }) },
  { id: 'indicacoes', label: 'Indicações', hint: 'Ferramentas e serviços que recomenda', icone: 'lucide:ThumbsUp', build: () => newBlock({ nome: 'Minhas indicações', icone: 'lucide:ThumbsUp', layout: 'iconesLista', itens: ex(['Ferramenta de edição'], ['Hospedagem recomendada'], ['Meu aplicativo favorito'], ['Curso recomendado']) }) },
  { id: 'favoritos', label: 'Links favoritos', hint: 'Lista simples de links', icone: 'lucide:Star', build: () => newBlock({ nome: 'Links favoritos', icone: 'lucide:Star', layout: 'lista', itens: ex(['Meu site favorito'], ['Artigo que recomendo'], ['Vídeo que mudou meu dia']) }) },
  { id: 'portfolio', label: 'Portfólio', hint: 'Trabalhos com imagem', icone: 'lucide:Briefcase', build: () => newBlock({ nome: 'Meus trabalhos', icone: 'lucide:Briefcase', layout: 'grade', itens: ex(['Projeto 1'], ['Projeto 2'], ['Projeto 3'], ['Projeto 4']) }) },
  { id: 'produtos', label: 'Produtos', hint: 'Produtos com foto e link', icone: 'lucide:ShoppingBag', build: () => newBlock({ nome: 'Produtos', icone: 'lucide:ShoppingBag', layout: 'cards', itens: ex(['Produto 1', 'Descrição curta'], ['Produto 2', 'Descrição curta']) }) },
  { id: 'servicos', label: 'Serviços', hint: 'O que você oferece', icone: 'lucide:Wrench', build: () => newBlock({ nome: 'Serviços', icone: 'lucide:Wrench', layout: 'iconesLista', itens: ex(['Serviço 1', 'O que está incluído'], ['Serviço 2', 'O que está incluído'], ['Serviço 3', 'O que está incluído']) }) },
  { id: 'parceiros', label: 'Parceiros', hint: 'Marcas e parcerias', icone: 'lucide:Handshake', build: () => newBlock({ nome: 'Parceiros', icone: 'lucide:Handshake', layout: 'grade', itens: ex(['Parceiro 1'], ['Parceiro 2'], ['Parceiro 3'], ['Parceiro 4']) }) },
  { id: 'depoimentos', label: 'Depoimentos', hint: 'O que falam de você', icone: 'lucide:MessageCircle', build: () => newBlock({ nome: 'Depoimentos', icone: 'lucide:MessageCircle', layout: 'miniaturas', itens: ex(['Nome do cliente', 'O que ele disse sobre você'], ['Nome do cliente', 'O que ele disse sobre você']) }) },
  { id: 'projetos', label: 'Projetos', hint: 'Projetos em andamento ou prontos', icone: 'lucide:Rocket', build: () => newBlock({ nome: 'Meus projetos', icone: 'lucide:Rocket', layout: 'cards', itens: ex(['Projeto 1', 'Resumo do projeto'], ['Projeto 2', 'Resumo do projeto']) }) },
  { id: 'contatos', label: 'Contatos', hint: 'Formas de falar com você', icone: 'lucide:Phone', build: () => newBlock({ nome: 'Contatos', icone: 'lucide:Phone', layout: 'botoes', estilo: { ...defaultStyle(), alinhamento: 'center' }, itens: ex(['Chamar no WhatsApp'], ['Enviar e-mail'], ['Agendar conversa']) }) },
];
