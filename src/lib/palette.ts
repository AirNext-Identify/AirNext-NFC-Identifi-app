/**
 * Motor de paletas e cores do perfil.
 *
 * Objetivo: o cliente escolhe a identidade (cores do logo ou uma paleta pronta) e o sistema monta TODAS as
 * cores do perfil (fundo, botões, texto do botão, apps) já combinando e legíveis. Nada de uma cor quebrar outra.
 *
 *  - Utilidades de cor (hex ⇄ HSL/HSV), luminância e contraste (WCAG).
 *  - extractPalette(): lê as cores dominantes de uma imagem (logo) no próprio navegador.
 *  - PRESET_PALETTES: paletas prontas.
 *  - buildTheme(): paleta + estilo (escuro / claro / marca) → todas as cores do perfil, com contraste garantido.
 *
 * Os valores gerados usam os MESMOS campos que o perfil já salva (__primaryColor, __secondaryColor, __wallpaper,
 * __buttonColor, __appsColor...), então perfis antigos continuam funcionando sem migração.
 */
import { backgroundSamples, isLightBackground } from './background';

/* ─── conversões ─────────────────────────────────────────────── */

export const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

/** '#rgb' | '#rrggbb' (com ou sem #) → '#rrggbb' minúsculo, ou '' se inválido. */
export function normHex(v?: string | null): string {
  if (!v) return '';
  const m = String(v).trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return '';
  let h = m[1].toLowerCase();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return `#${h}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = normHex(hex) || '#000000';
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export interface HSL { h: number; s: number; l: number }
export interface HSV { h: number; s: number; v: number }

export function rgbToHsl(r: number, g: number, b: number): HSL {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h, s: clamp(s), l };
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hh = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

export const hexToHsl = (hex: string): HSL => rgbToHsl(...hexToRgb(hex));
export const hslToHex = (h: number, s: number, l: number): string => rgbToHex(...hslToRgb(h, clamp(s), clamp(l)));

export function rgbToHsv(r: number, g: number, b: number): HSV {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

export function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

export const hexToHsv = (hex: string): HSV => rgbToHsv(...hexToRgb(hex));
export const hsvToHex = (h: number, s: number, v: number): string => rgbToHex(...hsvToRgb(h, clamp(s), clamp(v)));

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

/* ─── contraste (WCAG) ───────────────────────────────────────── */

export function relLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = relLuminance(a), lb = relLuminance(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

/** Pior contraste de uma cor contra vários fundos (ex.: as pontas de um degradê). */
export function worstContrast(color: string, backgrounds: string[]): number {
  if (!backgrounds.length) return 21;
  return Math.min(...backgrounds.map(b => contrastRatio(color, b)));
}

const INK = '#111827';

/**
 * Cor do texto/ícone sobre um fundo de botão. Mantém o branco no azul/vermelho/roxo (visual de sempre) e
 * troca para escuro quando o branco ficaria ilegível (verde, laranja, amarelo, ciano…).
 */
export function readableText(bg: string): '#ffffff' | '#111827' {
  const white = contrastRatio('#ffffff', bg);
  if (white >= 3.2) return '#ffffff';
  return contrastRatio(INK, bg) > white ? '#111827' : '#ffffff';
}

/**
 * Texto de botão à prova de troca de cor: usa a cor escolhida à mão (`preferred`) só enquanto ela continuar
 * legível sobre o fundo atual; se o botão mudou (ex.: preto → branco) e a cor manual ficou ilegível,
 * cai para `fallback` (automática). Evita branco sobre branco / preto sobre preto em qualquer troca.
 */
export function legibleText(preferred: string | undefined | null, bg: string | string[], fallback: string, min = 3): string {
  const p = normHex(preferred || '');
  if (!p) return fallback;
  const bgs = (Array.isArray(bg) ? bg : [bg]).map(b => normHex(b)).filter(Boolean);
  if (bgs.length === 0) return p;
  return worstContrast(p, bgs) >= min ? p : fallback;
}

/** Ajusta a luminosidade de `fg` (mantendo o matiz) até atingir `min` de contraste contra todos os fundos. */
export function ensureContrast(fg: string, bg: string | string[], min = 4.5): string {
  const bgs = (Array.isArray(bg) ? bg : [bg]).map(b => normHex(b)).filter(Boolean);
  const start = normHex(fg);
  if (!start || bgs.length === 0) return start || fg;
  if (worstContrast(start, bgs) >= min) return start;
  const { h, s, l } = hexToHsl(start);
  const towardWhite = worstContrast('#ffffff', bgs) >= worstContrast(INK, bgs);
  for (let i = 1; i <= 50; i++) {
    const nl = clamp(towardWhite ? l + i * 0.02 : l - i * 0.02);
    const c = hslToHex(h, s, nl);
    if (worstContrast(c, bgs) >= min) return c;
    if (nl <= 0 || nl >= 1) break;
  }
  return towardWhite ? '#ffffff' : INK;
}

export type ContrastLevel = 'ok' | 'weak' | 'bad';
export function contrastLevel(ratio: number, min = 4.5): ContrastLevel {
  if (ratio >= min) return 'ok';
  if (ratio >= Math.min(3, min)) return 'weak';
  return 'bad';
}

/* ─── extração de cores do logo ──────────────────────────────── */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a imagem.'));
    img.src = src;
  });
}

/**
 * Cores dominantes de uma imagem (logo), da mais presente para a menos presente.
 * Ignora transparência, quase-branco/quase-preto e cinzas quando há cores de verdade; para logos
 * monocromáticos (preto/branco/cinza) cai para o que existe. Pode lançar erro se a imagem for de outro
 * domínio sem CORS — quem chama deve oferecer o envio do arquivo como alternativa.
 */
export async function extractPalette(src: string, count = 5): Promise<string[]> {
  const img = await loadImage(src);
  const max = 72;
  const ratio = Math.min(1, max / Math.max(img.naturalWidth || max, img.naturalHeight || max));
  const w = Math.max(8, Math.round((img.naturalWidth || max) * ratio));
  const h = Math.max(8, Math.round((img.naturalHeight || max) * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | null;
  if (!ctx) throw new Error('Seu navegador não conseguiu ler a imagem.');
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  type Bucket = { r: number; g: number; b: number; n: number };
  const collect = (strict: boolean) => {
    const map = new Map<number, Bucket>();
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 140) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const { s, l } = rgbToHsl(r, g, b);
      let weight = 1;
      if (strict) {
        if (l > 0.94 || l < 0.07) continue;
        if (s < 0.14) weight = 0.15;
        else weight = 1 + s * 2;
      }
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const cur = map.get(key) || { r: 0, g: 0, b: 0, n: 0 };
      cur.r += r * weight; cur.g += g * weight; cur.b += b * weight; cur.n += weight;
      map.set(key, cur);
    }
    return [...map.values()]
      .filter(b => b.n > 0)
      .sort((x, y) => y.n - x.n)
      .map(b => ({ hex: rgbToHex(b.r / b.n, b.g / b.n, b.b / b.n), n: b.n }));
  };

  const pick = (list: { hex: string; n: number }[], minDist: number) => {
    const out: string[] = [];
    for (const c of list) {
      if (out.every(o => colorDistance(o, c.hex) > minDist)) out.push(c.hex);
      if (out.length >= count) break;
    }
    return out;
  };

  let colors = pick(collect(true), 70);
  if (colors.length < 2) {
    const loose = pick(collect(false), 60);
    colors = [...colors, ...loose.filter(c => colors.every(o => colorDistance(o, c) > 60))].slice(0, count);
  }
  return colors;
}

/* ─── paletas prontas ────────────────────────────────────────── */

export interface PresetPalette { id: string; nome: string; colors: [string, string] }

export const PRESET_PALETTES: PresetPalette[] = [
  { id: 'azul-corporativo', nome: 'Azul corporativo', colors: ['#2563eb', '#0ea5e9'] },
  { id: 'marinho-ouro', nome: 'Marinho e ouro', colors: ['#1e3a8a', '#d4a017'] },
  { id: 'esmeralda', nome: 'Esmeralda', colors: ['#059669', '#34d399'] },
  { id: 'verde-natureza', nome: 'Verde natureza', colors: ['#15803d', '#a3e635'] },
  { id: 'por-do-sol', nome: 'Pôr do sol', colors: ['#f97316', '#ec4899'] },
  { id: 'roxo-premium', nome: 'Roxo premium', colors: ['#7c3aed', '#c026d3'] },
  { id: 'vermelho-intenso', nome: 'Vermelho intenso', colors: ['#dc2626', '#f97316'] },
  { id: 'rosa-moderno', nome: 'Rosa moderno', colors: ['#db2777', '#fb7185'] },
  { id: 'turquesa', nome: 'Turquesa', colors: ['#0d9488', '#22d3ee'] },
  { id: 'grafite-laranja', nome: 'Grafite e laranja', colors: ['#334155', '#f97316'] },
  { id: 'vinho', nome: 'Vinho', colors: ['#9f1239', '#e11d48'] },
  { id: 'dourado', nome: 'Dourado elegante', colors: ['#b45309', '#fbbf24'] },
  { id: 'oceano', nome: 'Oceano', colors: ['#0369a1', '#14b8a6'] },
  { id: 'cafe', nome: 'Café', colors: ['#78350f', '#d6a77a'] },
  { id: 'lavanda', nome: 'Lavanda', colors: ['#8b5cf6', '#f0abfc'] },
  { id: 'preto-branco', nome: 'Preto e branco', colors: ['#18181b', '#71717a'] },
];

/** Cores rápidas do seletor (variedade ampla, matizes e tons). */
export const QUICK_SWATCHES: string[] = [
  '#ffffff', '#f4f4f5', '#d4d4d8', '#71717a', '#27272a', '#000000',
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#2997ff', '#22c55e',
  '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#78350f',
];

/* ─── tema completo a partir da paleta ───────────────────────── */

export type ThemeMode = 'dark' | 'light' | 'brand';

export const THEME_MODES: { id: ThemeMode; label: string; desc: string }[] = [
  { id: 'dark', label: 'Escuro', desc: 'Fundo escuro com a cor da marca em destaque' },
  { id: 'light', label: 'Claro', desc: 'Fundo claro e limpo com a cor da marca' },
  { id: 'brand', label: 'Marca', desc: 'O fundo usa as cores da sua marca' },
];

export interface ThemeTokens {
  primary: string;
  secondary: string;
  /** Valor para __wallpaper (degradê CSS em hex). */
  wallpaper: string;
  /** Fundo claro? (define o texto automático escuro/claro) */
  light: boolean;
  /** '' = automática (o perfil escolhe pelo fundo). */
  nameColor: string;
  bioColor: string;
  mainTextColor: string;
  labelColor: string;
  buttonColor: string;
  /** Texto do botão (calculado; o perfil usa readableText(buttonColor)). */
  buttonText: string;
  appsColor: string;
}

function shiftHue(hex: string, deg: number, dl = 0): string {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex(h + deg, s, clamp(l + dl, 0.12, 0.88));
}

export function buildTheme(primaryIn: string, secondaryIn: string, mode: ThemeMode): ThemeTokens {
  const primary = normHex(primaryIn) || '#4DB5FF';
  let secondary = normHex(secondaryIn) || shiftHue(primary, 32);
  if (colorDistance(primary, secondary) < 45) secondary = shiftHue(primary, 35, 0.06);

  const p = hexToHsl(primary);
  const s = hexToHsl(secondary);

  let wallpaper: string;
  if (mode === 'dark') {
    const a = hslToHex(p.h, clamp(p.s * 0.55, 0.12, 0.55), 0.11);
    const b = hslToHex(s.h, clamp(s.s * 0.5, 0.1, 0.5), 0.06);
    wallpaper = `linear-gradient(160deg, ${a} 0%, ${b} 100%)`;
  } else if (mode === 'light') {
    const a = hslToHex(p.h, clamp(p.s * 0.9, 0.25, 0.9), 0.97);
    const b = hslToHex(s.h, clamp(s.s * 0.9, 0.25, 0.9), 0.92);
    wallpaper = `linear-gradient(160deg, ${a} 0%, ${b} 100%)`;
  } else {
    // Fundo com as cores da marca. Se o fundo é "escuro" para o perfil (texto branco), escurece até o texto
    // branco ficar legível (contraste ≥ 4.5) — assim verde/laranja/ciano vivos não deixam o texto ilegível.
    let la = clamp(p.l, 0.28, 0.55);
    let lb = clamp(s.l * 0.75, 0.2, 0.5);
    const stops = () => [hslToHex(p.h, clamp(p.s, 0.35, 0.9), la), hslToHex(s.h, clamp(s.s, 0.35, 0.9), lb)];
    for (let i = 0; i < 14; i++) {
      const [a, b] = stops();
      const css = `linear-gradient(135deg, ${a} 0%, ${b} 100%)`;
      if (isLightBackground(css) || worstContrast('#ffffff', [a, b]) >= 4.5) break;
      la = Math.max(0.12, la - 0.03);
      lb = Math.max(0.1, lb - 0.03);
    }
    const [a, b] = stops();
    wallpaper = `linear-gradient(135deg, ${a} 0%, ${b} 100%)`;
  }

  const light = isLightBackground(wallpaper);
  const samples = backgroundSamples(wallpaper);

  let buttonColor: string;
  if (mode === 'brand') {
    buttonColor = light ? INK : '#ffffff';
  } else {
    buttonColor = primary;
    if (worstContrast(buttonColor, samples) < 3) buttonColor = secondary;
    if (worstContrast(buttonColor, samples) < 3) buttonColor = ensureContrast(primary, samples, 3);
    // O texto do botão também precisa ser legível (≥ 4.5): ajusta o tom do botão se preciso.
    const fg = readableText(buttonColor);
    if (contrastRatio(fg, buttonColor) < 4.5) {
      const adjusted = ensureContrast(buttonColor, fg, 4.5);
      buttonColor = worstContrast(adjusted, samples) >= 3 ? adjusted : (light ? INK : '#ffffff');
    }
  }

  return {
    primary,
    secondary,
    wallpaper,
    light,
    nameColor: '',
    bioColor: '',
    mainTextColor: '',
    labelColor: '',
    buttonColor,
    buttonText: readableText(buttonColor),
    appsColor: mode === 'brand' ? '' : primary,
  };
}

/** Uma cor de apresentação de um degradê/hex para miniaturas (ex.: fundo do preview). */
export function previewBackground(wallpaper: string): string {
  return wallpaper;
}
