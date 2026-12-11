import type { AnchorHTMLAttributes, CSSProperties } from 'react';
import { ChevronRight } from 'lucide-react';
import { StudioTile } from './StudioTile';
import { SPACING_PX, resolveLook, type IconStudioConfig, type SocialModelId } from '../../lib/iconStudio';

export interface SocialModelItem {
  key: string;
  name: string;
  link?: AnchorHTMLAttributes<HTMLAnchorElement> & { 'data-light'?: boolean };
}

/** Modelos "Cartões" e "Blocos": mesmo desenho no perfil público e na prévia (compact). */
export default function SocialModels({ model, items, studio, primary, secondary, light, radius, surface, compact = false }: {
  model: SocialModelId; items: SocialModelItem[]; studio: IconStudioConfig;
  primary: string; secondary: string; light: boolean; radius: string; surface?: CSSProperties; compact?: boolean;
}) {
  const gap = SPACING_PX[studio.espaco || 'md'];
  const cards = model === 'cards';
  const px = compact ? { box: cards ? 22 : 28, icon: cards ? 12 : 16 } : { box: cards ? 46 : 56, icon: cards ? 23 : 28 };
  const text = light ? 'text-zinc-900' : 'text-white';

  return (
    <div className={cards ? 'flex flex-col' : 'grid grid-cols-2'} style={{ gap: compact ? gap / 2 : gap }}>
      {items.map(it => {
        const Tag = it.link ? 'a' : 'div';
        return (
          <Tag
            key={it.key}
            {...it.link}
            className={`${compact ? '' : 'pp-glass pp-social-chip pp-press'} flex min-w-0 items-center ${cards
              ? compact ? 'gap-2 px-2 py-1.5' : 'min-h-[68px] gap-3.5 p-3'
              : compact ? 'flex-col gap-1 px-1 py-2' : 'min-h-[116px] flex-col justify-center gap-2.5 px-3 py-4'}`}
            style={{ ...surface, borderRadius: radius }}
          >
            <StudioTile netKey={it.key} look={resolveLook(studio, studio.redes[it.key])} primary={primary} secondary={secondary} light={light} size={studio.tamanho} boxPx={px.box} iconPx={px.icon} />
            <span className={cards ? 'min-w-0 flex-1 text-left' : 'w-full min-w-0 text-center'}>
              <span className={`block truncate font-bold ${text} ${compact ? 'text-[7px]' : 'text-[15px]'}`}>{it.name}</span>
            </span>
            {cards && <ChevronRight className={`shrink-0 opacity-50 ${text} ${compact ? 'h-2.5 w-2.5' : 'h-[18px] w-[18px]'}`} aria-hidden="true" />}
          </Tag>
        );
      })}
    </div>
  );
}
