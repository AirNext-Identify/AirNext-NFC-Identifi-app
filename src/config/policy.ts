/**
 * Política de entrega e devolução — FONTE ÚNICA.
 * Usada na página /politica-de-trocas-e-entregas, na loja, na sacola e no JSON-LD (productSeo.ts).
 * ⚠️ Confirme estes valores com a operação real. Não é aconselhamento jurídico: peça revisão a um advogado.
 */
export const POLICY_PATH = '/politica-de-trocas-e-entregas';
export const POLICY_TITLE = 'Entrega, trocas e devoluções';
export const FREE_SHIPPING_FROM = 150; // R$ — frete grátis a partir deste valor do pedido
export const RETURN_DAYS = 7; // direito de arrependimento (CDC, art. 49), contado do recebimento
export const DEFECT_DAYS = 90; // vício aparente em produto durável (CDC, art. 26, II)
export const HANDLING_DAYS = { min: 1, max: 3 }; // dias úteis para postar (produtos personalizados: ver política)
export const TRANSIT_DAYS = { min: 3, max: 10 }; // dias úteis de transporte, conforme a região
export const SHIPPING_FEE_BRL = '0'; // frete abaixo do mínimo: confirmado por WhatsApp (valor usado só no schema)
export const POLICY_UPDATED = '23/11/2026';
export const SUPPORT_EMAIL = 'contato@airnext.com.br';
export const POLICY_SUMMARY = [
  `Frete grátis em pedidos a partir de R$ ${FREE_SHIPPING_FROM}`,
  `Postagem em ${HANDLING_DAYS.min} a ${HANDLING_DAYS.max} dias úteis · entrega em ${TRANSIT_DAYS.min} a ${TRANSIT_DAYS.max} dias úteis`,
  `${RETURN_DAYS} dias para desistir da compra, sem custo de devolução`,
] as const;
