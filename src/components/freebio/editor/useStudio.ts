import { useMemo } from 'react';

import { useToast } from '../../Toast';
import { backgroundSamples, isLightBackground } from '../../../lib/background';
import { normHex, worstContrast } from '../../../lib/palette';
import { isThemeMode, resolveProfileColors, type PaletteMeta } from '../../../lib/profileTheme';
import type { VisualPreset } from '../../../lib/visualPresets';
import type { FreeBioButtonStyle, FreeBioData } from '../../../lib/freeBio';
import type { IdentityChange } from '../../profile/PaletteStudio';
import type { BioDraft } from './useBioDraft';

const btnFromPreset = (id: string): FreeBioButtonStyle => (id === 'rounded-full' ? 'pill' : id === 'rounded-2xl' ? 'round' : 'square');

/**
 * Cores efetivas + ações de cor/fundo/tema do link na bio.
 * Reaproveita as mesmas regras do Perfil completo (paleta, contraste, temas) para os dois
 * editores se comportarem igual.
 */
export function useStudio(draft: BioDraft) {
  const { data, set, setData, setDesign } = draft;
  const toast = useToast();

  return useMemo(() => {
    const palette: PaletteMeta = data.__palette && typeof data.__palette === 'object' ? data.__palette : {};
    const resolved = resolveProfileColors({
      primary: data.__primaryColor, secondary: data.__secondaryColor, wallpaper: data.__wallpaper, buttonColor: data.__buttonColor, palette,
    });
    const bg = resolved.wallpaper || 'linear-gradient(160deg, #0b1b2b 0%, #050b14 100%)';
    const light = isLightBackground(bg);
    const logoColors = (Array.isArray(palette.colors) ? palette.colors : []).map(c => normHex(String(c))).filter(Boolean).slice(0, 8) as string[];
    const brandColors = Array.from(new Set([resolved.primary, resolved.secondary, ...logoColors].map(c => normHex(String(c))).filter(Boolean))).slice(0, 8) as string[];

    /** Troca o fundo; se o botão ficaria ilegível, volta para o automático. */
    const changeWallpaper = (value: string) => {
      const btn = normHex(data.__buttonColor);
      const unreadable = btn && worstContrast(btn, backgroundSamples(value || resolved.theme?.wallpaper || bg)) < 1.6;
      set({ __wallpaper: value || undefined, ...(unreadable ? { __buttonColor: undefined } : {}) });
      if (unreadable) toast.show('A cor do botão voltou para automática para continuar legível sobre o novo fundo.', 'success');
    };

    /** Troca as cores da marca / o modo claro-escuro. */
    const applyIdentity = (next: IdentityChange) => {
      const retheme = next.source !== 'manual' || next.mode !== (palette.auto && isThemeMode(palette.mode) ? palette.mode : null);
      setData((d: FreeBioData) => ({
        ...d,
        __primaryColor: next.primary,
        __secondaryColor: next.secondary,
        ...(retheme ? { __buttonColor: undefined, __wallpaper: undefined } : {}),
        __palette: { auto: true, mode: next.mode, colors: next.colors, source: next.source },
      }));
      if (retheme) setDesign({ bgImage: undefined });
    };

    /** Modelo pronto: aplica cores, fundo, fonte e formato dos botões de uma vez. */
    const applyPreset = (p: VisualPreset) => {
      setData((d: FreeBioData) => ({
        ...d,
        __primaryColor: p.primary,
        __secondaryColor: p.secondary,
        __palette: { auto: true, mode: p.mode, colors: [p.primary, p.secondary], source: 'preset' },
        __wallpaper: p.wallpaper,
        __buttonColor: undefined,
        __buttonStyle: btnFromPreset(p.buttonStyle),
        __layout: { ...(d.__layout || {}), design: { ...(d.__layout?.design || {}), bgImage: undefined, fontBody: p.fontFamily, fontTitle: p.fontFamily } },
      }));
    };

    return { palette, resolved, bg, light, logoColors, brandColors, changeWallpaper, applyIdentity, applyPreset };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.__palette, data.__primaryColor, data.__secondaryColor, data.__wallpaper, data.__buttonColor, data.__buttonStyle]);
}

export type Studio = ReturnType<typeof useStudio>;
