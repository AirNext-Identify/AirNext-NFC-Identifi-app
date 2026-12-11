/**
 * Banner do perfil Business. Salvo em profile_data.__banner (sem migração de banco).
 * Perfil sem o campo continua exatamente como antes: foto de capa 3:1, centralizada.
 * O modelo base ("degrade") é o mesmo degradê de capa do Link na Bio.
 */
import { normHex } from './palette';

export type BannerModel = 'foto' | 'degrade' | 'aurora' | 'diagonal' | 'ondas' | 'pontos';
export type BannerFormat = '3:1' | '2:1' | '16:9';
export type BannerFocus = 'top' | 'center' | 'bottom';

export interface BannerConfig {
  modelo: BannerModel;
  formato: BannerFormat;
  foco: BannerFocus;
  /** Escurecimento sobre o banner, 0 a 80. */
  escurecer: number;
}

export const DEFAULT_BANNER: BannerConfig = { modelo: 'foto', formato: '3:1', foco: 'center', escurecer: 70 };

export const BANNER_MODELS: { id: BannerModel; label: string }[] = [
  { id: 'foto', label: 'Sua foto' },
  { id: 'degrade', label: 'Degradê' },
  { id: 'aurora', label: 'Aurora' },
  { id: 'diagonal', label: 'Diagonal' },
  { id: 'ondas', label: 'Ondas' },
  { id: 'pontos', label: 'Pontos' },
];
export const BANNER_FORMATS: { id: BannerFormat; label: string; ratio: number }[] = [
  { id: '3:1', label: 'Faixa', ratio: 3 },
  { id: '2:1', label: 'Média', ratio: 2 },
  { id: '16:9', label: 'Alta', ratio: 16 / 9 },
];
export const BANNER_FOCUS: { id: BannerFocus; label: string }[] = [
  { id: 'top', label: 'Topo' },
  { id: 'center', label: 'Centro' },
  { id: 'bottom', label: 'Base' },
];

export function parseBanner(raw: unknown): BannerConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<BannerConfig>;
  const n = Number(r.escurecer);
  return {
    modelo: BANNER_MODELS.some(m => m.id === r.modelo) ? r.modelo! : DEFAULT_BANNER.modelo,
    formato: BANNER_FORMATS.some(f => f.id === r.formato) ? r.formato! : DEFAULT_BANNER.formato,
    foco: BANNER_FOCUS.some(f => f.id === r.foco) ? r.foco! : DEFAULT_BANNER.foco,
    escurecer: Number.isFinite(n) && r.escurecer !== undefined ? Math.max(0, Math.min(80, n)) : DEFAULT_BANNER.escurecer,
  };
}

export const bannerRatio = (c: BannerConfig) => BANNER_FORMATS.find(f => f.id === c.formato)!.ratio;

/** Há algo para mostrar? (foto enviada ou um modelo gerado) */
export const hasBanner = (c: BannerConfig, capa?: string) => c.modelo !== 'foto' || !!capa;

/** Fundo CSS dos modelos gerados, a partir das cores da marca. */
export function bannerBackground(modelo: BannerModel, primary: string, secondary: string): string {
  const a = normHex(primary) || '#4db5ff';
  const b = normHex(secondary) || a;
  switch (modelo) {
    case 'aurora':
      return `radial-gradient(60% 120% at 15% 20%, ${a} 0%, transparent 70%), radial-gradient(55% 110% at 85% 80%, ${b} 0%, transparent 70%), #07121f`;
    case 'diagonal':
      return `linear-gradient(115deg, ${a} 0 46%, ${b} 46% 64%, #07121f 64%)`;
    case 'ondas':
      return `radial-gradient(90% 110% at 15% 100%, ${a} 0 55%, transparent 55.5%), radial-gradient(90% 100% at 85% 100%, ${b} 0 65%, transparent 65.5%), #07121f`;
    case 'pontos':
      return `radial-gradient(rgba(255,255,255,0.35) 1.2px, transparent 1.6px) 0 0 / 14px 14px, linear-gradient(135deg, ${a}, ${b})`;
    default:
      return `linear-gradient(135deg, ${a}, ${b})`;
  }
}
