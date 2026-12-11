import { useCallback, useEffect, useMemo, useState } from 'react';

import FreeBioView from '../FreeBioView';
import ResetDesignButton from '../../ResetDesignButton';
import EditorFrame, { SaveControl, type FrameGroup } from '../../editor/EditorFrame';
import { SECTION_GROUPS, isSectionId, type SectionId } from './sections';
import { useBioDraft } from './useBioDraft';
import { useStudio } from './useStudio';
import ProfileSection from './ProfileSection';
import LinksSection from './LinksSection';
import HoursSection from './HoursSection';
import PublishSection from './PublishSection';
import { AppearanceSection, ButtonsSection, LayoutSection, PhotoSection, TypographySection } from './CustomizeSections';

/* ───────── Shell: usa o mesmo quadro de todos os editores (components/editor/EditorFrame) ───────── */

export default function EditorShell({ product }: { product: any }) {
  const d = useBioDraft(product);
  const studio = useStudio(d);

  const initial = (): SectionId => {
    const h = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
    return isSectionId(h) ? h : 'perfil';
  };
  const [active, setActive] = useState<SectionId>(initial);

  const go = useCallback((id: string) => {
    if (!isSectionId(id)) return;
    setActive(id);
    try { window.history.replaceState(null, '', `#${id}`); } catch { /* sem history */ }
  }, []);

  // Hash vindo de fora (botão voltar, link salvo)
  useEffect(() => {
    const onHash = () => { const h = window.location.hash.replace('#', ''); if (isSectionId(h)) setActive(h); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const groups: FrameGroup[] = useMemo(() => SECTION_GROUPS.map(g => ({
    id: g.id,
    label: g.label,
    items: g.items.map(s => ({ id: s.id, label: s.label, hint: s.hint, icon: s.icon, tint: s.tint, })),
  })), [d.data]);

  const body = (() => {
    switch (active) {
      case 'perfil': return <ProfileSection d={d} />;
      case 'links': return <LinksSection d={d} />;
      case 'horarios': return <HoursSection d={d} />;
      case 'aparencia': return <AppearanceSection d={d} studio={studio} />;
      case 'botoes': return <ButtonsSection d={d} studio={studio} />;
      case 'layout': return <LayoutSection d={d} />;
      case 'foto': return <PhotoSection d={d} />;
      case 'tipografia': return <TypographySection d={d} />;
      case 'publicar': return <PublishSection d={d} product={product} />;
    }
  })();

  return (
    <EditorFrame
      title="Meu link na bio"
      openHref={`/u/${product.slug}`}
      groups={groups}
      active={active}
      onSelect={go}
      actions={(
        <>
          <ResetDesignButton onConfirm={d.resetAppearance} />
          <SaveControl status={d.status} lastSavedAt={d.lastSavedAt} onSave={() => void d.saveNow()} />
        </>
      )}
      renderPreview={() => <FreeBioView data={d.data} preview showBrand={!d.pro} showSocial={d.pro} verified={product?.verified === true} />}
    >
      {body}
    </EditorFrame>
  );
}
