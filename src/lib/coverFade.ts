import type { CSSProperties } from 'react';

/**
 * Degradê que funde a capa com o fundo. Uma só definição para o perfil público, o link na bio e as prévias.
 * Pontos de parada suaves (curva em "S") e totalmente transparente a 96%: a borda inferior da caixa da capa
 * fica sempre 100% invisível, então não sobra linha de divisão entre a capa e o resto da página.
 */
export const COVER_FADE_MASK =
  'linear-gradient(to bottom, #000 0%, #000 34%, rgba(0,0,0,.94) 44%, rgba(0,0,0,.8) 54%, rgba(0,0,0,.58) 64%, rgba(0,0,0,.34) 74%, rgba(0,0,0,.14) 84%, rgba(0,0,0,.04) 91%, transparent 96%)';

export const coverFadeStyle: CSSProperties = {
  WebkitMaskImage: COVER_FADE_MASK,
  maskImage: COVER_FADE_MASK,
  WebkitMaskSize: '100% 100%',
  maskSize: '100% 100%',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat',
};

/** Campos de capa do design (ResolvedDesign). */
export interface CoverGeom { coverH: number; coverTop: number; coverFocus: number; coverBlend: number; coverTopBlend: number }

export const COVER_DEFAULT_BLEND = 66;

/** A capa foi personalizada? Se não, tudo segue exatamente como antes. */
export const coverIsCustom = (D: CoverGeom): boolean =>
  D.coverH > 0 || D.coverTop > 0 || D.coverFocus >= 0 || D.coverBlend !== COVER_DEFAULT_BLEND || D.coverTopBlend > 0;

// Curva em "S" (mesma da máscara original): posição relativa → opacidade.
const CURVE: [number, number][] = [[0, 1], [0.16, 0.94], [0.32, 0.8], [0.48, 0.58], [0.645, 0.34], [0.806, 0.14], [0.919, 0.04], [1, 0]];

/**
 * Máscara da capa: some em degradê no fundo da página (embaixo) e, se pedido, também em cima — assim a capa
 * pode descer na página e se fundir com o fundo, sem linha de corte nenhuma.
 */
export function coverMaskStyle(D: CoverGeom): CSSProperties {
  if (!coverIsCustom(D)) return coverFadeStyle;
  const b = Math.max(0, Math.min(100, D.coverBlend));
  const t = Math.max(0, Math.min(100, D.coverTopBlend));
  const start = 100 - b;
  const end = b === 0 ? 100 : 96;
  const bottom = b === 0
    ? 'linear-gradient(to bottom, #000 0%, #000 100%)'
    : `linear-gradient(to bottom, #000 0%, #000 ${start}%, ${CURVE.slice(1).map(([p, a]) => `rgba(0,0,0,${a}) ${(start + (end - start) * p).toFixed(1)}%`).join(', ')})`;
  const layers = [bottom];
  if (t > 0) {
    layers.push(`linear-gradient(to bottom, ${[...CURVE].reverse().map(([p, a]) => `rgba(0,0,0,${a}) ${(t * (1 - p)).toFixed(1)}%`).join(', ')}, #000 ${t}%)`);
  }
  const mask = layers.join(', ');
  return {
    WebkitMaskImage: mask,
    maskImage: mask,
    WebkitMaskSize: '100% 100%',
    maskSize: '100% 100%',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
    WebkitMaskComposite: 'source-in',
    maskComposite: 'intersect',
  } as CSSProperties;
}

/** Enquadramento vertical da imagem (object-position). */
export const coverObjectPosition = (D: CoverGeom, fallback: string): string =>
  D.coverFocus >= 0 ? `50% ${D.coverFocus}%` : fallback;
