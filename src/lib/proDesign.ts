/**
 * Design avançado do perfil completo / link na bio Pro.
 *
 * É o MESMO modelo do link na bio grátis (lib/bioDesign: preenchimento, sombra, fontes, foto…),
 * mas guardado em `profileData.__design`, porque no perfil completo `__layout` já é uma string
 * ("center", …). Sem migração: o perfil completo grava o `form` inteiro. Perfil sem `__design`
 * renderiza exatamente como antes (todos os helpers abaixo devolvem `undefined`/neutro).
 */
import type { CSSProperties } from 'react';
import { resolveDesign, shadowColorOf, buttonShadowCss, SPACINGS, TEXT_SIZES, TITLE_WEIGHTS, PHOTO_SIZES, type BioDesign, type ResolvedDesign } from './bioDesign';
import { getFontOption } from './fonts';
import { legibleText } from './palette';

export const PRO_DESIGN_KEY = '__design';

export const readProDesign = (profileData?: Record<string, any> | null): ResolvedDesign =>
  resolveDesign((profileData && typeof profileData[PRO_DESIGN_KEY] === 'object' ? profileData[PRO_DESIGN_KEY] : undefined) as BioDesign | undefined);

/**
 * Objeto para salvar: só as chaves que o cliente mexeu (sem comparar com o padrão do link na bio,
 * porque os padrões do perfil completo são outros, ex.: cargo sem maiúsculas). `undefined` limpa a chave.
 */
export const packProDesign = (d: BioDesign | undefined): BioDesign | undefined => {
  const out: Record<string, unknown> = {};
  Object.entries(d || {}).forEach(([k, v]) => { if (v !== undefined && v !== '') out[k] = v; });
  return Object.keys(out).length ? (out as BioDesign) : undefined;
};

/** O cliente mexeu em alguma destas chaves? Só então a página muda; do contrário continua como era. */
export const proTouched = (profileData: Record<string, any> | null | undefined, keys: (keyof BioDesign)[]): boolean => {
  const raw = profileData?.[PRO_DESIGN_KEY];
  return !!raw && typeof raw === 'object' && keys.some(k => (raw as any)[k] !== undefined);
};

/** O visitante vê algo diferente do padrão? (para não mexer em nada quando ninguém personalizou) */
export const hasProDesign = (profileData?: Record<string, any> | null): boolean => {
  const raw = profileData?.[PRO_DESIGN_KEY];
  return !!raw && typeof raw === 'object' && Object.keys(raw).length > 0;
};

export interface ProTypography {
  /** Fonte do nome/títulos e do texto; undefined = a do perfil. */
  titleFont?: string;
  bodyFont?: string;
  /** Escala do texto (1 = padrão). */
  scale: number;
  titleWeight: number;
  upperCargo: boolean;
}

export function proTypography(D: ResolvedDesign): ProTypography {
  const body = D.fontBody ? getFontOption(D.fontBody).family : undefined;
  const title = D.fontTitle ? getFontOption(D.fontTitle).family : body;
  return {
    titleFont: title,
    bodyFont: body,
    scale: TEXT_SIZES.find(s => s.id === D.textSize)?.scale ?? 1,
    titleWeight: TITLE_WEIGHTS.find(w => w.id === D.titleWeight)?.css ?? 700,
    upperCargo: D.upperCargo,
  };
}

export const proGap = (D: ResolvedDesign): number => SPACINGS.find(s => s.id === D.spacing)?.gap ?? 12;
export const proPhotoPx = (D: ResolvedDesign): number => PHOTO_SIZES.find(s => s.id === D.photoSize)?.px ?? 112;

export interface ButtonTheme {
  /** Cor do botão (hex), cor do texto sobre ela, texto avulso, borda suave e se o fundo da página é claro. */
  buttonBg: string;
  buttonText: string;
  text: string;
  border: string;
  light: boolean;
  /** Fundo real da página (hex), se conhecido — base para checar a legibilidade dos botões sem preenchimento. */
  pageBg?: string;
}

/**
 * Estilo de um botão conforme preenchimento (cheio, contorno, suave, vidro) e sombra.
 * Mesma regra do link na bio grátis (FreeBioView.boxStyle).
 */
export function proButtonStyle(D: ResolvedDesign, t: ButtonTheme, radius: string, opts: { solidOnly?: boolean } = {}): CSSProperties {
  const hard = shadowColorOf(D, t.light);
  const pageBg = t.pageBg && /^#[0-9a-f]{6}$/i.test(t.pageBg) ? t.pageBg : (t.light ? '#ffffff' : '#0b0b0f');
  const shadow = buttonShadowCss(D, t.light);
  const strong = D.btnShadow === 'hard' ? `2px solid ${hard}` : undefined;
  const base: CSSProperties = { borderRadius: radius, boxShadow: shadow };
  const fill = opts.solidOnly ? 'solid' : D.btnFill;
  if (fill === 'solid') return { ...base, background: t.buttonBg, color: legibleText(D.btnText, t.buttonBg, t.buttonText), border: strong || '1px solid transparent' };
  if (fill === 'outline') return { ...base, background: 'transparent', color: legibleText(D.btnText, pageBg, t.text), border: D.btnShadow === 'hard' ? `2px solid ${hard}` : `2px solid ${t.buttonBg}` };
  if (fill === 'soft') {
    return { ...base, background: `color-mix(in srgb, ${t.buttonBg} ${Math.round(D.surfaceOpacity * 0.3)}%, transparent)`, color: legibleText(D.btnText, pageBg, t.text), border: strong || `1px solid ${t.border}` };
  }
  return {
    ...base,
    background: t.light ? `rgba(255,255,255,${(D.surfaceOpacity / 100) * 0.8})` : `rgba(255,255,255,${0.04 + (D.surfaceOpacity / 100) * 0.16})`,
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
    color: legibleText(D.btnText, pageBg, t.text),
    border: strong || `1px solid ${t.border}`,
  };
}
