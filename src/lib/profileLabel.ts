import { getSegment, getSegmentDisplayName } from '../config/businessSegments';
import { isLinkBio, isProBio } from './freeBio';

/**
 * Nome de IDENTIFICAÇÃO do perfil no dashboard.
 *   title    → o nome do perfil ("Maria Souza", "Barbearia Jota"); sem nome ainda, cai em "Perfil Pet" · "Negócios · Barbearia"
 *   subtitle → categoria + tipo: "Pessoal · Cartão NFC", "Pet · Plaquinha Pet", "Negócios · Link na bio Pro"…
 */
const CAT_LABEL: Record<string, string> = {
  PERSONAL: 'Pessoal', BUSINESS: 'Negócios', PET: 'Pet', KIDS: 'Kids', SENIOR: 'Sênior', TEA: 'TEA',
};
const TYPE_LABEL: Record<string, string> = {
  CARTAO: 'Cartão NFC', PULSEIRA: 'Pulseira NFC', CHAVEIRO: 'Chaveiro NFC', PLAQUINHA_PET: 'Plaquinha Pet', ETIQUETA: 'Etiqueta NFC',
};

export interface ProfileLabel { title: string; subtitle: string }

export function profileLabel(p: any): ProfileLabel {
  const d = p?.profileData || {};
  const cat = String(p?.category || 'PERSONAL');
  const base = CAT_LABEL[cat] || cat;
  const sub =
    getSegmentDisplayName(getSegment(d.__segment), d.__segmentOutro) ||
    (typeof d.__categoriaPerfil === 'string' ? d.__categoriaPerfil.trim().slice(0, 40) : '');
  const fallback = sub ? `${base} · ${sub}` : `Perfil ${base}`;
  const own = String(d.nomeEmpresa || d.nome || d.__nomePerfil || '').trim().slice(0, 60);
  const title = own || fallback;
  const kind = isProBio(p) ? 'Link na bio Pro' : isLinkBio(p) ? 'Link na bio' : TYPE_LABEL[p?.productType ?? ''] || 'Perfil';
  const subtitle = own ? `${sub ? `${base} · ${sub}` : base} · ${kind}` : kind;
  return { title, subtitle };
}

/** Rótulos de uma lista de perfis; títulos repetidos ganham " #2", " #3"… (por ordem de criação) para não se confundirem. */
export function profileLabels(products: any[]): Record<string, ProfileLabel> {
  const out: Record<string, ProfileLabel> = {};
  const groups = new Map<string, any[]>();
  for (const p of products || []) {
    const l = profileLabel(p);
    out[p.id] = l;
    const k = `${l.title}|${l.subtitle}`;
    groups.set(k, [...(groups.get(k) || []), p]);
  }
  groups.forEach(list => {
    if (list.length < 2) return;
    [...list]
      .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
      .forEach((p, i) => { if (i > 0) out[p.id] = { ...out[p.id], title: `${out[p.id].title} #${i + 1}` }; });
  });
  return out;
}
