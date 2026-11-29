# AirNext — correções + Estúdio Visual (pacote único)

Copie cada arquivo para o mesmo caminho do projeto (a estrutura desta pasta já é a do projeto).

## Correções do site (SEO, 404, loja)

| Arquivo | O que muda |
|---|---|
| `src/pages/NotFoundPage.tsx` | 404 real no React, `noindex`, agora no estilo Linktree (avatar, título e links empilhados) |
| `src/App.tsx` | curinga `*` mostra a 404 (antes ia para `/login`); `/dashboard/*` continua indo para `/dashboard`; **novo:** `/produto/:id` encaminha para `/loja/:id` (endereço oficial) |
| `src/pages/StoreProductPage.tsx` | `/loja/<inexistente>` com `noindex`; **novo:** `key={id}` — formato, quantidade, FAQ e foto não ficam do produto anterior ao navegar entre produtos |
| `src/components/Seo.tsx` | `/sobre` e `/contato` com título próprio; **novo:** `noindex` também em `/comecar`, `/confirmado`, `/recuperar-senha`, `/redefinir-senha`, `/painel-imagens`, `/a/…`, `/n/…`; casamento de rota por segmento (`/sobre-x` não vira `/sobre`); defaults de `/loja`, `/o-que-e-nfc`, `/suporte` e `/politica-de-trocas-e-entregas` iguais aos do prerender |
| `scripts/prerender.mjs` | sem alteração (já gera o `<head>` de 21 rotas em `dist/_seo/`) |
| `public/.htaccess` | **novo:** as páginas de `_seo/` recebem também o cabeçalho `Link` e o `Vary: Accept` |
| `public/robots.txt` | **novo:** `Disallow` nas telas de conta/e-mail (`/comecar`, `/confirmado`, `/recuperar-senha`, `/redefinir-senha`) |
| `public/sitemap.xml` | sem alteração |

## Estúdio Visual

| Arquivo | O que muda |
|---|---|
| `src/components/profile/VisualStudio.tsx` | visual estilo Linktree: galeria de **Temas** em miniaturas de celular (6 + "Ver todos"), prévia centralizada com botões empilhados, amostras reais de formato de botão. Painel lateral no desktop não bloqueia mais a página. Esc sem re-assinar o listener a cada render. Contrato com o `Perfil.tsx` **inalterado** |
| `src/lib/visualPresets.ts` | +3 temas (Lavanda, Menta, Neon) — 16 no total |
| `src/components/profile/ColorPicker.tsx` | Esc salvava a cor *inicial* em "usadas recentemente" (closure velha); tipagem do `readRecent` |
| `src/components/profile/IconStudioPanel.tsx` | cor repetida na paleta (`#4DB5FF` duas vezes → chave duplicada no React); interruptor com degradê sem efeito |
| `src/pages/dashboard/Perfil.tsx` | **uma linha:** "Salvar contato" só aparecia como *Personalizado* se nome ou telefone fossem preenchidos; agora considera todos os campos do vCard |

## Depois de publicar

- Apague `public/htaccess` (sem ponto; fica público em `/htaccess`), **purgue o cache da CDN da Hostinger** e não rode `patch-index.mjs` (reintroduz `/produto/` no `index.html`).
- Se `ProductDetailPage.tsx` não for mais usado em nenhum outro lugar, pode apagá-lo.
- O `.htaccess` ainda deixa `/produto/<id>` abrir o `index.html` (para o React encaminhar). Se preferir um 301 do servidor, troque por `RewriteRule ^produto/([^/]+)/?$ /loja/$1 [R=301,L]`.
