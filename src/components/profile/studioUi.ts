/** Classes compartilhadas dos estúdios (ícones e banner), no padrão do Link na Bio: seleção em branco. */
export const chipCls = (on: boolean) =>
  `min-h-[40px] touch-manipulation rounded-xl border px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 ${on
    ? 'border-white bg-white text-zinc-900'
    : 'border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white'}`;

export const labelCls = 'mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500';
