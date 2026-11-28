/**
 * Fonte única de verdade das cores do perfil.
 *
 * O cliente define só a IDENTIDADE: cor principal, cor secundária e o estilo (escuro / claro / marca).
 * Todo o resto (fundo, botões, texto do botão, apps, superfície do card) é DERIVADO daqui, ao vivo —
 * tanto no perfil público quanto na prévia do editor. Por isso uma cor nunca "quebra" a outra: mudou a
 * marca, tudo acompanha.
 *
 * Ajustes manuais continuam possíveis (fundo, botões, apps, textos) e têm PRIORIDADE sobre o automático.
 * Perfis antigos (sem `__palette.auto`) não mudam em nada.
 */
import { backgroundSamples } from './background';
import { buildTheme, hexToRgb, mix, normHex, rgbToHex, type ThemeMode, type ThemeTokens } from './palette';

export interface PaletteMeta {
  /** true = o sistema deriva as cores a partir de primária/secundária + estilo. */
  auto?: boolean;
  mode?: ThemeMode;
  /** Cores da marca (logo/paleta) — só para sugestões no editor. */
  colors?: string[];
  source?: 'logo' | 'preset' | 'manual';
}

export interface ResolveInput {
  primary?: string;
  secondary?: string;
  wallpaper?: string;
  buttonColor?: string;
  appsColor?: string;
  palette?: PaletteMeta | null;
}

export interface ResolvedColors {
  primary: string;
  secondary: string;
  /** Fundo efetivo: ajuste manual > fundo do tema automático > '' (padrão da categoria). */
  wallpaper: string;
  buttonColor: string;
  appsColor: string;
  auto: boolean;
  mode: ThemeMode | null;
  theme: ThemeTokens | null;
}

const MODES: ThemeMode[] = ['dark', 'light', 'brand'];
export const isThemeMode = (v: unknown): v is ThemeMode => typeof v === 'string' && (MODES as string[]).includes(v);

export function resolveProfileColors(i: ResolveInput): ResolvedColors {
  const primary = i.primary || '#4DB5FF';
  const secondary = i.secondary || '#86D10A';
  const mode = i.palette?.auto && isThemeMode(i.palette.mode) ? i.palette.mode : null;
  const theme = mode ? buildTheme(primary, secondary, mode) : null;
  return {
    primary,
    secondary,
    wallpaper: i.wallpaper || theme?.wallpaper || '',
    buttonColor: i.buttonColor || theme?.buttonColor || primary,
    appsColor: i.appsColor || theme?.appsColor || '',
    auto: !!mode,
    mode,
    theme,
  };
}

/**
 * Superfície do card "sólido"/"aurora": a cor do fundo levemente clareada (tema claro) ou escurecida
 * (tema escuro), mantendo o matiz — em vez de branco/preto puros que destoam de fundos coloridos.
 */
export function cardSurface(wallpaperValue: string, light: boolean): string {
  const samples = backgroundSamples(wallpaperValue);
  const rgb = samples.map(hexToRgb);
  const avg = rgbToHex(
    rgb.reduce((a, c) => a + c[0], 0) / rgb.length,
    rgb.reduce((a, c) => a + c[1], 0) / rgb.length,
    rgb.reduce((a, c) => a + c[2], 0) / rgb.length,
  );
  return normHex(light ? mix(avg, '#ffffff', 0.72) : mix(avg, '#000000', 0.3)) || (light ? '#ffffff' : '#101014');
}
