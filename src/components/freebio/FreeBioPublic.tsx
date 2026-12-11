import { lazy, Suspense, useEffect, useState } from 'react';

import FreeBioView from './FreeBioView';
import { isProBio, pickFreeBioData } from '../../lib/freeBio';
import { recordVisit } from '../../lib/publicApi';

const AboutAccountSheet = lazy(() => import('../profile/AboutAccountSheet').then(m => ({ default: m.AboutAccountSheet })));
const ReportProfileSheet = lazy(() => import('../profile/ReportProfileSheet').then(m => ({ default: m.ReportProfileSheet })));

/** Página pública do link na bio grátis (usada por /u/:slug quando o perfil é do tipo grátis). */
export default function FreeBioPublic({ product }: { product: any }) {
  const pro = isProBio(product);
  const data = pickFreeBioData(product.profileData, pro);
  const [reportOpen, setReportOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    const prev = document.title;
    document.title = `${data.nome || 'Link na bio'} | AirNext`;
    return () => { document.title = prev; };
  }, [data.nome]);

  return (
    <>
      <FreeBioView
        data={data}
        showBrand={!pro}
        showSocial={pro}
        onReport={() => setReportOpen(true)}
        onAbout={() => setAboutOpen(true)}
        verified={product.verified === true}
        onLinkClick={id => { void recordVisit(product.id, 'link', `bio-link:${id}`).catch(() => {}); }}
      />
      {aboutOpen && (
        <Suspense fallback={null}>
          <AboutAccountSheet open onClose={() => setAboutOpen(false)} product={product} onReport={() => setReportOpen(true)} />
        </Suspense>
      )}
      {reportOpen && (
        <Suspense fallback={null}>
          <ReportProfileSheet open onClose={() => setReportOpen(false)} productId={product.id} slug={product.slug} profileName={data.nome || undefined} category="LINK_BIO" />
        </Suspense>
      )}
    </>
  );
}
