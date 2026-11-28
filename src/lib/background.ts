/**
 * Fundo & cores do perfil público — fonte única de verdade.
 *
 * Antes existiam dois sistemas sobrepostos (um "Tema" pré-definido +
 * um "Fundo Customizado" com gradientes/cores/imagem), o que fazia as
 * cores de texto e botões do editor não corresponderem ao perfil público.
 *
 * Agora só existe UM sistema: o usuário escolhe um gradiente, cor sólida
 * ou imagem de fundo, e o contraste do texto (claro/escuro) é calculado
 * automaticamente a partir do fundo escolhido — sem "tema" fixo por trás.
 */

export interface BgOption {
  id: string;
  value: string;
  label: string;
  /** Fundo claro? Usado para decidir a cor automática do texto. */
  light?: boolean;
}

export const GRADIENT_OPTIONS: BgOption[] = [
  { id: 'g-1', label: 'Índigo', value: 'bg-gradient-to-br from-blue-600 via-violet-600 to-purple-700' },
  { id: 'g-2', label: 'Pôr do Sol', value: 'bg-gradient-to-br from-orange-500 via-pink-500 to-purple-600' },
  { id: 'g-3', label: 'Esmeralda', value: 'bg-gradient-to-br from-emerald-500 to-cyan-600' },
  { id: 'g-4', label: 'Aurora', value: 'bg-gradient-to-br from-green-300 via-blue-500 to-purple-600' },
  { id: 'g-5', label: 'Fogo', value: 'bg-gradient-to-br from-red-600 via-orange-500 to-yellow-400' },
  { id: 'g-6', label: 'Oceano', value: 'bg-gradient-to-br from-cyan-400 via-blue-500 to-blue-800' },
  { id: 'g-7', label: 'Candy', value: 'bg-gradient-to-br from-pink-400 via-fuchsia-400 to-violet-500' },
  { id: 'g-8', label: 'Realeza', value: 'bg-gradient-to-br from-violet-900 via-purple-800 to-fuchsia-900' },
  { id: 'g-9', label: 'Menta', value: 'bg-gradient-to-br from-green-400 via-cyan-400 to-blue-500' },
  { id: 'g-10', label: 'Vinho', value: 'bg-gradient-to-br from-rose-900 via-red-800 to-rose-950' },
  { id: 'g-11', label: 'Ônix', value: 'bg-gradient-to-br from-slate-900 via-zinc-900 to-black' },
  { id: 'g-12', label: 'Marinho', value: 'bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-950' },
  { id: 'g-13', label: 'Âmbar', value: 'bg-gradient-to-br from-amber-500 via-orange-600 to-red-700' },
  { id: 'g-14', label: 'Floresta', value: 'bg-gradient-to-br from-teal-500 via-emerald-600 to-green-700' },
  { id: 'g-15', label: 'Magenta', value: 'bg-gradient-to-br from-fuchsia-600 via-pink-600 to-rose-600' },
  { id: 'g-16', label: 'Céu', value: 'bg-gradient-to-br from-indigo-500 via-sky-500 to-cyan-400' },
  { id: 'g-17', label: 'Carbono', value: 'bg-gradient-to-br from-zinc-900 via-neutral-800 to-zinc-950' },
  { id: 'g-18', label: 'Limão', value: 'bg-gradient-to-br from-lime-400 via-green-500 to-emerald-600' },
  { id: 'g-19', label: 'Cosmos', value: 'bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-700' },
  { id: 'g-20', label: 'Coral', value: 'bg-gradient-to-br from-red-500 via-rose-600 to-pink-700' },
  { id: 'g-21', label: 'Grafite', value: 'bg-gradient-to-br from-neutral-800 via-zinc-800 to-stone-900' },
  { id: 'g-22', label: 'Safira', value: 'bg-gradient-to-br from-blue-800 via-indigo-800 to-violet-900' },
  { id: 'g-light-1', label: 'Creme', value: 'bg-gradient-to-br from-white via-zinc-100 to-amber-50', light: true },
  { id: 'g-light-2', label: 'Nuvem', value: 'bg-gradient-to-br from-sky-50 via-blue-100 to-indigo-100', light: true },
  { id: 'g-light-3', label: 'Algodão Doce', value: 'bg-gradient-to-br from-rose-50 via-pink-100 to-purple-100', light: true },
  { id: 'g-light-4', label: 'Areia', value: 'bg-gradient-to-br from-amber-100 via-orange-50 to-yellow-100', light: true },
  { id: 'g-light-5', label: 'Menta Clara', value: 'bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50', light: true },
  { id: 'g-light-6', label: 'Pérola', value: 'bg-gradient-to-br from-zinc-50 via-slate-100 to-zinc-200', light: true },
  // ── Frios ──
  { id: 'g-23', label: 'Ártico', value: 'bg-gradient-to-br from-cyan-300 via-sky-500 to-blue-700' },
  { id: 'g-24', label: 'Glacial', value: 'bg-gradient-to-br from-slate-400 via-cyan-600 to-indigo-800' },
  { id: 'g-25', label: 'Meia-noite Azul', value: 'bg-gradient-to-br from-blue-900 via-slate-900 to-cyan-950' },
  { id: 'g-26', label: 'Ametista', value: 'bg-gradient-to-br from-violet-500 via-indigo-600 to-blue-900' },
  // ── Quentes ──
  { id: 'g-27', label: 'Lava', value: 'bg-gradient-to-br from-yellow-400 via-red-600 to-rose-900' },
  { id: 'g-28', label: 'Deserto', value: 'bg-gradient-to-br from-amber-300 via-orange-500 to-red-600' },
  { id: 'g-29', label: 'Brasa', value: 'bg-gradient-to-br from-orange-600 via-red-700 to-rose-950' },
  { id: 'g-30', label: 'Girassol', value: 'bg-gradient-to-br from-yellow-300 via-amber-500 to-orange-600' },
  // ── Frio + Quente (duotone) ──
  { id: 'g-31', label: 'Fusão', value: 'bg-gradient-to-br from-cyan-400 via-fuchsia-500 to-amber-400' },
  { id: 'g-32', label: 'Contraste', value: 'bg-gradient-to-r from-blue-600 to-orange-500' },
  { id: 'g-33', label: 'Nascer do Sol', value: 'bg-gradient-to-br from-indigo-700 via-purple-600 to-orange-400' },
  { id: 'g-34', label: 'Gelo & Fogo', value: 'bg-gradient-to-br from-sky-400 via-slate-700 to-red-600' },
  { id: 'g-light-7', label: 'Pêssego', value: 'bg-gradient-to-br from-cyan-50 via-white to-orange-100', light: true },
  { id: 'g-light-8', label: 'Lavanda Quente', value: 'bg-gradient-to-br from-indigo-50 via-rose-50 to-amber-50', light: true },
];

export const SOLID_COLOR_OPTIONS: BgOption[] = [
  { id: 's-black', label: 'Preto', value: 'bg-black' },
  { id: 's-zinc', label: 'Grafite', value: 'bg-zinc-950' },
  { id: 's-white', label: 'Branco', value: 'bg-white', light: true },
  { id: 's-blue', label: 'Azul', value: 'bg-blue-600' },
  { id: 's-indigo', label: 'Índigo', value: 'bg-indigo-700' },
  { id: 's-purple', label: 'Roxo', value: 'bg-purple-700' },
  { id: 's-pink', label: 'Rosa', value: 'bg-pink-600' },
  { id: 's-rose', label: 'Rosê', value: 'bg-rose-600' },
  { id: 's-emerald', label: 'Esmeralda', value: 'bg-emerald-600' },
  { id: 's-teal', label: 'Verde-água', value: 'bg-teal-600' },
  { id: 's-amber', label: 'Âmbar', value: 'bg-amber-500' },
  { id: 's-orange', label: 'Laranja', value: 'bg-orange-500' },
  { id: 's-slate', label: 'Ardósia', value: 'bg-slate-800' },
  { id: 's-stone', label: 'Pedra', value: 'bg-stone-800' },
  { id: 's-red', label: 'Vermelho', value: 'bg-red-700' },
];

/** Fundo automático por categoria — usado quando o usuário não escolhe nada. */
export const DEFAULT_BACKGROUND_BY_CATEGORY: Record<string, string> = {
  PERSONAL: GRADIENT_OPTIONS[0].value,
  BUSINESS: 'bg-gradient-to-br from-slate-900 via-zinc-900 to-gray-900',
  PET: 'bg-gradient-to-br from-amber-200 via-orange-100 to-yellow-200',
  KIDS: 'bg-gradient-to-br from-indigo-400 via-purple-400 to-pink-400',
  SENIOR: 'bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-950',
  TEA: 'bg-gradient-to-br from-sky-100 to-blue-200',
};

const LIGHT_VALUES = new Set<string>([
  ...GRADIENT_OPTIONS.filter(g => g.light).map(g => g.value),
  ...SOLID_COLOR_OPTIONS.filter(s => s.light).map(s => s.value),
  DEFAULT_BACKGROUND_BY_CATEGORY.PET,
  DEFAULT_BACKGROUND_BY_CATEGORY.TEA,
]);

/* ─── Fundos personalizados (qualquer cor / degradê) ───────────────────────
 * Além das classes prontas do Tailwind, o fundo pode ser um hex ('#1a2b3c') ou um degradê CSS estrito
 * ('linear-gradient(135deg, #112233 0%, #445566 100%)'). Só esses formatos são aceitos (sanitizeCssBackground),
 * porque o valor vai para um estilo inline no perfil público.
 */
const HEX6 = /^#[0-9a-fA-F]{6}$/;
const GRADIENT_RE = /^linear-gradient\(\s*\d{1,3}deg\s*,\s*#[0-9a-fA-F]{6}(?:\s+\d{1,3}%)?(?:\s*,\s*#[0-9a-fA-F]{6}(?:\s+\d{1,3}%)?){1,3}\s*\)$/;

/** Devolve o CSS seguro (hex ou degradê estrito) ou null se o valor não for um fundo personalizado válido. */
export function sanitizeCssBackground(value?: string | null): string | null {
  if (!value) return null;
  const v = String(value).trim();
  if (HEX6.test(v)) return v.toLowerCase();
  if (GRADIENT_RE.test(v)) return v;
  return null;
}

export const isCssBackground = (value?: string | null): boolean => sanitizeCssBackground(value) !== null;

export function makeGradient(a: string, b: string, angle = 135): string {
  return `linear-gradient(${Math.round(angle)}deg, ${a.toLowerCase()} 0%, ${b.toLowerCase()} 100%)`;
}

/* Aproximação das cores do Tailwind (só para decidir claro/escuro e checar contraste). */
const TW_FAMILY: Record<string, [number, number]> = {
  blue: [217, 0.91], indigo: [239, 0.84], violet: [258, 0.9], purple: [271, 0.91], fuchsia: [292, 0.84],
  pink: [330, 0.81], rose: [350, 0.89], red: [0, 0.84], orange: [25, 0.95], amber: [38, 0.92], yellow: [48, 0.96],
  lime: [84, 0.81], green: [142, 0.71], emerald: [160, 0.84], teal: [173, 0.8], cyan: [188, 0.86], sky: [199, 0.89],
  slate: [215, 0.16], gray: [220, 0.09], zinc: [240, 0.04], neutral: [0, 0], stone: [25, 0.05],
};
const TW_LIGHTNESS: Record<string, number> = {
  '50': 0.97, '100': 0.94, '200': 0.86, '300': 0.77, '400': 0.66, '500': 0.55,
  '600': 0.46, '700': 0.38, '800': 0.3, '900': 0.23, '950': 0.12,
};

function hslToHexLocal(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function tailwindToken(token: string): string | null {
  if (token === 'black') return '#000000';
  if (token === 'white') return '#ffffff';
  const m = token.match(/^([a-z]+)-(\d{2,3})$/);
  if (!m) return null;
  const fam = TW_FAMILY[m[1]];
  const l = TW_LIGHTNESS[m[2]];
  if (!fam || l === undefined) return null;
  return hslToHexLocal(fam[0], fam[1], l);
}

function hexLuminanceLocal(hex: string): number | null {
  const raw = hex.replace('#', '').trim();
  if (![3, 6].includes(raw.length)) return null;
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Cores representativas do fundo (para checar contraste de texto/botões).
 *  - hex / degradê personalizado: as próprias cores;
 *  - classes do Tailwind: cores aproximadas das pontas;
 *  - imagem: tom escuro (o perfil aplica overlay escuro).
 */
export function backgroundSamples(value: string): string[] {
  const css = sanitizeCssBackground(value);
  if (css) {
    const hexes = css.match(/#[0-9a-fA-F]{6}/g);
    if (hexes && hexes.length) return hexes.map(h => h.toLowerCase());
  }
  if (value && !value.startsWith('http') && !value.startsWith('data:')) {
    const tokens = [...value.matchAll(/(?:from|via|to|bg)-([a-z]+(?:-\d{2,3})?)/g)].map(m => m[1]);
    const hexes = tokens.map(tailwindToken).filter((h): h is string => !!h);
    if (hexes.length) return hexes;
  }
  return [isLightBackground(value) ? '#f4f4f5' : '#101014'];
}

/** Decide se o fundo é claro (para usar texto escuro por cima) ou escuro (texto claro). */
export function isLightBackground(value: string): boolean {
  if (!value) return false;
  if (value.startsWith('http') || value.startsWith('data:')) return false; // imagens usam overlay escuro p/ legibilidade
  if (value.startsWith('#')) {
    const lum = hexLuminanceLocal(value);
    return lum !== null && lum > 0.6;
  }
  const css = sanitizeCssBackground(value);
  if (css) {
    const lums = (css.match(/#[0-9a-fA-F]{6}/g) || []).map(h => hexLuminanceLocal(h)).filter((n): n is number => n !== null);
    if (!lums.length) return false;
    return lums.reduce((a, b) => a + b, 0) / lums.length > 0.6;
  }
  return LIGHT_VALUES.has(value);
}

/** Mais cores sólidas (hex) — escuros, vibrantes, pastéis e neutros — além das classes prontas. */
export const EXTRA_SOLID_HEX: BgOption[] = [
  '#0b0f19', '#111827', '#1f2937', '#0f172a', '#1e1b4b', '#312e81', '#3b0764', '#4a044e', '#500724', '#7f1d1d',
  '#7c2d12', '#713f12', '#14532d', '#064e3b', '#134e4a', '#164e63', '#0c4a6e', '#1e3a8a', '#1d4ed8', '#0ea5e9',
  '#06b6d4', '#14b8a6', '#10b981', '#22c55e', '#84cc16', '#eab308', '#f59e0b', '#f97316', '#ef4444', '#ec4899',
  '#d946ef', '#a855f7', '#8b5cf6', '#6366f1', '#fecaca', '#fed7aa', '#fef08a', '#bbf7d0', '#a5f3fc', '#bfdbfe',
  '#ddd6fe', '#fbcfe8', '#f5f5f4', '#e7e5e4', '#d6d3d1', '#fafaf9', '#fff7ed', '#f0fdf4', '#eff6ff', '#fdf4ff',
].map((hex, i) => ({ id: `hx-${i}`, label: hex, value: hex, light: (hexLuminanceLocal(hex) ?? 0) > 0.6 }));

export function getDefaultBackground(cat?: string): string {
  return (cat && DEFAULT_BACKGROUND_BY_CATEGORY[cat]) || GRADIENT_OPTIONS[0].value;
}
