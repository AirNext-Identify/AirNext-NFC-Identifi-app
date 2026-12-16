/**
 * Interruptor no estilo iOS, com contorno (borda) sempre visível — nunca "some" no fundo, claro ou escuro.
 *
 * - `tone="dark"`  (padrão): para painéis escuros. Ligado: trilho branco-gelo + bolinha grafite. Desligado: trilho cinza translúcido + bolinha branca.
 * - `tone="light"`: para superfícies claras. Ligado: trilho grafite + bolinha branca. Desligado: trilho cinza claro + bolinha branca.
 * - `accent`: cor de marca opcional para o trilho ligado (ex.: `var(--ap-btn)`); a bolinha fica branca.
 * - `size`: `md` (52×32, padrão) ou `sm` (40×24). Tamanho fixo e `shrink-0`: nunca amassa na grade.
 *
 * `SwitchVisual` é a versão apenas visual (sem <button>) para usar dentro de elementos já clicáveis.
 */
export type SwitchTone = 'dark' | 'light';
export type SwitchSize = 'md' | 'sm';

const SIZES: Record<SwitchSize, { track: string; knob: string; travel: number }> = {
  md: { track: 'h-8 w-[52px]', knob: 'h-7 w-7', travel: 20 },
  sm: { track: 'h-6 w-10', knob: 'h-5 w-5', travel: 16 },
};

/** Cores resolvidas de trilho, contorno e bolinha para cada tom/estado. */
function paint(checked: boolean, tone: SwitchTone, accent?: string) {
  if (checked && accent) {
    return { track: accent, ring: tone === 'dark' ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.32)', knob: '#ffffff' };
  }
  if (tone === 'light') {
    return checked
      ? { track: '#1d1d1f', ring: '#1d1d1f', knob: '#ffffff' }
      : { track: '#e9e9ea', ring: 'rgba(60,60,67,0.34)', knob: '#ffffff' };
  }
  return checked
    ? { track: '#f5f5f7', ring: 'rgba(255,255,255,0.95)', knob: '#1c1c1e' }
    : { track: 'rgba(120,120,128,0.36)', ring: 'rgba(255,255,255,0.34)', knob: '#ffffff' };
}

interface VisualProps {
  checked: boolean;
  tone?: SwitchTone;
  size?: SwitchSize;
  accent?: string;
  className?: string;
}

function Knob({ checked, tone, size, accent }: Required<Pick<VisualProps, 'checked' | 'tone' | 'size'>> & { accent?: string }) {
  const s = SIZES[size];
  const c = paint(checked, tone, accent);
  return (
    <span
      aria-hidden="true"
      className={`absolute left-0.5 top-0.5 block ${s.knob} rounded-full transition-[transform,background-color] duration-300 ease-[cubic-bezier(.3,.9,.3,1)]`}
      style={{
        backgroundColor: c.knob,
        transform: checked ? `translateX(${s.travel}px)` : 'translateX(0)',
        boxShadow: '0 3px 8px rgba(0,0,0,0.28), 0 1px 1px rgba(0,0,0,0.16), 0 0 0 0.5px rgba(0,0,0,0.12)',
      }}
    />
  );
}

/** Só o desenho do interruptor (use dentro de um botão/label que já recebe o clique). */
export function SwitchVisual({ checked, tone = 'dark', size = 'md', accent, className = '' }: VisualProps) {
  const c = paint(checked, tone, accent);
  return (
    <span
      aria-hidden="true"
      className={`relative inline-block ${SIZES[size].track} shrink-0 rounded-full transition-colors duration-300 ease-out ${className}`}
      style={{ backgroundColor: c.track, boxShadow: `inset 0 0 0 1.5px ${c.ring}` }}
    >
      <Knob checked={checked} tone={tone} size={size} accent={accent} />
    </span>
  );
}

interface SwitchProps extends Omit<VisualProps, 'checked'> {
  checked: boolean;
  onChange: (v: boolean) => void;
  /** Texto para leitores de tela. */
  label: string;
  disabled?: boolean;
}

export function IosSwitch({ checked, onChange, label, disabled, tone = 'dark', size = 'md', accent, className = '' }: SwitchProps) {
  const c = paint(checked, tone, accent);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-block ${SIZES[size].track} shrink-0 rounded-full transition-colors duration-300 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${tone === 'light' ? 'focus-visible:outline-neutral-900' : 'focus-visible:outline-white'} disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      style={{ backgroundColor: c.track, boxShadow: `inset 0 0 0 1.5px ${c.ring}` }}
    >
      <Knob checked={checked} tone={tone} size={size} accent={accent} />
    </button>
  );
}

export default IosSwitch;
