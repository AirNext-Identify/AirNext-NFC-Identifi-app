import { supabase } from './supabase';
import { mapProduct } from './mapProduct';
import type { Product } from '../types/product';

// Usado pela página pública (/u/:slug, /p/:slug). Antes essas duas funções
// viviam dentro do AuthContext, o que obrigava toda visita pública (NFC/QR —
// provavelmente o maior volume de tráfego do app) a montar o AuthProvider
// inteiro e disparar checagem de sessão só para exibir um cartão público.
const PUBLIC_COLS = 'id, code, status, activated_at, expires_at, created_at, category, slug, theme, visibility, lote_name, product_type, profile_data, media_carousel, stats';

async function fetchPublicProfile(slug: string): Promise<Product | undefined> {
  // Colunas dinâmicas: o tipo gerado do select vira genérico, por isso o resultado é tratado como any.
  const query = (cols: string): PromiseLike<{ data: any; error: any }> => supabase
    .from('products')
    // 🔒 FIX: user_id removido do select público — não é usado pela página
    // pública (/u/:slug) e só ampliava a superfície de exposição (permitia
    // cruzar múltiplos produtos do mesmo dono a partir de uma página pública).
    .select(cols)
    .eq('slug', slug)
    .eq('status', 'ATIVO')
    .single();

  // verified/verified_at (sql/34_verificacao_contas.sql) vêm junto, numa única ida ao banco.
  // Se o banco ainda não tem a migração, repete sem elas: o perfil continua abrindo, só sem selo.
  let { data, error } = await query(`${PUBLIC_COLS}, verified, verified_at`);
  if (error && /verified/i.test(error.message || '')) {
    ({ data, error } = await query(PUBLIC_COLS));
  }

  if (error || !data) return undefined;

  // O status 'ATIVO' na coluna do banco não é atualizado sozinho quando a
  // validade vence (isso só acontecia visualmente no painel admin, que
  // calculava "Expirado" no cliente sem nunca gravar isso de volta no
  // banco). Sem esta checagem, um perfil expirado continuava 100% público
  // e acessível via NFC/QR/link indefinidamente. Reforçamos aqui, no ponto
  // de leitura pública, independente de qualquer job/cron rodar no banco.
  if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) {
    return undefined;
  }

  const product = mapProduct(data);
  if (product.visibility === 'private' || product.visibility === 'hidden') return undefined;
  return product;
}

// Pré-carregamento: a tela de escaneamento (NfcRedirect) já sabe o slug assim que o banco responde e começa a
// buscar o perfil e as imagens principais ANTES de a página do perfil abrir. Quando ela abre, os dados já estão
// a caminho (ou prontos), sem uma segunda espera. Cada entrada é usada uma única vez e expira em 20 s.
const prefetched = new Map<string, Promise<Product | undefined>>();

export function prefetchPublicProfile(slug: string): void {
  if (!slug || prefetched.has(slug)) return;
  const p = fetchPublicProfile(slug).catch(() => undefined);
  prefetched.set(slug, p);
  p.then((prod) => {
    if (!prod || typeof window === 'undefined') return;
    const d: any = prod.profileData || {};
    [d.foto, d.capa, d.__wallpaper].filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u)).forEach((u) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = u;
    });
  });
  window.setTimeout(() => prefetched.delete(slug), 20000);
}

export async function getPublicProfile(slug: string): Promise<Product | undefined> {
  const hit = prefetched.get(slug);
  if (hit) {
    prefetched.delete(slug);
    const prod = await hit;
    if (prod) return prod;
  }
  return fetchPublicProfile(slug);
}

export async function recordVisit(
  productId: string,
  type: 'nfc' | 'qr' | 'link' = 'link',
  action?: string
): Promise<void> {
  // 🔒 FIX (achado #11 da auditoria): validação de negócio (produto existe e
  // está ATIVO) não pode viver só aqui no client — quem quiser forjar
  // visitas chama a API REST do Supabase direto, sem passar por esta
  // função. Por isso a validação de verdade agora é um trigger no Postgres
  // (ver supabase/fix_visits_validacao_2026-07.sql, trg_validate_visit_insert),
  // que rejeita o INSERT se product_id não existir ou não estiver ATIVO.
  // Aqui mantemos só uma saída antecipada óbvia, para não gastar uma
  // requisição com um product_id vazio.
  if (!productId) return;

  const device = /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop';

  // Sem .select() no final: o retorno do insert nunca era usado pelo
  // chamador, só somava payload de resposta desnecessário.
  // Avisa o dono só no primeiro acesso deste navegador ao perfil; cliques não avisam.
  let notificar = action === 'view';
  try {
    const chave = `av:${productId}`;
    if (notificar && localStorage.getItem(chave)) notificar = false;
    else if (notificar) localStorage.setItem(chave, '1');
  } catch { /* sem armazenamento: avisa */ }

  const { error } = await supabase.from('visits').insert([
    {
      product_id: productId,
      type,
      action: action || null,
      device,
      notificar,
      created_at: new Date().toISOString(),
    },
  ]);

  // Erro esperado quando o trigger rejeita (produto inexistente/não ativo)
  // — não é uma falha real da função, só a validação de negócio funcionando.
  if (error) console.error('Falha ao registrar acesso:', error);
}
