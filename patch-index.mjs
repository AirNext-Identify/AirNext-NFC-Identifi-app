// Uso (na raiz do projeto, com o index.html ORIGINAL restaurado):  node patch-index.mjs
// Edita só o <head> e o texto estático. Pode rodar mais de uma vez (não duplica nada).
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';

const FILE = process.argv[2] || 'index.html';
let h = readFileSync(FILE, 'utf8');
if (!existsSync(`${FILE}.bak`)) copyFileSync(FILE, `${FILE}.bak`); // só guarda o original na 1ª vez
const log = [];

// 1) Instagram correto (link e @)
const before = h;
h = h.replace(/instagram\.com\/airnext\.com\.br/g, 'instagram.com/airnext.nfc').replace(/(?<![\w.])@airnext\.com\.br/g, '@airnext.nfc');
if (h !== before) log.push('Instagram trocado para airnext.nfc');

// 2) JSON-LD: Instagram em sameAs + lista completa de produtos com preço
const B = 'https://airnext.com.br/produto/';
const P = [
  ['pro', 'AirNext Pro — cartão NFC', 'Perfil digital NFC para profissionais, autônomos e empreendedores.', '89.90'],
  ['pet', 'AirNext Pet — coleira e tag pet', 'Identificação inteligente para pets: quem encontra o animal vê o contato do tutor.', '79.90'],
  ['stand', 'AirNext Stand', 'Centralizador de informações para estabelecimentos.', '129.90'],
  ['kids', 'AirNext Kids — pulseira NFC', 'Identificação digital para crianças.', '99.90'],
  ['hubgoogle', 'AirNext Hub Google Avaliação', 'Plaquinha NFC que leva o cliente direto para avaliar o negócio no Google.', '79.90'],
  ['tag', 'AirNext Tag', 'Tag NFC universal para bagagens, mochilas, chaves e objetos.', '69.90'],
  ['senior', 'AirNext Senior', 'Identificação para idosos.', '99.90'],
  ['tea', 'AirNext TEA', 'Identificação para pessoas com Transtorno do Espectro Autista.', '99.90'],
  ['combo', 'Combo AirNext Completo', 'Tag + Card Pro + Pulseira NFC juntos por um preço especial.', '219.90'],
  ['service', 'AirNext Service', 'Placa NFC inteligente para hotéis, restaurantes, clínicas, salões, lojas e qualquer negócio.', '129.90'],
  ['corporate', 'AirNext Corporate', 'Crachás e cartões NFC inteligentes para equipes e colaboradores.', '99.90'],
];
const m = h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
if (m) {
  try {
    const g = JSON.parse(m[1]);
    for (const n of g['@graph'] || []) {
      if (n['@type'] === 'Organization') n.sameAs = ['https://www.instagram.com/airnext.nfc/'];
      if (n['@type'] === 'ItemList') {
        n.itemListElement = P.map(([s, name, description, price], i) => ({
          '@type': 'ListItem', position: i + 1,
          item: { '@type': 'Product', name, url: B + s, description, brand: { '@type': 'Brand', name: 'AirNext' },
            offers: { '@type': 'Offer', url: B + s, price, priceCurrency: 'BRL', availability: 'https://schema.org/InStock', seller: { '@id': 'https://airnext.com.br/#org' } } },
        }));
        n.itemListElement.push({ '@type': 'ListItem', position: P.length + 1, name: 'AirNext Evento — crachás inteligentes (sob consulta)', url: B + 'evento' });
      }
    }
    h = h.replace(m[0], `<script type="application/ld+json">${JSON.stringify(g)}</script>`);
    log.push('JSON-LD atualizado (Instagram + 12 produtos com preço)');
  } catch (e) { log.push('AVISO: JSON-LD não é JSON válido, não alterado: ' + e.message); }
} else log.push('AVISO: JSON-LD não encontrado');

// 3) Versão Markdown para agentes de IA
if (!h.includes('type="text/markdown"')) {
  const r = h.replace(/(<link rel="canonical"[^>]*>)/, '$1\n    <link rel="alternate" type="text/markdown" href="https://airnext.com.br/index.md" title="AirNext em Markdown" />');
  if (r !== h) { h = r; log.push('link rel=alternate para /index.md adicionado'); }
}

// 4) Lista de produtos do texto estático (se existir neste arquivo)
const ul = '<ul><li><a href="/produto/pro">Cartão de visita NFC (AirNext Pro)</a></li><li><a href="/produto/pet">Coleira inteligente e tag pet AirNext</a></li><li><a href="/produto/stand">Stand AirNext</a></li><li><a href="/produto/hubgoogle">Placa NFC de avaliação Google</a></li><li><a href="/produto/service">AirNext Service: placa NFC para negócios</a></li><li><a href="/produto/kids">Pulseira NFC (identificação e contato)</a></li><li><a href="/produto/senior">AirNext Senior: identificação para idosos</a></li><li><a href="/produto/tea">AirNext TEA: identificação para Transtorno do Espectro Autista</a></li><li><a href="/produto/tag">Tag NFC inteligente universal</a></li><li><a href="/produto/combo">Combo AirNext Completo</a></li><li><a href="/produto/corporate">AirNext Corporate: crachás e cartões NFC para equipes</a></li><li><a href="/produto/evento">AirNext Evento: crachás inteligentes para eventos</a></li></ul>';
const r4 = h.replace(/<ul><li><a href="\/produto\/pro">[\s\S]*?<\/ul>/, ul);
if (r4 !== h) { h = r4; log.push('lista de produtos do texto estático atualizada'); }
else if (h.includes('href="/produto/corporate"')) log.push('lista de produtos do texto estático já estava atualizada');
else log.push('(texto estático com lista de produtos não está neste arquivo: provavelmente é gerado por scripts/prerender.mjs)');

writeFileSync(FILE, h);
console.log(log.map((l) => ' - ' + l).join('\n') + `\nBackup: ${FILE}.bak`);
