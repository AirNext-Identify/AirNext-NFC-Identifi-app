import { useId } from 'react';

/**
 * Selo de conta verificada: rosácea de 24 pontas com check de pontas retas (mesmo desenho do selo de referência),
 * gerada por fórmula para ficar perfeitamente simétrica e nítida em qualquer tamanho. Viewbox 24×24.
 */
const SEAL_PATH = (() => {
  const TEETH = 24, PER = 12, R_TIP = 11.92, R_VALLEY = 10.7;
  const pts: string[] = [];
  for (let i = 0; i < TEETH * PER; i++) {
    const t = (i / (TEETH * PER)) * Math.PI * 2;
    const w = (1 + Math.cos(TEETH * t)) / 2;                // 1 na ponta, 0 no vale
    const r = R_VALLEY + (R_TIP - R_VALLEY) * Math.pow(w, 1.35);
    const a = t - Math.PI / 2;                              // uma ponta aponta para cima
    pts.push(`${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')}Z`;
})();

interface Props {
  /** Lado em px (o selo é quadrado). */
  size?: number;
  /** Cor do check. Padrão branco. */
  checkColor?: string;
  className?: string;
  /** Texto para leitores de tela / dica ao passar o mouse. */
  title?: string;
  style?: React.CSSProperties;
}

/**
 * Selo azul de conta verificada. Só deve ser renderizado quando products.verified === true
 * (nunca a partir de profile_data, que o dono pode editar).
 */
export function VerifiedBadge({ size = 20, checkColor = '#fff', className, title = 'Conta verificada', style }: Props) {
  const gid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={title}
      className={className} style={{ display: 'inline-block', flexShrink: 0, ...style }}
    >
      <title>{title}</title>
      <defs>
        <linearGradient id={`vb-${gid}`} x1="4" y1="1" x2="20" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2fb0ff" />
          <stop offset="1" stopColor="#0a86ee" />
        </linearGradient>
      </defs>
      <path d={SEAL_PATH} fill={`url(#vb-${gid})`} />
      <path d="M7.55 10.75 L11.4 14.85 L16.7 9.45" fill="none" stroke={checkColor} strokeWidth="2.7" strokeLinecap="butt" strokeLinejoin="miter" strokeMiterlimit="4" />
    </svg>
  );
}

interface PillProps {
  /** Fundo da página claro? (ajusta cores do texto e da borda). */
  light?: boolean;
  /** Sobre foto/imagem escura (vidro branco, texto branco). */
  onDark?: boolean;
  size?: number;
  className?: string;
  label?: string;
}

/**
 * Selo + a palavra “Verificado”, na horizontal e sem fundo nem borda. Fica logo abaixo do nome do perfil.
 */
export function VerifiedPill({ light = false, onDark = false, size = 18, className = '', label = 'Verificado' }: PillProps) {
  const color = onDark ? '#ffffff' : light ? '#0a5fb4' : '#9ad6ff';
  const shadow = onDark ? '0 1px 6px rgba(0,0,0,0.45)' : undefined;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[13px] font-semibold leading-none tracking-wide ${className}`}
      style={{ color, textShadow: shadow }}
      title="Conta verificada pela equipe AirNext"
    >
      <VerifiedBadge size={size} title="Conta verificada" />
      {label}
    </span>
  );
}

export default VerifiedBadge;
