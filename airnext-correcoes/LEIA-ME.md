# Correções AirNext — como aplicar

Copie cada arquivo para o mesmo caminho do projeto (os caminhos já estão na estrutura desta pasta):

| Arquivo | O que muda |
|---|---|
| `src/pages/NotFoundPage.tsx` (novo) | 404 real no React, com `noindex` |
| `src/App.tsx` | curinga `*` deixa de redirecionar para `/login` e mostra a 404 (`/dashboard/*` continua indo para `/dashboard`) |
| `src/pages/StoreProductPage.tsx` | `/loja/<produto-inexistente>` com `noindex` |
| `src/components/Seo.tsx` | `/sobre` e `/contato` ganham título e descrição próprios (usavam os da home) |
| `scripts/prerender.mjs` | gera `<head>` próprio de 21 rotas em `dist/_seo/`; para de gerar/listar as 7 páginas antigas que já são redirecionadas |
| `public/.htaccess` | une os dois `.htaccess` do zip + rotas faltantes + www→sem www + entrega de `_seo/` |
| `public/sitemap.xml` | só URLs canônicas que respondem 200 (`/loja/<produto>`, sem `/produto/*`) |
| `public/robots.txt` | `Disallow: /_seo/` |

Depois de publicar: apague `public/htaccess` (sem ponto; fica público em /htaccess), **purgue o cache da CDN da Hostinger** e não rode `patch-index.mjs` (reintroduz `/produto/` no index.html).
