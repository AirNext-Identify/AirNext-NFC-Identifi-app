/**
 * Logo no lugar da foto de perfil (Perfil completo).
 *
 * Tudo vive em `profile_data` (sem migração de banco):
 *   __logoUrl    URL pública da imagem do logo (PNG com fundo transparente de preferência)
 *   __logoUse    false = guarda o logo mas volta a mostrar a foto (padrão: ligado)
 *   __logoScale  tamanho em % (20–200, padrão 100)
 *   __logoX/__logoY  deslocamento em % do próprio logo (-60 a 60, padrão 0)
 *   __logoFrame  true = mantém a moldura da foto (borda, forma e fundo colorido); padrão: sem moldura
 *
 * Perfis antigos (campos ausentes) continuam exatamente como eram.
 */
import type { CSSProperties } from 'react';

export interface LogoAvatar {
  url: string;
  scale: number;
  x: number;
  y: number;
  frame: boolean;
}

export const LOGO_SCALE_MIN = 20;
export const LOGO_SCALE_MAX = 200;
export const LOGO_OFFSET_MAX = 60;

const clamp = (v: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};
const httpUrl = (v: unknown): string => (typeof v === 'string' && /^https?:\/\//i.test(v.trim()) ? v.trim() : '');

/** Config do logo já validada (mesmo sem estar ligado), ou null se não há logo. */
export function readLogoConfig(d: Record<string, any> | null | undefined): LogoAvatar | null {
  const url = httpUrl(d?.__logoUrl);
  if (!url) return null;
  return {
    url,
    scale: clamp(d?.__logoScale, LOGO_SCALE_MIN, LOGO_SCALE_MAX, 100),
    x: clamp(d?.__logoX, -LOGO_OFFSET_MAX, LOGO_OFFSET_MAX, 0),
    y: clamp(d?.__logoY, -LOGO_OFFSET_MAX, LOGO_OFFSET_MAX, 0),
    frame: d?.__logoFrame === true,
  };
}

/** Logo que deve aparecer no perfil agora (existe e está ligado). */
export function readActiveLogo(d: Record<string, any> | null | undefined): LogoAvatar | null {
  if (d?.__logoUse === false) return null;
  return readLogoConfig(d);
}

/** Posição/zoom aplicados à imagem do logo. `translate` em % usa o tamanho da própria imagem. */
export function logoTransform(l: Pick<LogoAvatar, 'x' | 'y'>, extraScale = 1): string {
  return `translate(${l.x}%, ${l.y}%) scale(${extraScale})`;
}

/** Estilo da imagem quando o logo aparece SEM moldura: a largura segue o tamanho do avatar da página. */
export function frameless(l: LogoAvatar, widthVar = 'var(--aw, 7rem)'): CSSProperties {
  return {
    width: `calc(${widthVar} * ${l.scale / 100})`,
    maxWidth: '100%',
    maxHeight: `calc(${widthVar} * 2)`,
    height: 'auto',
    objectFit: 'contain',
    transform: logoTransform(l),
  };
}

/** Estilo da imagem quando o logo fica DENTRO da moldura da foto: o tamanho é um zoom dentro do quadro. */
export function framed(l: LogoAvatar): CSSProperties {
  return {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    transform: logoTransform(l, l.scale / 100),
  };
}

/* ───────── Imagem: carregar, reduzir e remover fundo (tudo no navegador) ───────── */

const MAX_EDGE = 900;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não consegui abrir essa imagem.'));
    img.src = src;
  });
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
    r.readAsDataURL(file);
  });
}

function drawScaled(img: HTMLImageElement): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const k = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * k));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * k));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Seu navegador não permite editar imagens.');
  ctx.drawImage(img, 0, 0, w, h);
  return { canvas, ctx };
}

/** Cor de fundo estimada: a cor mais comum nas bordas da imagem. */
function dominantEdgeColor(px: Uint8ClampedArray, w: number, h: number): [number, number, number] {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  const add = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    if (px[i + 3] < 200) return;
    const key = ((px[i] >> 4) << 8) | ((px[i + 1] >> 4) << 4) | (px[i + 2] >> 4);
    const b = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    b.n++; b.r += px[i]; b.g += px[i + 1]; b.b += px[i + 2];
    buckets.set(key, b);
  };
  for (let x = 0; x < w; x++) { add(x, 0); add(x, h - 1); }
  for (let y = 0; y < h; y++) { add(0, y); add(w - 1, y); }
  let best: { n: number; r: number; g: number; b: number } | null = null;
  buckets.forEach(b => { if (!best || b.n > best.n) best = b; });
  if (!best) return [255, 255, 255];
  const b = best as { n: number; r: number; g: number; b: number };
  return [b.r / b.n, b.g / b.n, b.b / b.n];
}

/** Já tem transparência nas bordas? Então não há fundo para tirar. */
function alreadyTransparent(px: Uint8ClampedArray, w: number, h: number): boolean {
  let total = 0; let clear = 0;
  const probe = (x: number, y: number) => { total++; if (px[(y * w + x) * 4 + 3] < 40) clear++; };
  for (let x = 0; x < w; x += 2) { probe(x, 0); probe(x, h - 1); }
  for (let y = 0; y < h; y += 2) { probe(0, y); probe(w - 1, y); }
  return total > 0 && clear / total > 0.9;
}

/** Recorta as margens totalmente transparentes (deixa um respiro pequeno). */
function trimTransparent(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  const { width: w, height: h } = canvas;
  const px = ctx.getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] > 12) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return canvas; // nada visível: mantém como está
  const pad = Math.round(Math.max(w, h) * 0.015);
  const x0 = Math.max(0, minX - pad); const y0 = Math.max(0, minY - pad);
  const x1 = Math.min(w - 1, maxX + pad); const y1 = Math.min(h - 1, maxY + pad);
  const cw = x1 - x0 + 1; const ch = y1 - y0 + 1;
  if (cw >= w - 2 && ch >= h - 2) return canvas;
  const out = document.createElement('canvas');
  out.width = cw; out.height = ch;
  out.getContext('2d')?.drawImage(canvas, x0, y0, cw, ch, 0, 0, cw, ch);
  return out;
}

export interface RemoveBgResult { dataUrl: string; removedPct: number; alreadyTransparent: boolean }

/**
 * Remove o fundo liso: parte das bordas e apaga só a região CONECTADA que tem a cor do fundo.
 * Assim o miolo do logo (ex.: letras brancas dentro de um círculo) é preservado, e as bordas ganham
 * um degradê curto de transparência para não ficar serrilhado.
 * `tolerance` (4–120): quanto maior, mais cores parecidas com o fundo são apagadas.
 */
export async function removeBackground(src: string, tolerance = 40): Promise<RemoveBgResult> {
  const img = await loadImage(src);
  const { canvas, ctx } = drawScaled(img);
  const w = canvas.width; const h = canvas.height;
  let data: ImageData;
  try { data = ctx.getImageData(0, 0, w, h); } catch { throw new Error('Essa imagem não pode ser editada aqui. Envie o arquivo do aparelho de novo.'); }
  const px = data.data;

  if (alreadyTransparent(px, w, h)) {
    return { dataUrl: trimTransparent(canvas).toDataURL('image/png'), removedPct: 0, alreadyTransparent: true };
  }

  const [br, bg, bb] = dominantEdgeColor(px, w, h);
  const dist = (i: number) => Math.hypot(px[i] - br, px[i + 1] - bg, px[i + 2] - bb);
  const tol = Math.min(120, Math.max(4, tolerance));
  const feather = Math.max(10, tol * 0.5);

  const isBg = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  const seed = (x: number, y: number) => {
    const p = y * w + x;
    if (isBg[p]) return;
    if (px[p * 4 + 3] < 20 || dist(p * 4) <= tol) { isBg[p] = 1; stack[sp++] = p; }
  };
  for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
  for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }

  while (sp > 0) {
    const p = stack[--sp];
    const x = p % w; const y = (p - x) / w;
    const n = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
    for (let k = 0; k < 4; k++) {
      const q = n[k];
      if (q < 0 || isBg[q]) continue;
      if (px[q * 4 + 3] < 20 || dist(q * 4) <= tol) { isBg[q] = 1; stack[sp++] = q; }
    }
  }

  let removed = 0;
  for (let p = 0; p < isBg.length; p++) {
    if (isBg[p]) { px[p * 4 + 3] = 0; removed++; continue; }
    // pixel de borda: encosta no fundo apagado → alfa proporcional à distância da cor do fundo
    const x = p % w; const y = (p - x) / w;
    const touches = (x > 0 && isBg[p - 1]) || (x < w - 1 && isBg[p + 1]) || (y > 0 && isBg[p - w]) || (y < h - 1 && isBg[p + w]);
    if (touches) {
      const d = dist(p * 4);
      if (d < tol + feather) px[p * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, (d - tol) / feather)));
    }
  }
  ctx.putImageData(data, 0, 0);
  return { dataUrl: trimTransparent(canvas).toDataURL('image/png'), removedPct: Math.round((removed / (w * h)) * 100), alreadyTransparent: false };
}

/** Reduz a imagem (lado maior ≤ 900 px) e devolve PNG, preservando transparência. */
export async function normalizeLogo(src: string): Promise<string> {
  const img = await loadImage(src);
  const { canvas } = drawScaled(img);
  return canvas.toDataURL('image/png');
}
