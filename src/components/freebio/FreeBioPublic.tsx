import FreeBioView from './FreeBioView';
import { Seo } from '../Seo';
import { isProBio, pickFreeBioData } from '../../lib/freeBio';
import { recordVisit } from '../../lib/publicApi';

/** Página pública do link na bio (usada por /u/:slug quando o perfil é do tipo grátis ou Pro). */
export default function FreeBioPublic({ product }: { product: any }) {
  const pro = isProBio(product);
  const data = pickFreeBioData(product.profileData, pro);
  const name = data.nome?.trim() || 'Link na bio';
  const desc = data.bio?.trim() || `Todos os links de ${name} em um só lugar.`;

  return (
    <>
      <Seo
        title={name}
        description={desc}
        image={data.foto || (pro ? data.capa : undefined)}
        type="profile"
        brandless
        siteName={name}
        path={typeof window !== 'undefined' ? window.location.pathname : undefined}
      />
      <FreeBioView
        data={data}
        showBrand={!pro}
        showSocial={pro}
        pro={pro}
        onLinkClick={id => { void recordVisit(product.id, 'link', `bio-link:${id}`).catch(() => {}); }}
      />
    </>
  );
}
