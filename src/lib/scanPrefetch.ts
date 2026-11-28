import { supabase } from './supabase';

/**
 * Ao escanear uma placa (/n/:uuid ou /a/:code) a consulta ao banco começa JÁ no carregamento do app,
 * em paralelo com o download das telas — antes ela só começava depois de a tela de redirecionamento
 * terminar de carregar, somando as esperas uma após a outra.
 */
let pending: { key: string; promise: Promise<{ data: any; error: any }> } | null = null;

/**
 * Resolve o produto escaneado. Passa por resolve_product_linked (sql/29_vincular_produtos.sql), que devolve o resultado do
 * produto PRINCIPAL quando o escaneado está vinculado a outro. Se a migração ainda não foi rodada, cai na função de sempre.
 */
export async function resolveProductRpc(params: { p_uuid?: string; p_code?: string }): Promise<{ data: any; error: any }> {
  const res = await supabase.rpc('resolve_product_linked', params);
  if (res.error && (res.error.code === 'PGRST202' || /resolve_product_linked/.test(res.error.message || ''))) {
    return supabase.rpc('resolve_product', params);
  }
  return res;
}

export function startScanLookup() {
  if (typeof window === 'undefined') return;
  const m = window.location.pathname.match(/^\/(n|a)\/([^/?#]+)/);
  if (!m) return;
  const kind = m[1];
  let value = m[2];
  try { value = decodeURIComponent(value); } catch { /* mantém o valor bruto */ }
  const params = kind === 'n' ? { p_uuid: value } : { p_code: value };
  pending = {
    key: `${kind}:${value}`,
    promise: resolveProductRpc(params),
  };
}

/** Entrega (uma única vez) a consulta já iniciada para este chip/código, se houver. */
export function takeScanLookup(kind: 'n' | 'a', value: string) {
  if (pending && pending.key === `${kind}:${value}`) {
    const p = pending.promise;
    pending = null;
    return p;
  }
  return null;
}
