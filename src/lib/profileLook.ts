import { Baby, Briefcase, HeartHandshake, Link2, PawPrint, Puzzle, UserRound, type LucideIcon } from 'lucide-react';
import { isLinkBio } from './freeBio';

/** Cor e ícone de cada categoria de perfil (nada de azul genérico: cada categoria tem a sua identidade). */
export const CAT_LOOK: Record<string, { icon: LucideIcon; gradient: string }> = {
  PERSONAL: { icon: UserRound, gradient: 'from-violet-500 to-purple-600' },
  BUSINESS: { icon: Briefcase, gradient: 'from-amber-500 to-orange-600' },
  PET: { icon: PawPrint, gradient: 'from-orange-400 to-rose-500' },
  KIDS: { icon: Baby, gradient: 'from-pink-500 to-rose-500' },
  SENIOR: { icon: HeartHandshake, gradient: 'from-teal-500 to-emerald-600' },
  TEA: { icon: Puzzle, gradient: 'from-lime-500 to-green-600' },
};

export function profileLook(p: { category?: string | null; loteName?: string | null }): { icon: LucideIcon; gradient: string } {
  const base = CAT_LOOK[p.category || 'PERSONAL'] || CAT_LOOK.PERSONAL;
  return isLinkBio(p) && (p.category || 'PERSONAL') === 'PERSONAL' ? { ...base, icon: Link2 } : base;
}
