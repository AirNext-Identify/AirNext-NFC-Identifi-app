import { useEffect } from 'react';

import FreeBioView from './FreeBioView';
import { isProBio, pickFreeBioData } from '../../lib/freeBio';
import { recordVisit } from '../../lib/publicApi';

/** Página pública do link na bio grátis (usada por /u/:slug quando o perfil é do tipo grátis). */
export default function FreeBioPublic({ product }: { product: any }) {
  const pro = isProBio(product);
  const data = pickFreeBioData(product.profileData, pro);

  useEffect(() => {
    const prev = document.title;
    document.title = `${data.nome || 'Link na bio'} | AirNext`;
    return () => { document.title = prev; };
  }, [data.nome]);

  return (
    <FreeBioView
      data={data}
      showBrand={!pro}
      showSocial={pro}
      onLinkClick={id => { void recordVisit(product.id, 'link', `bio-link:${id}`).catch(() => {}); }}
    />
  );
}
