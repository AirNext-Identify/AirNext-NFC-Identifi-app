/**
 * Formato da foto de perfil e layout do topo do perfil público.
 * Guardados em `profile_data.__avatarShape` e `profile_data.__headerStyle` (sem migração de banco).
 * Perfis antigos (campos ausentes) continuam exatamente como eram: foto "arredondada" + topo "capa".
 */
export type AvatarShape = 'rounded' | 'circle' | 'portrait';
export type HeaderStyle = 'cover' | 'clean' | 'hero';

export const AVATAR_SHAPES: { id: AvatarShape; label: string; desc: string }[] = [
  { id: 'rounded', label: 'Arredondada', desc: 'Quadrada, cantos do perfil' },
  { id: 'circle', label: 'Círculo', desc: 'Clássica e centrada' },
  { id: 'portrait', label: 'Retrato', desc: 'Retângulo em pé 4:5' },
];

export const HEADER_STYLES: { id: HeaderStyle; label: string; desc: string }[] = [
  { id: 'cover', label: 'Capa + foto', desc: 'Capa larga com a foto sobreposta' },
  { id: 'clean', label: 'Limpo', desc: 'Foto grande no centro, sem capa' },
  { id: 'hero', label: 'Foto em destaque', desc: 'Foto em tela cheia no topo' },
];

export const normAvatarShape = (v: unknown): AvatarShape =>
  v === 'circle' || v === 'portrait' ? v : 'rounded';

export const normHeaderStyle = (v: unknown): HeaderStyle =>
  v === 'clean' || v === 'hero' ? v : 'cover';

/** Raio da foto: círculo é sempre total; os demais seguem o raio escolhido no perfil. */
export function avatarRadius(shape: AvatarShape, baseRadius: string): string {
  return shape === 'circle' ? '9999px' : baseRadius;
}

/** Tamanho (Tailwind) da foto no perfil público. `clean` usa uma foto maior. */
export function avatarSizeClass(shape: AvatarShape, style: HeaderStyle): string {
  const big = style === 'clean';
  if (shape === 'portrait') {
    return big
      ? 'w-32 h-40 sm:w-40 sm:h-52 md:w-44 md:h-56'
      : 'w-28 h-36 sm:w-36 sm:h-44 md:w-40 md:h-52';
  }
  return big
    ? 'w-32 h-32 sm:w-40 sm:h-40 md:w-44 md:h-44'
    : 'w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40';
}
