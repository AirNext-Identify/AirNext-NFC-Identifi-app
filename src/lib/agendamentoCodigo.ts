import { supabase } from './supabase';

export const CODIGO_LEN = 8;
export const normCodigo = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODIGO_LEN);
export const fmtCodigo = (c: string) => (c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c);

export type AgendamentoPublico = {
  codigo: string; inicio: string; fim: string; servicos: string; profissional: string; status: string; nome: string;
};
export type CancelResult = 'OK' | 'NAO_ENCONTRADO' | 'JA_ENCERRADO' | 'PASSOU' | 'ERRO';

export async function consultarAgendamento(productId: string, codigo: string): Promise<AgendamentoPublico | null | 'ERRO'> {
  const { data, error } = await supabase.rpc('consultar_agendamento', { p_product: productId, p_codigo: normCodigo(codigo) });
  if (error) return 'ERRO';
  const row = Array.isArray(data) ? data[0] : data;
  return row ? (row as AgendamentoPublico) : null;
}

export async function cancelarAgendamento(productId: string, codigo: string): Promise<CancelResult> {
  const { data, error } = await supabase.rpc('cancelar_agendamento', { p_product: productId, p_codigo: normCodigo(codigo) });
  if (error) return 'ERRO';
  return (['OK', 'NAO_ENCONTRADO', 'JA_ENCERRADO', 'PASSOU'].includes(data) ? data : 'ERRO') as CancelResult;
}

/** Código devolvido pelo criar_agendamento (se ele devolver) ou buscado logo depois. */
export async function descobrirCodigo(rpcData: unknown, productId: string, telefone: string, inicioIso: string): Promise<string> {
  const raw = Array.isArray(rpcData) ? rpcData[0] : rpcData;
  const cand = typeof raw === 'string' ? raw : (raw as { codigo?: string } | null)?.codigo;
  if (cand && /^[A-Za-z0-9-]{8,9}$/.test(cand) && normCodigo(cand).length === CODIGO_LEN) return normCodigo(cand);
  const { data } = await supabase.rpc('codigo_do_agendamento', { p_product: productId, p_telefone: telefone, p_inicio: inicioIso });
  return typeof data === 'string' ? normCodigo(data) : '';
}
