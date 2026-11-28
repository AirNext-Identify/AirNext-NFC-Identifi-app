// api/og.mjs
//
// Por que isso existe:
// A AirNext é uma SPA (React/Vite). As meta tags de cada página são escritas no
// <head> via JavaScript (src/components/Seo.tsx). WhatsApp, Facebook, Instagram,
// Telegram, LinkedIn etc. NÃO executam JavaScript ao gerar a prévia do link: só
// leem o HTML bruto. Esta função devolve um HTML mínimo, sem JS, já com as meta
// tags corretas. Mantenha o texto alinhado com src/config/shareText.ts
// (profilePreview) e src/config/productSeo.ts.
//
// Quem chama: o rewrite do vercel.json (`has: user-agent`), que define quais
// user-agents são bots. Não existe BOT_UA neste arquivo.
//   ?type=u&slug=...        perfil público  (/u/:slug)
//   ?type=p&slug=...        perfil público  (/p/:slug)
//   ?type=produto&slug=...  página de produto (/produto/:slug)
//
// Regras de privacidade (iguais às do Seo.tsx):
//  • Perfis NÃO citam a AirNext (sem marca no título, no site_name e no texto).
//  • Foto só em PERSONAL, BUSINESS e PET. KIDS, SENIOR e TEA saem sem nome e sem foto.
//  • KIDS, SENIOR, TEA e PET saem com noindex.

const SITE_URL = (process.env.VITE_SITE_URL || 'https://airnext.com.br').replace(/\/$/, '');
const SITE_NAME = 'AirNext';
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-airnext-logo.jpg`; // 1200x630, igual ao index.html
const DEFAULT_TITLE = `${SITE_NAME} NFC | Conecta o físico ao digital`;
const DEFAULT_DESCRIPTION =
  'Soluções em NFC para negócios, pets e pessoas: cartão de visita NFC, tags inteligentes e placas de avaliação que centralizam suas informações em um só perfil.';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

const WITH_PHOTO = new Set(['PERSONAL', 'BUSINESS', 'PET']);
const HIDE_NAME = new Set(['KIDS', 'SENIOR', 'TEA']);
const NOINDEX = new Set(['KIDS', 'SENIOR', 'TEA', 'PET']);
const SLUG_RE = /^[A-Za-z0-9_-]{1,100}$/;

// Cópia de src/config/productSeo.ts (+ preço de src/config/catalog.ts).
const PRODUCTS = {
  pro: ['Cartão de Visita Digital NFC | AirNext Pro', 'Cartão de visita digital NFC com QR Code: compartilhe contato, Instagram, WhatsApp, Pix e links com um toque. Para restaurantes, bares, barbearias, cafeterias e salões. Sem app e sem mensalidade. R$ 89,90.'],
  hubgoogle: ['Placa NFC de Avaliação Google | AirNext', 'O cliente encosta o celular e avalia seu negócio no Google em segundos. Placa NFC + QR Code, sem app. R$ 79,90.'],
  stand: ['Stand NFC e QR Code para Restaurantes, Bares e Cafeterias | AirNext Stand', 'Suporte NFC e QR Code que reúne Instagram, Pix, Wi-Fi, WhatsApp, localização, cardápio e catálogo em um único ponto de acesso. Sem app. R$ 129,90.'],
  service: ['Placa NFC para Restaurantes, Hotéis e Lojas | AirNext Service', 'Placa NFC com cardápio, catálogo, Wi-Fi, horários e contato. O cliente encosta o celular e acessa tudo. R$ 129,90.'],
  pet: ['Tag NFC para Pet: identificação digital | AirNext Pet', 'Quem achar seu pet encosta o celular e vê o contato do tutor, sem app e sem cadastro. Tag NFC + QR Code. R$ 79,90.'],
  kids: ['Pulseira NFC de Identificação para Crianças | AirNext Kids', 'Identificação digital para crianças com pulseira NFC e QR Code de reserva. Sem app. R$ 99,90.'],
  senior: ['Identificação NFC para Idosos | AirNext Senior', 'Identificação digital para idosos com NFC e QR Code de reserva. Sem app. R$ 99,90.'],
  tea: ['Identificação NFC para pessoas com TEA | AirNext TEA', 'Cartão de apoio com orientações e contatos de emergência, acessível com um toque. Sem app. R$ 99,90.'],
  tag: ['Tag NFC Inteligente Universal | AirNext Tag', 'Tag NFC para bagagens, mochilas, chaves e objetos do dia a dia. Sem app. R$ 69,90.'],
  combo: ['Combo AirNext Completo: Tag + Card Pro + Pulseira NFC', 'Tag, Card Pro e Pulseira NFC juntos por um preço especial, com um único perfil digital. R$ 219,90.'],
  corporate: ['Crachás e Cartões NFC para Equipes | AirNext Corporate', 'Crachás e cartões NFC inteligentes para equipes e colaboradores, com a identidade da sua empresa. R$ 99,90.'],
  evento: ['Crachás Inteligentes para Eventos | AirNext Evento', 'Crachás NFC para congressos, feiras e eventos. Valor sob consulta.'],
};

const escapeHtml = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trim()}…` : s);

function resolveImage(src) {
  if (!src || typeof src !== 'string' || src.startsWith('data:')) return null;
  if (/^https:\/\//i.test(src)) return src;
  if (/^http:\/\//i.test(src)) return src.replace(/^http:/i, 'https:');
  if (src.startsWith('//')) return `https:${src}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(src)) return null; // bloqueia javascript:, etc.
  return `${SITE_URL}${src.startsWith('/') ? src : `/${src}`}`;
}

async function fetchProfile(slug) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SLUG_RE.test(slug)) return null;

  const url =
    `${SUPABASE_URL}/rest/v1/products` +
    `?slug=eq.${encodeURIComponent(slug)}` +
    `&status=eq.ATIVO` +
    `&select=status,expires_at,category,visibility,profile_data`;

  const resp = await fetch(url, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    signal: AbortSignal.timeout(3000), // bots desistem rápido
  });
  if (!resp.ok) return null;
  const rows = await resp.json();
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return null;

  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) return null;
  if (row.visibility === 'private' || row.visibility === 'hidden') return null;

  return { category: String(row.category || 'PERSONAL').toUpperCase(), data: row.profile_data || {} };
}

// Espelho de profilePreview() em src/config/shareText.ts, sem o nome em KIDS/SENIOR/TEA.
function profileText(cat, d) {
  const n = String(d.name || d.nome || '').trim();
  const cargo = String(d.cargo || d.jobTitle || '').trim();
  const own = clip(String(d.bio || d.descricao || '').replace(/\s+/g, ' ').trim(), 160);
  switch (cat) {
    case 'BUSINESS':
      return { title: n || 'Cartão de visita digital da empresa', description: own || 'Contatos, localização, horários e links da empresa em um só lugar. Toque para ver.' };
    case 'PET':
      return { title: n ? `${n} — perfil do pet` : 'Perfil do pet', description: own || 'Identificação digital do pet: contato do tutor e informações importantes. Se encontrou, toque para ajudar.' };
    case 'KIDS':
      return { title: 'Perfil de segurança infantil', description: 'Contatos de emergência dos responsáveis e informações importantes. Toque para ver.' };
    case 'SENIOR':
      return { title: 'Perfil de cuidado', description: 'Contatos de emergência e informações de saúde essenciais. Toque para ver.' };
    case 'TEA':
      return { title: 'Cartão de apoio', description: 'Contatos dos responsáveis e orientações de apoio. Toque para ver.' };
    default:
      return { title: n ? `${n}${cargo ? ` · ${cargo}` : ''}` : 'Cartão de visita digital', description: own || 'Veja meus contatos, redes e links e salve meu contato no celular com um toque.' };
  }
}

function buildMeta({ slug, type, profile }) {
  if (type === 'produto') {
    const p = PRODUCTS[slug];
    if (!p) return { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, image: DEFAULT_OG_IMAGE, url: SITE_URL, noindex: false, brand: true };
    return { title: p[0], description: p[1], image: DEFAULT_OG_IMAGE, url: `${SITE_URL}/produto/${encodeURIComponent(slug)}`, noindex: false, brand: true, product: true };
  }

  const url = SLUG_RE.test(slug) ? `${SITE_URL}/${type}/${encodeURIComponent(slug)}` : SITE_URL;
  // Perfil inexistente, expirado ou privado: prévia neutra e fora do Google.
  if (!profile) return { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, image: DEFAULT_OG_IMAGE, url, noindex: true, brand: true };

  const { category, data } = profile;
  const { title, description } = profileText(category, data);
  const name = HIDE_NAME.has(category) ? '' : String(data.name || data.nome || '').trim();
  return {
    title,
    description,
    image: WITH_PHOTO.has(category) ? resolveImage(data.foto || data.capa) : null,
    url,
    siteName: name || title,
    noindex: NOINDEX.has(category),
    brand: false,
  };
}

function renderHtml(m) {
  const t = escapeHtml(m.title);
  const d = escapeHtml(m.description);
  const u = escapeHtml(m.url);
  const img = m.image ? escapeHtml(m.image) : '';
  const isDefault = m.image === DEFAULT_OG_IMAGE;
  const site = escapeHtml(m.brand ? SITE_NAME : m.siteName);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${t}</title>
<meta name="description" content="${d}" />
<link rel="canonical" href="${u}" />
<meta name="robots" content="${m.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}" />

<meta property="og:site_name" content="${site}" />
<meta property="og:type" content="${m.brand ? 'website' : 'profile'}" />
<meta property="og:title" content="${t}" />
<meta property="og:description" content="${d}" />
<meta property="og:url" content="${u}" />
<meta property="og:locale" content="pt_BR" />
${img ? `<meta property="og:image" content="${img}" />
<meta property="og:image:secure_url" content="${img}" />
<meta property="og:image:alt" content="${t}" />
<meta name="twitter:image" content="${img}" />` : ''}
${isDefault ? `<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />` : ''}
<meta name="twitter:card" content="${isDefault ? 'summary_large_image' : 'summary'}" />
<meta name="twitter:title" content="${t}" />
<meta name="twitter:description" content="${d}" />
</head>
<body>
<h1>${t}</h1>
<p>${d}</p>
<p><a href="${u}">${m.product ? 'Ver produto' : 'Abrir'}</a></p>
</body>
</html>`;
}

export default async function handler(req, res) {
  try {
    const { searchParams } = new URL(req.url, `https://${req.headers.host}`);
    const slug = searchParams.get('slug') || '';
    const t = searchParams.get('type');
    const type = t === 'p' ? 'p' : t === 'produto' ? 'produto' : 'u';

    const profile = type === 'produto' ? null : await fetchProfile(slug);
    const meta = buildMeta({ slug, type, profile });

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (meta.noindex) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    // Perfil que virou privado some da prévia em até ~1 h (antes: até 24 h).
    res.setHeader(
      'Cache-Control',
      type === 'produto'
        ? 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
        : 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600'
    );
    res.status(200).send(renderHtml(meta));
  } catch {
    // Em qualquer erro, prévia genérica em vez de quebrar o link.
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
    res.status(200).send(renderHtml({ title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, image: DEFAULT_OG_IMAGE, url: SITE_URL, noindex: true, brand: true }));
  }
}
