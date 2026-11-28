# AirNext — atualização de SEO, privacidade e Instagram

Copie cada arquivo para o mesmo caminho do projeto (`src/...` e `api/og.mjs`).
`mudancas.patch` mostra linha por linha o que mudou nos arquivos de `src/`.

## O que mudou
| Arquivo | Mudança |
|---|---|
| `src/config/legal.ts` | Instagram correto (`@airnext.nfc`) + `instagramHandle` |
| `src/pages/ContactPage.tsx`, `LandingPage.tsx` | Instagram correto (link e texto) |
| `src/config/productSeo.ts` (novo) | Título, descrição, preço e JSON-LD (Product + BreadcrumbList) por produto |
| `src/pages/ProductDetailPage.tsx` | Usa o SEO por produto; "produto não encontrado" com noindex |
| `src/pages/StoreProductPage.tsx` | Título "Comprar ..." para não repetir o da página /produto |
| `src/components/Seo.tsx` | Remove SearchAction (a busca não existe); JSON-LD da home não vaza para outras rotas; canonical sem barra final; aceita `jsonLd` |
| `src/config/seo.ts` | Palavras-chave reais (sem "Google Preferred Sources"); prop `jsonLd` |
| `src/pages/PublicProfile.tsx` | KIDS, SENIOR, TEA e PET com `noindex` |
| `api/og.mjs` | Corrige XSS; prévia sem marca AirNext nos perfis (igual ao Seo.tsx); sem nome/foto em KIDS/SENIOR/TEA; páginas de produto |

## vercel.json (não veio no zip): rewrite para as prévias
```json
{
  "rewrites": [
    { "source": "/produto/:slug", "has": [{ "type": "header", "key": "user-agent", "value": "(?i).*(facebookexternalhit|WhatsApp|Twitterbot|LinkedInBot|TelegramBot|Slackbot|Googlebot|bingbot).*" }], "destination": "/api/og?type=produto&slug=:slug" },
    { "source": "/u/:slug", "has": [{ "type": "header", "key": "user-agent", "value": "(?i).*(facebookexternalhit|WhatsApp|Twitterbot|LinkedInBot|TelegramBot|Slackbot).*" }], "destination": "/api/og?type=u&slug=:slug" },
    { "source": "/p/:slug", "has": [{ "type": "header", "key": "user-agent", "value": "(?i).*(facebookexternalhit|WhatsApp|Twitterbot|LinkedInBot|TelegramBot|Slackbot).*" }], "destination": "/api/og?type=p&slug=:slug" }
  ]
}
```
Não inclua "Instagram" nem "FBAV" no filtro: são navegadores internos usados por pessoas.

## Antes de publicar
1. O `legal.ts` diz que o site fica na Hostinger e o `catalog.ts` cita `public/mcp.php`. `api/og.mjs` + `vercel.json` só funcionam na Vercel. Confirme onde o site roda.
2. Confirme os valores de `category` no banco (usei PERSONAL, BUSINESS, PET, KIDS, SENIOR, TEA, que vi no código).
3. `TWITTER_HANDLE = '@airnext'` em `seo.ts`: confirme que é seu; senão deixe vazio.
4. `src/config/routesMeta.ts` não é usado em nenhum lugar (código morto).
5. Títulos e preços de `api/og.mjs` são cópia de `productSeo.ts` e `catalog.ts`.
6. Procure o Instagram antigo no que não veio no zip: `grep -rn "instagram.com/airnext.com.br" public`.
