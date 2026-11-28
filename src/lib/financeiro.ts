import { PAYMENT_LABEL, isFinalized, type Order } from './orders';

/* ───────────────────────── Tipos ───────────────────────── */

export const CATEGORIAS = ['Material', 'Frete', 'Marketing', 'Ferramentas', 'Impostos', 'Outros'] as const;

export interface Despesa {
  id: string;
  description: string;
  category: string;
  amount: number;
  spent_at: string; // AAAA-MM-DD
  created_at: string;
  closing_id: string | null;
}

export type CustoMap = Record<string, number>;

export interface FinConfig {
  fee_pix_pct: number;
  fee_card_pct: number;
}
export const DEFAULT_CONFIG: FinConfig = { fee_pix_pct: 0, fee_card_pct: 0 };

export interface ProdutoLinha {
  key: string;
  name: string;
  qty: number;
  revenue: number;
  cost: number;
  profit: number;
  /** Desconto concedido: (preço de tabela − preço cobrado) × qtd. */
  discount: number;
  unitPrices: number[];
}

export interface PagLinha {
  method: string;
  label: string;
  count: number;
  gross: number;
  fees: number;
}

export interface PedidoLinha {
  id: string;
  number: string;
  date: string; // ISO da venda
  customer: string;
  payment: string;
  gross: number;
  fee: number;
}

export interface DespesaLinha {
  description: string;
  category: string;
  amount: number;
  date: string; // AAAA-MM-DD
}

export interface MoveLinha {
  kind: 'entrada' | 'saida';
  amount: number;
  reason: string;
  date: string; // AAAA-MM-DD
}

export interface Snapshot {
  discounts?: number;
  /** Entradas e saídas avulsas do caixa (gravadas no fechamento). */
  moves?: MoveLinha[];
  products: ProdutoLinha[];
  payments: PagLinha[];
  orders: PedidoLinha[];
  expenses: DespesaLinha[];
}

export interface Resumo extends Snapshot {
  discounts: number;
  /** Valor de tabela = receita bruta + descontos. */
  listTotal: number;
  gross: number;
  fees: number;
  costs: number;
  expensesTotal: number;
  net: number;
  margin: number; // % do lucro líquido sobre a receita bruta
  count: number;
  items: number;
  avg: number;
}

export interface Fechamento {
  id: string;
  period_start: string;
  period_end: string;
  closed_at: string;
  closed_by: string | null;
  gross: number;
  fees: number;
  product_costs: number;
  expenses: number;
  net: number;
  counted_amount: number | null;
  /** Saldo com que o caixa abriu (o valor real do fechamento anterior). */
  opening_balance: number | null;
  /** Saldo que deveria haver: inicial + vendas + entradas − despesas − saídas. */
  expected_cash: number | null;
  /** Valor real contado − esperado (sobra +, falta −). */
  difference: number | null;
  difference_reason: string | null;
  orders_count: number;
  items_count: number;
  order_ids: string[];
  snapshot: Snapshot;
  notes: string | null;
}

/* ───────────────────────── Utilidades ───────────────────────── */

/** Arredonda em centavos (evita 0,1 + 0,2 = 0,30000000000000004). */
export const r2 = (n: number) => Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;

/** Número em formato brasileiro para planilha: 1234,50 */
export const num = (n: number) => r2(n).toFixed(2).replace('.', ',');

export const brl = (n: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(r2(n));

/** Dia local (AAAA-MM-DD) de uma data ISO. */
export const localDay = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const todayKey = () => localDay(new Date().toISOString());

/** AAAA-MM-DD → DD/MM/AAAA */
export const fmtDay = (key: string) => {
  const [y, m, d] = key.split('-');
  return y && m && d ? `${d}/${m}/${y}` : key || '—';
};
export const fmtDateTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';

export const monthKey = (iso: string) => localDay(iso).slice(0, 7);
export const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
};

/** "1.234,56" / "12,5" / "12.50" → número; vazio ou inválido → null. */
export function parseMoney(input: string): number | null {
  const s = input.trim().replace(/[R$\s]/g, '');
  if (!s) return null;
  const normalized = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

/* ───────────────────────── Períodos ───────────────────────── */

export type Period = '7' | '30' | '90' | 'todos' | string; // string = mês AAAA-MM
export interface Range { from: string | null; to: string | null }

export function rangeOf(p: Period): Range {
  if (p === 'todos') return { from: null, to: null };
  if (/^\d{4}-\d{2}$/.test(p)) {
    const [y, m] = p.split('-').map(Number);
    const last = new Date(y, m, 0).getDate();
    return { from: `${p}-01`, to: `${p}-${String(last).padStart(2, '0')}` };
  }
  const d = new Date();
  d.setDate(d.getDate() - (Number(p) - 1));
  return { from: localDay(d.toISOString()), to: null };
}
export const inRange = (day: string, r: Range) => (!r.from || day >= r.from) && (!r.to || day <= r.to);

export const periodLabel = (p: Period) =>
  p === 'todos' ? 'Todo o período' : /^\d{4}-\d{2}$/.test(p) ? monthLabel(p) : `Últimos ${p} dias`;

/* ───────────────────────── Regras de venda ───────────────────────── */

/** Produto = nome + formato, igual aparece no pedido. */
export const productKey = (it: { name: string; format?: string }) =>
  `${it.name}${it.format ? ` · ${it.format}` : ''}`.trim();

/** Valor bruto do pedido = soma (preço × qtd) dos itens; sem preço nos itens, usa o subtotal. */
export const itemsTotal = (o: Order) =>
  (o.items ?? []).reduce((a, it) => a + Number(it.price || 0) * Number(it.qty || 0), 0);
export const grossOf = (o: Order): number => {
  const s = itemsTotal(o);
  return r2(s > 0 ? s : Number(o.subtotal || 0));
};

/** VENDA = pago ou fechado (concluído, produção, enviado, entregue). Cancelado nunca conta. */
export const isSold = (o: Order) => o.status !== 'cancelado' && (o.status === 'pago' || isFinalized(o));

/** Data de referência da venda. */
export const soldAt = (o: Order) => o.finalized_at || o.updated_at || o.created_at;

export const feeOf = (o: Order, cfg: FinConfig): number => {
  const pct = o.payment_method === 'pix' ? cfg.fee_pix_pct : o.payment_method === 'cartao' ? cfg.fee_card_pct : 0;
  return r2((grossOf(o) * pct) / 100);
};

/* ───────────────────────── Cálculo ───────────────────────── */

export function summarize(sold: Order[], despesas: Despesa[], custos: CustoMap, cfg: FinConfig, tabela: CustoMap = {}): Resumo {
  const prod = new Map<string, ProdutoLinha>();
  const pay = new Map<string, PagLinha>();
  const orders: PedidoLinha[] = [];
  let items = 0;

  for (const o of sold) {
    const gross = grossOf(o);
    const fee = feeOf(o, cfg);
    const method = o.payment_method ?? 'nd';

    const p = pay.get(method) ?? {
      method,
      label: o.payment_method ? PAYMENT_LABEL[o.payment_method] ?? o.payment_method : 'Não informado',
      count: 0, gross: 0, fees: 0,
    };
    p.count += 1; p.gross = r2(p.gross + gross); p.fees = r2(p.fees + fee);
    pay.set(method, p);

    orders.push({
      id: o.id, number: o.order_number, date: soldAt(o), customer: o.customer_name || '—',
      payment: p.label, gross, fee,
    });

    const lines = o.items ?? [];
    const hasPrice = itemsTotal(o) > 0;
    if (!hasPrice && gross > 0) {
      // Pedido sem preço nos itens: o total fecha com o subtotal, numa linha à parte.
      const key = '(pedido sem preço nos itens)';
      const l = prod.get(key) ?? { key, name: key, qty: 0, revenue: 0, cost: 0, profit: 0, discount: 0, unitPrices: [] };
      const q = lines.reduce((a, it) => a + Number(it.qty || 0), 0);
      l.qty += q; l.revenue = r2(l.revenue + gross);
      prod.set(key, l);
      items += q;
      continue;
    }
    for (const it of lines) {
      const key = productKey(it);
      const qty = Number(it.qty || 0);
      const price = Number(it.price || 0);
      const unitCost = custos[key] ?? 0;
      const l = prod.get(key) ?? { key, name: key, qty: 0, revenue: 0, cost: 0, profit: 0, discount: 0, unitPrices: [] };
      const unitList = it.list_price ?? tabela[key];
      if (unitList && unitList > price) l.discount = r2(l.discount + (unitList - price) * qty);
      l.qty += qty;
      l.revenue = r2(l.revenue + price * qty);
      l.cost = r2(l.cost + unitCost * qty);
      if (!l.unitPrices.includes(price)) l.unitPrices.push(price);
      prod.set(key, l);
      items += qty;
    }
  }

  const products = Array.from(prod.values())
    .map((l) => ({ ...l, profit: r2(l.revenue - l.cost) }))
    .sort((a, b) => b.revenue - a.revenue);
  const payments = Array.from(pay.values()).sort((a, b) => b.gross - a.gross);

  const gross = r2(orders.reduce((a, o) => a + o.gross, 0));
  const fees = r2(orders.reduce((a, o) => a + o.fee, 0));
  const costs = r2(products.reduce((a, l) => a + l.cost, 0));
  const expensesTotal = r2(despesas.reduce((a, d) => a + d.amount, 0));
  const net = r2(gross - fees - costs - expensesTotal);
  const discounts = r2(products.reduce((a, l) => a + l.discount, 0));

  return {
    gross, fees, costs, expensesTotal, net, discounts, listTotal: r2(gross + discounts),
    margin: gross > 0 ? (net / gross) * 100 : 0,
    count: orders.length,
    items,
    avg: orders.length ? r2(gross / orders.length) : 0,
    products, payments,
    orders: orders.sort((a, b) => b.date.localeCompare(a.date)),
    expenses: despesas
      .map((d) => ({ description: d.description, category: d.category, amount: d.amount, date: d.spent_at }))
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}

/* ───────────────────────── Exportação ───────────────────────── */

/** Evita que o Excel execute texto digitado (=, +, -, @) como fórmula. */
const safe = (s: string) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);

export function downloadCsv(filename: string, rows: Record<string, string | number>[]): boolean {
  if (!rows.length) return false;
  const headers = Object.keys(rows[0]);
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv =
    '\uFEFF' + // BOM: o Excel abre os acentos certinho
    [headers.map(esc).join(';'), ...rows.map((r) => headers.map((h) => esc(r[h])).join(';'))].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

/** Uma linha por item vendido — a planilha que o contador pede. */
export function salesRows(sold: Order[], custos: CustoMap, cfg: FinConfig, tabela: CustoMap = {}) {
  const rows: Record<string, string | number>[] = [];
  for (const o of [...sold].sort((a, b) => soldAt(a).localeCompare(soldAt(b)))) {
    const lines = o.items ?? [];
    const pay = o.payment_method ? PAYMENT_LABEL[o.payment_method] ?? o.payment_method : 'Não informado';
    const base = {
      Pedido: o.order_number,
      'Data da venda': fmtDateTime(soldAt(o)),
      Cliente: safe(o.customer_name || ''),
      Pagamento: pay,
      Status: o.status,
    };
    if (!lines.length || itemsTotal(o) <= 0) {
      rows.push({ ...base, Produto: '(sem itens com preço)', Qtd: lines.reduce((a, it) => a + Number(it.qty || 0), 0), 'Valor unitário': '', 'Valor de tabela': '', 'Desconto': '', 'Receita bruta': num(grossOf(o)), 'Custo': '', 'Taxa do pedido': num(feeOf(o, cfg)) });
      continue;
    }
    lines.forEach((it, i) => {
      const key = productKey(it);
      const qty = Number(it.qty || 0);
      const price = Number(it.price || 0);
      const unitList = it.list_price ?? tabela[key];
      const disc = unitList && unitList > price ? (unitList - price) * qty : 0;
      rows.push({
        ...base,
        Produto: safe(key),
        Qtd: qty,
        'Valor unitário': num(price),
        'Valor de tabela': unitList ? num(unitList * qty) : '',
        Desconto: disc ? num(disc) : '',
        'Receita bruta': num(Number(it.price || 0) * qty),
        Custo: num((custos[key] ?? 0) * qty),
        // A taxa é do pedido todo: aparece só na primeira linha para não duplicar na soma.
        'Taxa do pedido': i === 0 ? num(feeOf(o, cfg)) : '',
      });
    });
  }
  return rows;
}

export const productRows = (r: Snapshot) =>
  r.products.map((p) => ({
    Produto: safe(p.name),
    'Valor unitário': p.unitPrices.length === 1 ? num(p.unitPrices[0]) : 'variável',
    'Qtd vendida': p.qty,
    'Valor de tabela': num(p.revenue + (p.discount || 0)),
    Desconto: num(p.discount || 0),
    'Receita bruta': num(p.revenue),
    'Custo total': num(p.cost),
    Lucro: num(p.profit),
  }));

export const expenseRows = (list: DespesaLinha[]) =>
  list.map((d) => ({ Data: fmtDay(d.date), Descrição: safe(d.description), Categoria: d.category, Valor: num(d.amount) }));

/* ───────────────────────── Relatório em PDF (imprimir) ───────────────────────── */

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface ReportTable { title: string; head: string[]; rows: string[][]; right?: number[]; foot?: string[] }
export interface ReportOptions {
  title: string;
  subtitle?: string;
  meta?: string[];
  kpis: [string, string][];
  tables: ReportTable[];
}

/** Abre o relatório numa janela pronta para "Salvar como PDF" / imprimir. Retorna false se o navegador bloqueou. */
export function printReport(o: ReportOptions): boolean {
  const w = window.open('', '_blank');
  if (!w) return false;
  const tbl = (t: ReportTable) => {
    const right = new Set(t.right ?? []);
    const cell = (v: string, i: number, tag: 'td' | 'th') => `<${tag}${right.has(i) ? ' class="r"' : ''}>${esc(v)}</${tag}>`;
    return `<section><h2>${esc(t.title)}</h2><table><thead><tr>${t.head.map((h, i) => cell(h, i, 'th')).join('')}</tr></thead><tbody>${
      t.rows.length ? t.rows.map((r) => `<tr>${r.map((v, i) => cell(v, i, 'td')).join('')}</tr>`).join('') : `<tr><td colspan="${t.head.length}" class="muted">Sem registros.</td></tr>`
    }</tbody>${t.foot ? `<tfoot><tr>${t.foot.map((v, i) => cell(v, i, 'td')).join('')}</tr></tfoot>` : ''}</table></section>`;
  };
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(o.title)}</title><style>
*{box-sizing:border-box}body{font:13px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#111;margin:0;padding:28px}
h1{font-size:22px;margin:0}h2{font-size:15px;margin:22px 0 8px}.sub{color:#555;margin:4px 0 0}.meta{color:#555;font-size:12px;margin-top:2px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0}.k{border:1px solid #ddd;border-radius:8px;padding:10px 12px}
.k small{color:#666;display:block}.k b{font-size:17px}table{width:100%;border-collapse:collapse}th,td{padding:6px 8px;border-bottom:1px solid #e5e5e5;text-align:left}
th{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#555}.r{text-align:right;font-variant-numeric:tabular-nums}tfoot td{font-weight:700;border-top:2px solid #111;border-bottom:0}
.muted{color:#888}footer{margin-top:28px;color:#888;font-size:11px}section{break-inside:avoid}@media print{body{padding:0}}
</style></head><body><h1>${esc(o.title)}</h1>${o.subtitle ? `<p class="sub">${esc(o.subtitle)}</p>` : ''}${(o.meta ?? []).map((m) => `<p class="meta">${esc(m)}</p>`).join('')}
<div class="kpis">${o.kpis.map(([l, v]) => `<div class="k"><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join('')}</div>
${o.tables.map(tbl).join('')}<footer>Gerado em ${esc(fmtDateTime(new Date().toISOString()))} · AirNext Admin</footer></body></html>`;
  w.document.open(); w.document.write(html); w.document.close();
  w.focus();
  window.setTimeout(() => { try { w.print(); } catch { /* o usuário imprime manualmente */ } }, 350);
  return true;
}

export function reportOf(title: string, subtitle: string, meta: string[], r: Snapshot & { gross: number; fees: number; costs: number; expensesTotal: number; net: number; count: number; items: number }): ReportOptions {
  const margin = r.gross > 0 ? (r.net / r.gross) * 100 : 0;
  const discounts = typeof r.discounts === 'number' ? r.discounts : r.products.reduce((a, p) => a + (p.discount || 0), 0);
  return {
    title, subtitle, meta,
    kpis: [
      ['Receita bruta (cobrado)', brl(r.gross)],
      ['Valor de tabela', brl(r.gross + discounts)],
      ['Descontos concedidos', brl(discounts)],
      ['Taxas de pagamento', brl(r.fees)],
      ['Custo dos produtos', brl(r.costs)],
      ['Despesas', brl(r.expensesTotal)],
      ['Lucro líquido', `${brl(r.net)} (${margin.toFixed(1).replace('.', ',')}%)`],
      ['Pedidos / itens', `${r.count} / ${r.items}`],
    ],
    tables: [
      {
        title: 'Receita por produto',
        head: ['Produto', 'Qtd', 'Receita bruta', 'Desconto', 'Custo', 'Lucro'],
        right: [1, 2, 3, 4, 5],
        rows: r.products.map((p) => [p.name, String(p.qty), brl(p.revenue), brl(p.discount || 0), brl(p.cost), brl(p.profit)]),
        foot: ['Total', String(r.items), brl(r.gross), brl(discounts), brl(r.costs), brl(r.gross - r.costs)],
      },
      {
        title: 'Por forma de pagamento',
        head: ['Pagamento', 'Pedidos', 'Receita bruta', 'Taxas'],
        right: [1, 2, 3],
        rows: r.payments.map((p) => [p.label, String(p.count), brl(p.gross), brl(p.fees)]),
      },
      {
        title: 'Despesas',
        head: ['Data', 'Descrição', 'Categoria', 'Valor'],
        right: [3],
        rows: r.expenses.map((d) => [fmtDay(d.date), d.description, d.category, brl(d.amount)]),
        foot: ['', 'Total', '', brl(r.expensesTotal)],
      },
      {
        title: 'Pedidos',
        head: ['Pedido', 'Data', 'Cliente', 'Pagamento', 'Valor'],
        right: [4],
        rows: r.orders.map((o) => [o.number, fmtDateTime(o.date), o.customer, o.payment, brl(o.gross)]),
        foot: ['', '', '', 'Total', brl(r.gross)],
      },
    ],
  };
}

/* ───────────────────────── Vendas lançadas à mão ───────────────────────── */

export interface ManualSale {
  id: string;
  sale_number: string;
  customer_name: string;
  customer_id: string | null;
  items: { name: string; format?: string; qty: number; price: number; list_price?: number }[];
  total: number;
  payment_method: 'pix' | 'cartao' | null;
  sold_at: string; // AAAA-MM-DD
  notes: string | null;
  created_at: string;
}

/** Transforma a venda manual num "pedido pago" para entrar em todos os cálculos. */
export function manualToOrder(m: ManualSale): Order {
  const [y, mo, d] = m.sold_at.split('-').map(Number);
  const noon = new Date(y, (mo || 1) - 1, d || 1, 12).toISOString(); // meio-dia local: o dia nunca "escorrega"
  return {
    id: `manual:${m.id}`,
    order_number: m.sale_number,
    source: 'manual',
    items: m.items,
    subtotal: m.total,
    customer_name: m.customer_name,
    customer_phone: null,
    payment_method: m.payment_method,
    notes: m.notes,
    status: 'pago',
    admin_notes: null,
    seen: true,
    finalized_at: noon,
    created_at: noon,
    updated_at: noon,
  };
}

export const newSaleNumber = () => `MAN-${todayKey().replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

/** Texto sem acento, minúsculo e só letras/números — para comparar nomes. */
export const normalizeName = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

interface CustomerLike { id: string; name: string; company?: string }
interface ProductLike { customerId?: string; activatedAt?: string }

/** Acha o cliente do painel pelo nome (aceita nome ou empresa, ignorando acento e maiúscula). */
export function matchCustomer<T extends CustomerLike>(query: string, customers: T[]): T | null {
  const q = normalizeName(query).split(' ').filter((t) => t.length > 1);
  if (!q.length) return null;
  let best: { c: T; score: number } | null = null;
  for (const c of customers) {
    for (const field of [c.name, c.company ?? '']) {
      const words = normalizeName(field).split(' ');
      if (!words.join('')) continue;
      const hits = q.filter((t) => words.some((w) => w === t || w.startsWith(t) || t.startsWith(w))).length;
      const score = hits / q.length;
      if (score >= 0.99 && (!best || score > best.score)) best = { c, score };
    }
  }
  return best ? best.c : null;
}

/** Data (AAAA-MM-DD) da primeira ativação de produto do cliente, ou null. */
export function activationDay(customerId: string, products: ProductLike[]): string | null {
  const days = products
    .filter((p) => p.customerId === customerId && p.activatedAt)
    .map((p) => localDay(p.activatedAt as string))
    .filter(Boolean)
    .sort();
  return days[0] ?? null;
}

/** Preços de tabela da AirNext. */
export function defaultListPrice(name: string): number | null {
  if (name.includes('+')) return null; // combos não têm preço de tabela único
  const n = normalizeName(name);
  if (n === 'airnext stand' || n === 'stand') return 129.9;
  if (/^(airnext )?stand personaliz/.test(n)) return 149.9;
  if (n === 'airnext google' || n === 'airnext google plaquinha' || n === 'plaquinha google') return 79.9;
  return null;
}

/** Monta os itens de uma venda com total fechado em centavos (sem sobra de arredondamento). */
export function itemsFromTotal(name: string, qty: number, total: number, listTotal?: number | null) {
  const q = Math.max(1, Math.round(qty));
  const unit = r2(total / q);
  const withList = (n: number, l: number | null | undefined) => (l && l > 0 ? { list_price: r2(l / n) } : {});
  if (r2(unit * q) === r2(total)) return [{ name, qty: q, price: unit, ...withList(q, listTotal) }];
  return [{ name: q > 1 ? `${q}x ${name}` : name, qty: 1, price: r2(total), ...withList(1, listTotal) }];
}

/* ───────────── Clientes ativos ainda sem venda lançada ───────────── */

interface CustomerForSale { id: string; name: string; company?: string; productCount: number }

/**
 * Clientes com produto no painel que ainda não têm venda registrada (site ou lançada).
 * Não é uma lista fixa: some sozinha quando a venda é lançada ou o cliente é ocultado.
 */
export function pendingCustomers<T extends CustomerForSale>(
  customers: T[], manual: ManualSale[], soldNames: Set<string>, dismissed: string[],
): T[] {
  const withSale = new Set(manual.map((m) => m.customer_id).filter((x): x is string => !!x));
  return customers.filter((c) =>
    c.productCount > 0 &&
    !dismissed.includes(c.id) &&
    !withSale.has(c.id) &&
    !soldNames.has(normalizeName(c.name)) &&
    !(c.company && soldNames.has(normalizeName(c.company))),
  );
}


/* ───────────── Catálogo de produtos padrão ───────────── */

/** Produto do catálogo padrão (guardado em fin_product_costs com is_catalog = true). */
export interface CatalogItem {
  key: string;
  /** Preço padrão de venda (preço de tabela). */
  list: number | null;
  cost: number;
  active: boolean;
  sort: number;
}

/** Sugestões para começar o catálogo com um clique. */
export const CATALOGO_PADRAO: { key: string; list: number }[] = [
  { key: 'AirNext Stand', list: 129.9 },
  { key: 'AirNext Stand Personalizado', list: 149.9 },
  { key: 'AirNext Google Plaquinha', list: 79.9 },
];

/* ───────────── Caixa: movimentações, saldo esperado e diferença ───────────── */

export interface CashMove {
  id: string;
  kind: 'entrada' | 'saida';
  amount: number;
  reason: string;
  moved_at: string; // AAAA-MM-DD
  created_at: string;
  closing_id: string | null;
}

export const MOTIVOS_ENTRADA = ['Troco inicial', 'Venda em dinheiro', 'Aporte do dono', 'Reembolso recebido', 'Outro'] as const;
export const MOTIVOS_SAIDA = ['Retirada do dono', 'Compra de material', 'Frete', 'Troco devolvido', 'Sangria', 'Outro'] as const;
export const MOTIVOS_DIFERENCA = ['Venda não lançada', 'Retirada sem registro', 'Troco errado', 'Taxa diferente do previsto', 'Erro de contagem', 'Outro'] as const;

export interface CashFlow {
  opening: number;
  /** Vendas recebidas, já sem as taxas de pagamento. */
  received: number;
  entradas: number;
  despesas: number;
  saidas: number;
  expected: number;
}

/** Saldo esperado do caixa = inicial + vendas líquidas + entradas − despesas − saídas. */
export function cashFlow(opening: number, c: { gross: number; fees: number; expensesTotal: number }, moves: CashMove[]): CashFlow {
  const received = r2(c.gross - c.fees);
  const entradas = r2(moves.filter((m) => m.kind === 'entrada').reduce((a, m) => a + m.amount, 0));
  const saidas = r2(moves.filter((m) => m.kind === 'saida').reduce((a, m) => a + m.amount, 0));
  const despesas = r2(c.expensesTotal);
  return { opening: r2(opening), received, entradas, despesas, saidas, expected: r2(opening + received + entradas - despesas - saidas) };
}
