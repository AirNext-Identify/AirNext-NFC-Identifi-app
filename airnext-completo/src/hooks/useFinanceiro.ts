import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  DEFAULT_CONFIG, r2,
  type CashMove, type CatalogItem, type CustoMap, type Despesa, type Fechamento, type FinConfig, type ManualSale, type MoveLinha, type Snapshot,
} from '@/lib/financeiro';

export interface Result { ok: boolean; error?: string }

interface DbError { code?: string; message?: string }
/** Tabelas ainda não criadas (script 30_financeiro.sql não rodou). */
const isMissing = (e: DbError | null) =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache|Could not find the table/i.test(e.message ?? ''));

const fail = (e: DbError | null, fallback: string): Result => ({ ok: false, error: e?.message || fallback });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

const toDespesa = (r: Row): Despesa => ({
  id: String(r.id),
  description: String(r.description ?? ''),
  category: String(r.category ?? 'Outros'),
  amount: Number(r.amount ?? 0),
  spent_at: String(r.spent_at ?? '').slice(0, 10),
  created_at: String(r.created_at ?? ''),
  closing_id: r.closing_id ? String(r.closing_id) : null,
});

const toFechamento = (r: Row): Fechamento => ({
  id: String(r.id),
  period_start: String(r.period_start ?? '').slice(0, 10),
  period_end: String(r.period_end ?? '').slice(0, 10),
  closed_at: String(r.closed_at ?? ''),
  closed_by: r.closed_by ?? null,
  gross: Number(r.gross ?? 0),
  fees: Number(r.fees ?? 0),
  product_costs: Number(r.product_costs ?? 0),
  expenses: Number(r.expenses ?? 0),
  net: Number(r.net ?? 0),
  counted_amount: r.counted_amount == null ? null : Number(r.counted_amount),
  opening_balance: r.opening_balance == null ? null : Number(r.opening_balance),
  expected_cash: r.expected_cash == null ? null : Number(r.expected_cash),
  difference: r.difference == null ? null : Number(r.difference),
  difference_reason: r.difference_reason ?? null,
  orders_count: Number(r.orders_count ?? 0),
  items_count: Number(r.items_count ?? 0),
  order_ids: Array.isArray(r.order_ids) ? r.order_ids.map(String) : [],
  snapshot: {
    products: r.snapshot?.products ?? [],
    payments: r.snapshot?.payments ?? [],
    orders: r.snapshot?.orders ?? [],
    expenses: r.snapshot?.expenses ?? [],
    moves: (Array.isArray(r.snapshot?.moves) ? r.snapshot.moves : []) as MoveLinha[],
  },
  notes: r.notes ?? null,
});

const toMove = (r: Row): CashMove => ({
  id: String(r.id),
  kind: r.kind === 'saida' ? 'saida' : 'entrada',
  amount: Number(r.amount ?? 0),
  reason: String(r.reason ?? ''),
  moved_at: String(r.moved_at ?? '').slice(0, 10),
  created_at: String(r.created_at ?? ''),
  closing_id: r.closing_id ? String(r.closing_id) : null,
});

const toManual = (r: Row): ManualSale => ({
  id: String(r.id),
  sale_number: String(r.sale_number ?? ''),
  customer_name: String(r.customer_name ?? ''),
  customer_id: r.customer_id ? String(r.customer_id) : null,
  items: Array.isArray(r.items)
    ? r.items.map((it: Row) => ({
        name: String(it.name ?? ''),
        format: it.format ? String(it.format) : undefined,
        qty: Number(it.qty ?? 0),
        price: Number(it.price ?? 0),
        ...(it.list_price != null ? { list_price: Number(it.list_price) } : {}),
      }))
    : [],
  total: Number(r.total ?? 0),
  payment_method: r.payment_method === 'pix' || r.payment_method === 'cartao' ? r.payment_method : null,
  sold_at: String(r.sold_at ?? '').slice(0, 10),
  notes: r.notes ?? null,
  created_at: String(r.created_at ?? ''),
});

export interface NewManualSale {
  sale_number: string;
  customer_name: string;
  customer_id: string | null;
  items: { name: string; qty: number; price: number; list_price?: number }[];
  total: number;
  payment_method: 'pix' | 'cartao' | null;
  sold_at: string;
  notes: string;
}

export interface NewMove { kind: 'entrada' | 'saida'; amount: number; reason: string; moved_at: string }
export interface NewCatalogItem { key: string; list: number | null; cost: number; active: boolean; sort: number }

export interface NewDespesa { description: string; category: string; amount: number; spent_at: string }

export interface NewFechamento {
  periodStart: string;
  periodEnd: string;
  closedBy: string | null;
  gross: number;
  fees: number;
  productCosts: number;
  expenses: number;
  net: number;
  countedAmount: number | null;
  openingBalance?: number | null;
  expectedCash?: number | null;
  difference?: number | null;
  differenceReason?: string;
  moveIds?: string[];
  ordersCount: number;
  itemsCount: number;
  orderIds: string[];
  expenseIds: string[];
  snapshot: Snapshot;
  notes: string;
}

/** Dados do módulo Financeiro (taxas, custos, despesas e fechamentos de caixa). */
export function useFinanceiro() {
  const [config, setConfig] = useState<FinConfig>(DEFAULT_CONFIG);
  const [custos, setCustos] = useState<CustoMap>({});
  const [tabela, setTabela] = useState<CustoMap>({});
  const [despesas, setDespesas] = useState<Despesa[]>([]);
  const [fechamentos, setFechamentos] = useState<Fechamento[]>([]);
  const [manualSales, setManualSales] = useState<ManualSale[]>([]);
  const [manualMissing, setManualMissing] = useState(false);
  const [moves, setMoves] = useState<CashMove[]>([]);
  const [movesMissing, setMovesMissing] = useState(false);
  const [catalogo, setCatalogo] = useState<CatalogItem[]>([]);
  const [catalogMissing, setCatalogMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [cfg, cst, exp, clo, man, mov] = await Promise.all([
      supabase.from('fin_config').select('*').eq('id', 1).maybeSingle(),
      supabase.from('fin_product_costs').select('*'),
      supabase.from('fin_expenses').select('*').order('spent_at', { ascending: false }).limit(2000),
      supabase.from('fin_closings').select('*').order('closed_at', { ascending: false }).limit(500),
      supabase.from('fin_manual_sales').select('*').order('sold_at', { ascending: false }).limit(2000),
      supabase.from('fin_cash_moves').select('*').order('moved_at', { ascending: false }).limit(2000),
    ]);
    // Movimentações de caixa têm script próprio (33): sem ele o resto continua funcionando.
    if (mov.error) { setMovesMissing(isMissing(mov.error)); setMoves([]); }
    else { setMovesMissing(false); setMoves((mov.data ?? []).map(toMove)); }
    // Vendas manuais têm script próprio (31): se faltar, o resto do financeiro continua funcionando.
    if (man.error) {
      setManualMissing(isMissing(man.error));
      setManualSales([]);
    } else {
      setManualMissing(false);
      setManualSales((man.data ?? []).map(toManual));
    }
    const errs = [cfg.error, cst.error, exp.error, clo.error].filter(Boolean) as DbError[];
    if (errs.some(isMissing)) { setMissing(true); setError(null); setLoading(false); return; }
    setMissing(false);
    if (errs.length) { setError(errs[0].message ?? 'Erro ao carregar o financeiro.'); setLoading(false); return; }
    setError(null);
    if (cfg.data) {
      setConfig({ fee_pix_pct: Number(cfg.data.fee_pix_pct ?? 0), fee_card_pct: Number(cfg.data.fee_card_pct ?? 0) });
    }
    const map: CustoMap = {};
    const list: CustoMap = {};
    (cst.data ?? []).forEach((r: Row) => {
      map[String(r.product_key)] = Number(r.unit_cost ?? 0);
      if (r.list_price != null) list[String(r.product_key)] = Number(r.list_price);
    });
    setCustos(map);
    setTabela(list);
    const rows = (cst.data ?? []) as Row[];
    setCatalogMissing(rows.length > 0 && !rows.some((r) => 'is_catalog' in r));
    setCatalogo(rows
      .filter((r) => r.is_catalog === true)
      .map((r): CatalogItem => ({
        key: String(r.product_key),
        list: r.list_price == null ? null : Number(r.list_price),
        cost: Number(r.unit_cost ?? 0),
        active: r.active !== false,
        sort: Number(r.sort_order ?? 0),
      }))
      .sort((a, b) => a.sort - b.sort || a.key.localeCompare(b.key, 'pt-BR')));
    setDespesas((exp.data ?? []).map(toDespesa));
    setFechamentos((clo.data ?? []).map(toFechamento));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addManualSales = useCallback(async (list: NewManualSale[]): Promise<Result> => {
    if (manualMissing) return { ok: false, error: 'Rode o script sql/31_financeiro_vendas_manuais.sql no Supabase.' };
    if (!list.length) return { ok: true };
    const { data, error: e } = await supabase.from('fin_manual_sales').insert(list.map((n) => ({
      sale_number: n.sale_number,
      customer_name: n.customer_name.trim(),
      customer_id: n.customer_id,
      items: n.items.map((it) => ({ name: it.name.trim(), qty: it.qty, price: r2(it.price), ...(it.list_price ? { list_price: r2(it.list_price) } : {}) })),
      total: r2(n.total),
      payment_method: n.payment_method,
      sold_at: n.sold_at,
      notes: n.notes.trim() || null,
    }))).select('*');
    if (e || !data) return fail(e, 'Não foi possível salvar a venda.');
    setManualSales((prev) => [...data.map(toManual), ...prev].sort((a, b) => b.sold_at.localeCompare(a.sold_at)));
    return { ok: true };
  }, [manualMissing]);

  const updateManualSaleDate = useCallback(async (id: string, day: string): Promise<Result> => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { ok: false, error: 'Data inválida.' };
    if (fechamentos.some((f) => f.order_ids.includes(`manual:${id}`))) return { ok: false, error: 'Esta venda já está num caixa fechado. Reabra o fechamento para mudar a data.' };
    const { error: e } = await supabase.from('fin_manual_sales').update({ sold_at: day }).eq('id', id);
    if (e) return fail(e, 'Não foi possível mudar a data.');
    setManualSales((prev) => prev.map((m) => (m.id === id ? { ...m, sold_at: day } : m)).sort((a, b) => b.sold_at.localeCompare(a.sold_at)));
    return { ok: true };
  }, [fechamentos]);

  const removeManualSale = useCallback(async (id: string): Promise<Result> => {
    const closed = fechamentos.some((f) => f.order_ids.includes(`manual:${id}`));
    if (closed) return { ok: false, error: 'Esta venda já está num caixa fechado. Reabra o fechamento para excluir.' };
    const { error: e } = await supabase.from('fin_manual_sales').delete().eq('id', id);
    if (e) return fail(e, 'Não foi possível excluir a venda.');
    setManualSales((prev) => prev.filter((m) => m.id !== id));
    return { ok: true };
  }, [fechamentos]);

  /** Edita uma venda lançada à mão (cliente, itens, valores, pagamento, data e observações). */
  const updateManualSale = useCallback(async (id: string, n: Omit<NewManualSale, 'sale_number'>): Promise<Result> => {
    if (fechamentos.some((f) => f.order_ids.includes(`manual:${id}`))) return { ok: false, error: 'Esta venda já está num caixa fechado. Reabra o fechamento para editar.' };
    const { data, error: e } = await supabase.from('fin_manual_sales').update({
      customer_name: n.customer_name.trim(),
      customer_id: n.customer_id,
      items: n.items.map((it) => ({ name: it.name.trim(), qty: it.qty, price: r2(it.price), ...(it.list_price ? { list_price: r2(it.list_price) } : {}) })),
      total: r2(n.total),
      payment_method: n.payment_method,
      sold_at: n.sold_at,
      notes: n.notes.trim() || null,
    }).eq('id', id).select('*').single();
    if (e || !data) return fail(e, 'Não foi possível salvar a venda.');
    setManualSales((prev) => prev.map((m) => (m.id === id ? toManual(data) : m)).sort((a, b) => b.sold_at.localeCompare(a.sold_at)));
    return { ok: true };
  }, [fechamentos]);

  const updateDespesa = useCallback(async (id: string, d: NewDespesa): Promise<Result> => {
    if (despesas.find((x) => x.id === id)?.closing_id) return { ok: false, error: 'Despesa de caixa já fechado não pode ser editada. Reabra o fechamento.' };
    const { data, error: e } = await supabase.from('fin_expenses')
      .update({ description: d.description.trim(), category: d.category, amount: r2(d.amount), spent_at: d.spent_at })
      .eq('id', id).is('closing_id', null).select('*').single();
    if (e || !data) return fail(e, 'Não foi possível salvar a despesa.');
    setDespesas((prev) => prev.map((x) => (x.id === id ? toDespesa(data) : x)).sort((a, b) => b.spent_at.localeCompare(a.spent_at)));
    return { ok: true };
  }, [despesas]);

  /* ── Movimentações de caixa (entradas e saídas avulsas) ── */
  const addMove = useCallback(async (m: NewMove): Promise<Result> => {
    if (movesMissing) return { ok: false, error: 'Rode o script sql/33_financeiro_catalogo_caixa.sql no Supabase.' };
    const { data, error: e } = await supabase.from('fin_cash_moves')
      .insert({ kind: m.kind, amount: r2(m.amount), reason: m.reason.trim(), moved_at: m.moved_at }).select('*').single();
    if (e || !data) return fail(e, 'Não foi possível salvar a movimentação.');
    setMoves((prev) => [toMove(data), ...prev].sort((a, b) => b.moved_at.localeCompare(a.moved_at)));
    return { ok: true };
  }, [movesMissing]);

  const updateMove = useCallback(async (id: string, m: NewMove): Promise<Result> => {
    if (moves.find((x) => x.id === id)?.closing_id) return { ok: false, error: 'Movimentação de caixa já fechado não pode ser editada. Reabra o fechamento.' };
    const { data, error: e } = await supabase.from('fin_cash_moves')
      .update({ kind: m.kind, amount: r2(m.amount), reason: m.reason.trim(), moved_at: m.moved_at })
      .eq('id', id).is('closing_id', null).select('*').single();
    if (e || !data) return fail(e, 'Não foi possível salvar a movimentação.');
    setMoves((prev) => prev.map((x) => (x.id === id ? toMove(data) : x)).sort((a, b) => b.moved_at.localeCompare(a.moved_at)));
    return { ok: true };
  }, [moves]);

  const removeMove = useCallback(async (id: string): Promise<Result> => {
    if (moves.find((x) => x.id === id)?.closing_id) return { ok: false, error: 'Movimentação de caixa já fechado não pode ser excluída. Reabra o fechamento.' };
    const { error: e } = await supabase.from('fin_cash_moves').delete().eq('id', id).is('closing_id', null);
    if (e) return fail(e, 'Não foi possível excluir a movimentação.');
    setMoves((prev) => prev.filter((x) => x.id !== id));
    return { ok: true };
  }, [moves]);

  /* ── Catálogo de produtos padrão ── */
  const catalogError = (e: DbError): Result =>
    /is_catalog|sort_order|active/i.test(e.message ?? '')
      ? { ok: false, error: 'Rode o script sql/33_financeiro_catalogo_caixa.sql no Supabase para usar o catálogo de produtos.' }
      : fail(e, 'Não foi possível salvar o catálogo.');

  /** Cria ou atualiza produtos do catálogo. oldKeys: nomes antigos de quem foi renomeado (saem do catálogo). */
  const saveCatalog = useCallback(async (list: NewCatalogItem[], oldKeys: string[] = []): Promise<Result> => {
    if (missing) return { ok: false, error: 'Rode o script sql/30_financeiro.sql no Supabase.' };
    if (!list.length) return { ok: true };
    const now = new Date().toISOString();
    const { error: e } = await supabase.from('fin_product_costs').upsert(
      list.map((c) => ({ product_key: c.key, unit_cost: r2(c.cost), list_price: c.list == null ? null : r2(c.list), is_catalog: true, active: c.active, sort_order: c.sort, updated_at: now })),
      { onConflict: 'product_key' },
    );
    if (e) return catalogError(e);
    if (oldKeys.length) await supabase.from('fin_product_costs').update({ is_catalog: false }).in('product_key', oldKeys);
    await load();
    return { ok: true };
  }, [missing, load]);

  /** Tira do catálogo. O custo e o preço de tabela continuam valendo para vendas antigas. */
  const removeCatalogItem = useCallback(async (key: string): Promise<Result> => {
    const { error: e } = await supabase.from('fin_product_costs').update({ is_catalog: false }).eq('product_key', key);
    if (e) return catalogError(e);
    setCatalogo((prev) => prev.filter((c) => c.key !== key));
    return { ok: true };
  }, []);

  const saveConfig = useCallback(async (cfg: FinConfig): Promise<Result> => {
    if (missing) return { ok: false, error: 'Rode o script sql/30_financeiro.sql no Supabase.' };
    const { error: e } = await supabase.from('fin_config').upsert({ id: 1, ...cfg, updated_at: new Date().toISOString() });
    if (e) return fail(e, 'Não foi possível salvar as taxas.');
    setConfig(cfg);
    return { ok: true };
  }, [missing]);

  /** Salva custo e preço de tabela de cada produto (list = null apaga o preço de tabela). */
  const saveCustos = useCallback(async (list: { key: string; cost: number; list: number | null }[]): Promise<Result> => {
    if (missing) return { ok: false, error: 'Rode o script sql/30_financeiro.sql no Supabase.' };
    if (!list.length) return { ok: true };
    const now = new Date().toISOString();
    const { error: e } = await supabase
      .from('fin_product_costs')
      .upsert(
        list.map((c) => ({ product_key: c.key, unit_cost: r2(c.cost), list_price: c.list == null ? null : r2(c.list), updated_at: now })),
        { onConflict: 'product_key' },
      );
    if (e) {
      if (/list_price/i.test(e.message ?? '')) return { ok: false, error: 'Rode o script sql/32_financeiro_precos_tabela.sql no Supabase para salvar preços de tabela.' };
      return fail(e, 'Não foi possível salvar os custos.');
    }
    setCustos((prev) => { const next = { ...prev }; list.forEach((c) => { next[c.key] = r2(c.cost); }); return next; });
    setTabela((prev) => {
      const next = { ...prev };
      list.forEach((c) => { if (c.list == null) delete next[c.key]; else next[c.key] = r2(c.list); });
      return next;
    });
    return { ok: true };
  }, [missing]);

  const addDespesa = useCallback(async (d: NewDespesa): Promise<Result> => {
    if (missing) return { ok: false, error: 'Rode o script sql/30_financeiro.sql no Supabase.' };
    const { data, error: e } = await supabase
      .from('fin_expenses')
      .insert({ description: d.description.trim(), category: d.category, amount: r2(d.amount), spent_at: d.spent_at })
      .select('*').single();
    if (e || !data) return fail(e, 'Não foi possível salvar a despesa.');
    setDespesas((prev) => [toDespesa(data), ...prev].sort((a, b) => b.spent_at.localeCompare(a.spent_at)));
    return { ok: true };
  }, [missing]);

  const removeDespesa = useCallback(async (id: string): Promise<Result> => {
    const target = despesas.find((d) => d.id === id);
    if (target?.closing_id) return { ok: false, error: 'Despesa de caixa já fechado não pode ser excluída. Reabra o fechamento.' };
    const { error: e } = await supabase.from('fin_expenses').delete().eq('id', id).is('closing_id', null);
    if (e) return fail(e, 'Não foi possível excluir a despesa.');
    setDespesas((prev) => prev.filter((d) => d.id !== id));
    return { ok: true };
  }, [despesas]);

  /** Salva o fechamento e "tranca" as despesas dele. Se algo falhar no meio, desfaz. */
  const fecharCaixa = useCallback(async (n: NewFechamento): Promise<Result> => {
    if (missing) return { ok: false, error: 'Rode o script sql/30_financeiro.sql no Supabase.' };
    const moveIds = n.moveIds ?? [];
    if (!n.orderIds.length && !n.expenseIds.length && !moveIds.length) return { ok: false, error: 'Não há nada para fechar.' };
    const { data, error: e } = await supabase.from('fin_closings').insert({
      period_start: n.periodStart,
      period_end: n.periodEnd,
      closed_by: n.closedBy,
      gross: n.gross, fees: n.fees, product_costs: n.productCosts, expenses: n.expenses, net: n.net,
      counted_amount: n.countedAmount,
      ...(movesMissing ? {} : {
        opening_balance: n.openingBalance ?? null, expected_cash: n.expectedCash ?? null,
        difference: n.difference ?? null, difference_reason: n.differenceReason?.trim() || null,
      }),
      orders_count: n.ordersCount, items_count: n.itemsCount,
      order_ids: n.orderIds,
      snapshot: n.snapshot,
      notes: n.notes.trim() || null,
    }).select('id').single();
    if (e || !data) return fail(e, 'Não foi possível fechar o caixa.');

    if (n.expenseIds.length) {
      const { error: e2 } = await supabase.from('fin_expenses').update({ closing_id: data.id }).in('id', n.expenseIds);
      if (e2) {
        await supabase.from('fin_closings').delete().eq('id', data.id); // desfaz
        return fail(e2, 'Não foi possível fechar o caixa (despesas).');
      }
    }
    if (moveIds.length && !movesMissing) {
      const { error: e3 } = await supabase.from('fin_cash_moves').update({ closing_id: data.id }).in('id', moveIds);
      if (e3) {
        await supabase.from('fin_closings').delete().eq('id', data.id); // desfaz (as despesas voltam sozinhas)
        return fail(e3, 'Não foi possível fechar o caixa (movimentações).');
      }
    }
    await load();
    return { ok: true };
  }, [missing, movesMissing, load]);

  /** Reabre o fechamento: pedidos e despesas voltam para o caixa aberto. */
  const reabrirCaixa = useCallback(async (id: string): Promise<Result> => {
    const { error: e } = await supabase.from('fin_closings').delete().eq('id', id);
    if (e) return fail(e, 'Não foi possível reabrir o caixa.');
    await load();
    return { ok: true };
  }, [load]);

  return {
    config, custos, tabela, despesas, fechamentos, manualSales, manualMissing, loading, missing, error,
    moves, movesMissing, catalogo, catalogMissing,
    reload: load, saveConfig, saveCustos, addManualSales, removeManualSale, updateManualSaleDate, updateManualSale, addDespesa, updateDespesa, removeDespesa,
    addMove, updateMove, removeMove, saveCatalog, removeCatalogItem, fecharCaixa, reabrirCaixa,
  };
}
