import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Banknote, CheckCircle2, ChevronDown, Download, FileText, Lock, Package, Percent,
  Plus, Receipt, RotateCcw, ShoppingBag, Tag, Trash2, TrendingUp, Wallet,
} from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import { Modal } from '@/components/admin/ui/Modal';
import type { Order } from '@/lib/orders';
import type { Customer } from '@/types/admin';
import { FinanceiroVendas } from './FinanceiroVendas';
import { FinanceiroAgente } from './FinanceiroAgente';
import { type AgentContext, buildInsights } from '@/lib/financeiroAgent';
import { Field, Panel, btn, btnPrimary, input } from './FinanceiroUi';
import { useFinanceiro } from '@/hooks/useFinanceiro';
import {
  CATEGORIAS, brl, downloadCsv, expenseRows, fmtDateTime, fmtDay, inRange, isSold, localDay, monthKey, monthLabel,
  defaultListPrice, grossOf, manualToOrder, normalizeName, pendingCustomers, num, parseMoney, periodLabel, printReport, productKey, productRows, r2, rangeOf, reportOf, salesRows, soldAt,
  summarize, todayKey, type Fechamento, type Period,
} from '@/lib/financeiro';

interface Props {
  orders: Order[];
  loading: boolean;
  error: string | null;
  adminName?: string;
  customers: Customer[];
}

type Tab = 'resumo' | 'agente' | 'caixa' | 'vendas' | 'despesas' | 'custos' | 'historico';
type Notice = { type: 'ok' | 'err'; text: string } | null;

const TABS: { id: Tab; label: string }[] = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'agente', label: 'Agente de caixa' },
  { id: 'caixa', label: 'Caixa' },
  { id: 'vendas', label: 'Vendas lançadas' },
  { id: 'despesas', label: 'Despesas' },
  { id: 'custos', label: 'Custos e taxas' },
  { id: 'historico', label: 'Fechamentos' },
];

const pct = (n: number) => `${n.toFixed(1).replace('.', ',')}%`;
const fmtInput = (n: number | undefined) => (n == null ? '' : String(n).replace('.', ','));

/* ───────────── Peças visuais ───────────── */

function Kpi({ icon: Icon, label, value, hint, tone = 'default' }: {
  icon: React.ElementType; label: string; value: string; hint?: string; tone?: 'default' | 'main' | 'bad';
}) {
  return (
    <div className={cn('rounded-2xl border p-4 sm:p-5', tone === 'main' ? 'border-neon-500/40 bg-neon-500/[0.06]' : 'border-zinc-800 bg-zinc-900')}>
      <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        <Icon className={cn('h-4 w-4', tone === 'main' ? 'text-neon-300' : 'text-zinc-400')} />
        {label}
      </div>
      <p className={cn('mt-2 font-semibold tabular-nums', tone === 'main' ? 'text-2xl text-neon-300 sm:text-3xl' : tone === 'bad' ? 'text-xl text-red-300 sm:text-2xl' : 'text-xl text-zinc-100 sm:text-2xl')}>{value}</p>
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

/* ───────────── Tela ───────────── */

export function FinanceiroView({ orders: siteOrders, loading, error, adminName, customers }: Props) {
  const fin = useFinanceiro();
  // Pedidos do site + vendas lançadas à mão: tudo entra nos mesmos cálculos.
  const orders = useMemo<Order[]>(() => [...siteOrders, ...fin.manualSales.map(manualToOrder)], [siteOrders, fin.manualSales]);
  const [tab, setTab] = useState<Tab>('resumo');
  const [period, setPeriod] = useState<Period>('30');
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  // Caixa
  const [cutoff, setCutoff] = useState(todayKey());
  const [closeOpen, setCloseOpen] = useState(false);
  const [countedText, setCountedText] = useState('');
  const [closeNotes, setCloseNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  // Despesas
  const [dDesc, setDDesc] = useState('');
  const [dCat, setDCat] = useState<string>(CATEGORIAS[0]);
  const [dVal, setDVal] = useState('');
  const [dDate, setDDate] = useState(todayKey());

  // Custos e taxas
  const [costDraft, setCostDraft] = useState<Record<string, string>>({});
  const [listDraft, setListDraft] = useState<Record<string, string>>({});
  const [pixDraft, setPixDraft] = useState<string | null>(null);
  const [cardDraft, setCardDraft] = useState<string | null>(null);

  // Fechamentos
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reopenTarget, setReopenTarget] = useState<Fechamento | null>(null);

  // Clientes ocultados da lista "sem venda lançada" (fica salvo só neste navegador).
  const DISMISS_KEY = 'airnext:fin:dismissed';
  const [dismissed, setDismissed] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(DISMISS_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch { return []; }
  });
  const saveDismissed = (next: string[]) => {
    setDismissed(next);
    try { window.localStorage.setItem(DISMISS_KEY, JSON.stringify(next)); } catch { /* sem armazenamento: vale só nesta sessão */ }
  };

  const notify = (type: 'ok' | 'err', text: string) => setNotice({ type, text });
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), notice.type === 'err' ? 9000 : 4500);
    return () => window.clearTimeout(t);
  }, [notice]);

  /* ── Dados derivados ── */
  const soldAll = useMemo(() => orders.filter(isSold), [orders]);
  const months = useMemo(
    () => Array.from(new Set(soldAll.map((o) => monthKey(soldAt(o))).filter(Boolean))).sort().reverse(),
    [soldAll],
  );

  // Resumo do período escolhido (inclui vendas já fechadas em caixa).
  const range = useMemo(() => rangeOf(period), [period]);
  const soldPeriod = useMemo(() => soldAll.filter((o) => inRange(localDay(soldAt(o)), range)), [soldAll, range]);
  const despPeriod = useMemo(() => fin.despesas.filter((d) => inRange(d.spent_at, range)), [fin.despesas, range]);
  const resumo = useMemo(() => summarize(soldPeriod, despPeriod, fin.custos, fin.config, fin.tabela), [soldPeriod, despPeriod, fin.custos, fin.config, fin.tabela]);

  const pendingOrders = useMemo(() => orders.filter((o) => o.status !== 'cancelado' && !isSold(o)), [orders]);
  const pendingValue = useMemo(
    () => r2(pendingOrders.reduce((a, o) => a + summarize([o], [], {}, fin.config).gross, 0)),
    [pendingOrders, fin.config],
  );

  const byMonth = useMemo(() => {
    const map = new Map<string, number>();
    soldAll.forEach((o) => {
      const k = monthKey(soldAt(o));
      map.set(k, r2((map.get(k) ?? 0) + summarize([o], [], {}, fin.config).gross));
    });
    return Array.from(map, ([key, revenue]) => ({ key, revenue })).sort((a, b) => b.key.localeCompare(a.key)).slice(0, 6);
  }, [soldAll, fin.config]);

  // Caixa aberto: vendas e despesas que ainda não entraram em nenhum fechamento.
  const closedOrderIds = useMemo(() => new Set(fin.fechamentos.flatMap((f) => f.order_ids)), [fin.fechamentos]);
  const openSold = useMemo(
    () => soldAll.filter((o) => !closedOrderIds.has(o.id) && localDay(soldAt(o)) <= cutoff),
    [soldAll, closedOrderIds, cutoff],
  );
  const openExp = useMemo(() => fin.despesas.filter((d) => !d.closing_id && d.spent_at <= cutoff), [fin.despesas, cutoff]);
  const laterSold = useMemo(
    () => soldAll.filter((o) => !closedOrderIds.has(o.id) && localDay(soldAt(o)) > cutoff).length,
    [soldAll, closedOrderIds, cutoff],
  );
  const caixa = useMemo(() => summarize(openSold, openExp, fin.custos, fin.config, fin.tabela), [openSold, openExp, fin.custos, fin.config, fin.tabela]);
  const caixaExpected = r2(caixa.gross - caixa.fees);
  const countedValue = countedText.trim() ? parseMoney(countedText) : null;
  const countedInvalid = !!countedText.trim() && (countedValue === null || countedValue < 0);
  const canClose = !fin.missing && (openSold.length > 0 || openExp.length > 0);

  // Produtos conhecidos (para cadastrar custo).
  const knownProducts = useMemo(() => {
    const map = new Map<string, { key: string; price: number; qty: number }>();
    [...orders]
      .filter((o) => o.status !== 'cancelado')
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .forEach((o) => (o.items ?? []).forEach((it) => {
        const key = productKey(it);
        const cur = map.get(key);
        if (cur) cur.qty += Number(it.qty || 0);
        else map.set(key, { key, price: Number(it.price || 0), qty: Number(it.qty || 0) });
      }));
    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key, 'pt-BR'));
  }, [orders]);

  const despesasOpenTotal = useMemo(() => r2(fin.despesas.filter((d) => !d.closing_id).reduce((a, d) => a + d.amount, 0)), [fin.despesas]);

  // Clientes ativos sem venda lançada (some sozinho quando a venda é lançada ou o cliente é ocultado).
  const soldNames = useMemo(() => {
    const set = new Set<string>();
    soldAll.forEach((o) => set.add(normalizeName(o.customer_name || '')));
    return set;
  }, [soldAll]);
  const pendingCust = useMemo(
    () => pendingCustomers(customers, fin.manualSales, soldNames, dismissed),
    [customers, fin.manualSales, soldNames, dismissed],
  );

  // Foto dos números para o agente de caixa.
  const agentCtx = useMemo<AgentContext>(() => {
    const all = summarize(soldAll, fin.despesas, fin.custos, fin.config, fin.tabela);
    const openAll = soldAll.filter((o) => !closedOrderIds.has(o.id));
    const days = openAll.map((o) => localDay(soldAt(o))).filter(Boolean).sort();

    const cust = new Map<string, { name: string; gross: number; count: number }>();
    const dupCount = new Map<string, { label: string; n: number }>();
    const aboveList: AgentContext['aboveList'] = [];
    soldAll.forEach((o) => {
      const name = o.customer_name || '—';
      const g = grossOf(o);
      const c = cust.get(normalizeName(name)) ?? { name, gross: 0, count: 0 };
      c.gross = r2(c.gross + g); c.count += 1;
      cust.set(normalizeName(name), c);
      const dk = `${normalizeName(name)}|${localDay(soldAt(o))}|${g}`;
      const d = dupCount.get(dk) ?? { label: `${name} (${brl(g)} em ${fmtDay(localDay(soldAt(o)))})`, n: 0 };
      d.n += 1; dupCount.set(dk, d);
      (o.items ?? []).forEach((it) => {
        const lp = it.list_price ?? fin.tabela[productKey(it)];
        if (lp && it.price > lp) aboveList.push({ customer: name, product: productKey(it), over: r2((it.price - lp) * it.qty) });
      });
    });
    const cat = new Map<string, number>();
    fin.despesas.forEach((d) => cat.set(d.category, r2((cat.get(d.category) ?? 0) + d.amount)));

    return {
      today: todayKey(),
      all,
      caixa: summarize(openAll, fin.despesas.filter((d) => !d.closing_id), fin.custos, fin.config, fin.tabela),
      openSince: days[0] ?? null,
      pendingCount: pendingOrders.length,
      pendingValue,
      lastClosing: fin.fechamentos[0] ?? null,
      closingsCount: fin.fechamentos.length,
      customersPending: pendingCust.map((c) => c.name),
      productsNoCost: all.products.filter((p) => fin.custos[p.key] === undefined && !p.name.startsWith('(')).map((p) => p.name),
      noPayment: soldAll.filter((o) => !o.payment_method).length,
      aboveList,
      duplicates: Array.from(dupCount.values()).filter((d) => d.n > 1).map((d) => d.label),
      byCustomer: Array.from(cust.values()).sort((a, b) => b.gross - a.gross),
      expensesByCategory: Array.from(cat, ([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
    };
  }, [soldAll, closedOrderIds, fin.despesas, fin.custos, fin.config, fin.tabela, fin.fechamentos, pendingOrders, pendingValue, pendingCust]);

  const agentAlerts = useMemo(() => buildInsights(agentCtx).filter((i) => i.level === 'alerta' || i.level === 'atencao').length, [agentCtx]);

  /* ── Ações ── */
  const doPdf = (ok: boolean) => { if (!ok) notify('err', 'O navegador bloqueou a janela do relatório. Libere pop-ups para este site e tente de novo.'); };

  const exportSalesCsv = () => {
    if (!downloadCsv(`vendas-airnext-${period}.csv`, salesRows(soldPeriod, fin.custos, fin.config, fin.tabela))) notify('err', 'Não há vendas neste período para baixar.');
  };
  const exportProductsCsv = () => {
    if (!downloadCsv(`receita-por-produto-airnext-${period}.csv`, productRows(resumo))) notify('err', 'Não há vendas neste período para baixar.');
  };
  const exportResumoPdf = () =>
    doPdf(printReport(reportOf('Relatório financeiro — AirNext', periodLabel(period), [`Vendas pagas ou concluídas, sem cancelados.`], resumo)));

  const submitDespesa = async () => {
    const amount = parseMoney(dVal);
    if (!dDesc.trim()) return notify('err', 'Escreva a descrição da despesa.');
    if (amount === null || amount <= 0) return notify('err', 'Informe um valor maior que zero.');
    if (!dDate) return notify('err', 'Informe a data da despesa.');
    setBusy(true);
    const res = await fin.addDespesa({ description: dDesc, category: dCat, amount, spent_at: dDate });
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao salvar.');
    setDDesc(''); setDVal(''); notify('ok', 'Despesa registrada.');
  };

  const deleteDespesa = async (id: string) => {
    if (!window.confirm('Excluir esta despesa?')) return;
    const res = await fin.removeDespesa(id);
    notify(res.ok ? 'ok' : 'err', res.ok ? 'Despesa excluída.' : res.error ?? 'Erro ao excluir.');
  };

  const saveTaxas = async () => {
    const pix = pixDraft === null ? fin.config.fee_pix_pct : parseMoney(pixDraft);
    const card = cardDraft === null ? fin.config.fee_card_pct : parseMoney(cardDraft);
    if (pix === null || card === null || pix < 0 || card < 0 || pix > 100 || card > 100) return notify('err', 'Taxas devem ser percentuais entre 0 e 100.');
    setBusy(true);
    const res = await fin.saveConfig({ fee_pix_pct: pix, fee_card_pct: card });
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao salvar.');
    setPixDraft(null); setCardDraft(null); notify('ok', 'Taxas salvas.');
  };

  const fillDefaultList = () => {
    const next: Record<string, string> = {};
    knownProducts.forEach((p) => {
      const d = defaultListPrice(p.key);
      if (d !== null && fin.tabela[p.key] === undefined && listDraft[p.key] === undefined) next[p.key] = fmtInput(d);
    });
    if (!Object.keys(next).length) return notify('ok', 'Nenhum produto sem preço de tabela casa com os preços padrão.');
    setListDraft((prev) => ({ ...prev, ...next }));
    notify('ok', 'Preços padrão preenchidos. Confira e clique em Salvar.');
  };

  const saveCustos = async () => {
    const keys = Array.from(new Set([...Object.keys(costDraft), ...Object.keys(listDraft)]));
    const list: { key: string; cost: number; list: number | null }[] = [];
    for (const key of keys) {
      const costText = costDraft[key];
      const cost = costText === undefined ? fin.custos[key] ?? 0 : costText.trim() ? parseMoney(costText) : 0;
      const listText = listDraft[key];
      const lp = listText === undefined ? fin.tabela[key] ?? null : listText.trim() ? parseMoney(listText) : null;
      if (cost === null || cost < 0) return notify('err', `Custo inválido em "${key}".`);
      if (listText !== undefined && listText.trim() && (lp === null || lp < 0)) return notify('err', `Preço de tabela inválido em "${key}".`);
      list.push({ key, cost, list: lp });
    }
    if (!list.length) return notify('ok', 'Nenhuma alteração para salvar.');
    setBusy(true);
    const res = await fin.saveCustos(list);
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao salvar.');
    setCostDraft({}); setListDraft({}); notify('ok', 'Preços e custos salvos. Lucro e descontos foram recalculados.');
  };

  const openCloseModal = () => { setCountedText(''); setCloseNotes(''); setConfirmed(false); setCloseOpen(true); };

  const doClose = async () => {
    if (busy || !canClose || !confirmed || countedInvalid) return;
    const days = [...openSold.map((o) => localDay(soldAt(o))), ...openExp.map((d) => d.spent_at)].filter(Boolean).sort();
    setBusy(true);
    const res = await fin.fecharCaixa({
      periodStart: days[0] ?? cutoff,
      periodEnd: cutoff,
      closedBy: adminName ?? null,
      gross: caixa.gross, fees: caixa.fees, productCosts: caixa.costs, expenses: caixa.expensesTotal, net: caixa.net,
      countedAmount: countedValue,
      ordersCount: caixa.count, itemsCount: caixa.items,
      orderIds: openSold.map((o) => o.id),
      expenseIds: openExp.map((d) => d.id),
      snapshot: { discounts: caixa.discounts, products: caixa.products, payments: caixa.payments, orders: caixa.orders, expenses: caixa.expenses },
      notes: closeNotes,
    });
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao fechar o caixa.');
    setCloseOpen(false);
    notify('ok', 'Caixa fechado e salvo no histórico.');
    setTab('historico');
  };

  const doReopen = async () => {
    if (!reopenTarget || busy) return;
    setBusy(true);
    const res = await fin.reabrirCaixa(reopenTarget.id);
    setBusy(false);
    setReopenTarget(null);
    notify(res.ok ? 'ok' : 'err', res.ok ? 'Caixa reaberto. Pedidos e despesas voltaram para o caixa aberto.' : res.error ?? 'Erro ao reabrir.');
  };

  const fechamentoPdf = (f: Fechamento) =>
    doPdf(printReport(reportOf(
      `Fechamento de caixa — ${fmtDay(f.period_start)} a ${fmtDay(f.period_end)}`,
      `Fechado em ${fmtDateTime(f.closed_at)}${f.closed_by ? ` por ${f.closed_by}` : ''}`,
      [
        ...(f.counted_amount != null ? [`Valor recebido conferido: ${brl(f.counted_amount)} · esperado ${brl(f.gross - f.fees)} · diferença ${brl(f.counted_amount - (f.gross - f.fees))}`] : []),
        ...(f.notes ? [`Observações: ${f.notes}`] : []),
      ],
      { ...f.snapshot, gross: f.gross, fees: f.fees, costs: f.product_costs, expensesTotal: f.expenses, net: f.net, count: f.orders_count, items: f.items_count },
    )));

  const fechamentoCsv = (f: Fechamento) => {
    const rows = f.snapshot.orders.map((o) => ({
      Pedido: o.number, 'Data da venda': fmtDateTime(o.date), Cliente: o.customer, Pagamento: o.payment, 'Receita bruta': num(o.gross), Taxa: num(o.fee),
    }));
    if (!downloadCsv(`fechamento-${f.period_start}_${f.period_end}.csv`, rows)) notify('err', 'Este fechamento não tem pedidos para baixar.');
  };

  /* ── Estados de carga/erro ── */
  if (loading || fin.loading) return <div className="p-6 text-sm text-zinc-400">Carregando financeiro…</div>;
  if (error) return <div className="p-6 text-sm text-red-300">Não foi possível carregar os pedidos: {error}</div>;

  const periods: { id: Period; label: string }[] = [
    { id: '7', label: '7 dias' }, { id: '30', label: '30 dias' }, { id: '90', label: '90 dias' }, { id: 'todos', label: 'Tudo' },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6">
      {notice && (
        <div role="status" className={cn('flex items-start gap-3 rounded-2xl border p-4 text-sm', notice.type === 'ok' ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200' : 'border-red-500/40 bg-red-500/10 text-red-200')}>
          {notice.type === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span className="flex-1">{notice.text}</span>
          <button onClick={() => setNotice(null)} className="text-xs opacity-70 hover:opacity-100">Fechar</button>
        </div>
      )}

      {fin.missing && (
        <div className="flex items-start gap-3 rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4 text-sm text-orange-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            <strong>Falta criar as tabelas do financeiro.</strong> Rode uma vez o script <code className="rounded bg-black/30 px-1">sql/30_financeiro.sql</code> no SQL Editor do Supabase.
            Enquanto isso, a receita bruta já funciona, mas custos, taxas, despesas e fechamento de caixa ficam desativados.
          </p>
        </div>
      )}
      {fin.error && <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">{fin.error}</div>}

      {/* Abas */}
      <div className="-mx-1 overflow-x-auto px-1">
        <div className="inline-flex min-w-full gap-1 rounded-xl border border-zinc-800 bg-zinc-900 p-1 sm:min-w-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={cn('whitespace-nowrap rounded-lg px-3.5 py-2 text-sm transition-colors', tab === t.id ? 'bg-neon-500 font-semibold text-white' : 'text-zinc-400 hover:text-zinc-100')}
            >
              {t.label}
              {t.id === 'agente' && agentAlerts > 0 && tab !== 'agente' && (
                <span className="ml-1.5 rounded-full bg-orange-500/20 px-1.5 text-[11px] text-orange-300">{agentAlerts}</span>
              )}
              {t.id === 'caixa' && openSold.length + openExp.length > 0 && tab !== 'caixa' && (
                <span className="ml-1.5 rounded-full bg-neon-500/20 px-1.5 text-[11px] text-neon-300">{openSold.length + openExp.length}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ───────── RESUMO ───────── */}
      {tab === 'resumo' && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
              {periods.map((p) => (
                <button key={p.id} onClick={() => setPeriod(p.id)} className={cn('px-3 py-2 text-sm transition-colors', period === p.id ? 'bg-zinc-100 font-semibold text-zinc-900' : 'text-zinc-400 hover:text-zinc-100')}>
                  {p.label}
                </button>
              ))}
            </div>
            {months.length > 0 && (
              <select
                aria-label="Filtrar por mês"
                value={/^\d{4}-\d{2}$/.test(period) ? period : ''}
                onChange={(e) => e.target.value && setPeriod(e.target.value)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm capitalize text-zinc-300"
              >
                <option value="">Mês específico…</option>
                {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
              </select>
            )}
            <div className="relative ml-auto">
              <button onClick={() => setExportOpen((v) => !v)} aria-haspopup="menu" aria-expanded={exportOpen} className={btn}>
                <Download className="h-4 w-4" /> Baixar receita <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {exportOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
                  <div role="menu" className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-zinc-800 bg-zinc-900 p-1.5 shadow-2xl">
                    <button role="menuitem" onClick={() => { setExportOpen(false); exportSalesCsv(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-800"><Download className="h-4 w-4" /> Vendas detalhadas (CSV)</button>
                    <button role="menuitem" onClick={() => { setExportOpen(false); exportProductsCsv(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-800"><Download className="h-4 w-4" /> Receita por produto (CSV)</button>
                    <button role="menuitem" onClick={() => { setExportOpen(false); exportResumoPdf(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-800"><FileText className="h-4 w-4" /> Relatório em PDF</button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi tone="main" icon={Banknote} label="Receita bruta (cobrado)" value={brl(resumo.gross)} hint="O que você realmente vendeu, antes de taxas e custos" />
            <Kpi icon={Tag} label="Valor de tabela" value={brl(resumo.listTotal)} hint="Se tudo fosse vendido no preço de tabela" />
            <Kpi icon={Percent} label="Descontos concedidos" value={brl(resumo.discounts)} hint={resumo.listTotal > 0 ? `${pct((resumo.discounts / resumo.listTotal) * 100)} do valor de tabela` : undefined} />
            <Kpi icon={ShoppingBag} label="Pedidos e itens" value={`${resumo.count} · ${resumo.items}`} hint={`Ticket médio ${brl(resumo.avg)}`} />
            <Kpi icon={Percent} label="Taxas de pagamento" value={brl(resumo.fees)} hint="Pix e cartão, conforme Custos e taxas" />
            <Kpi icon={Package} label="Custo dos produtos" value={brl(resumo.costs)} hint="Custo unitário × quantidade vendida" />
            <Kpi icon={Receipt} label="Despesas" value={brl(resumo.expensesTotal)} hint="Lançadas na aba Despesas" />
            <Kpi tone={resumo.net < 0 ? 'bad' : 'default'} icon={TrendingUp} label="Lucro líquido" value={brl(resumo.net)} hint={`Margem ${pct(resumo.margin)}`} />
          </div>

          {pendingOrders.length > 0 && (
            <div className="rounded-2xl border border-orange-500/30 bg-orange-500/[0.06] p-4 text-sm text-zinc-300">
              <strong className="text-orange-300">{brl(pendingValue)}</strong> em {pendingOrders.length} pedido(s) ainda em andamento (novos, em contato, aguardando pagamento). Só entram na receita quando forem pagos.
            </div>
          )}

          <Panel title="Receita por produto">
            {resumo.products.length === 0 ? (
              <p className="text-sm text-zinc-500">Nenhuma venda neste período.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-zinc-500">
                      <th className="pb-2 font-medium">Produto</th>
                      <th className="pb-2 text-right font-medium">Valor unit.</th>
                      <th className="pb-2 text-right font-medium">Qtd</th>
                      <th className="pb-2 text-right font-medium">Receita bruta</th>
                      <th className="pb-2 text-right font-medium">Desconto</th>
                      <th className="pb-2 text-right font-medium">Custo</th>
                      <th className="pb-2 text-right font-medium">Lucro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resumo.products.map((p) => (
                      <tr key={p.key} className="border-t border-zinc-800">
                        <td className="py-3 pr-3 text-zinc-200">
                          {p.name}
                          <div className="mt-1.5 h-1.5 w-full max-w-[200px] rounded-full bg-zinc-800">
                            <div className="h-full rounded-full bg-neon-500" style={{ width: `${resumo.gross > 0 ? Math.min(100, (p.revenue / resumo.gross) * 100) : 0}%` }} />
                          </div>
                        </td>
                        <td className="py-3 text-right tabular-nums text-zinc-400">{p.unitPrices.length === 1 ? brl(p.unitPrices[0]) : p.unitPrices.length ? 'variável' : '—'}</td>
                        <td className="py-3 text-right tabular-nums text-zinc-300">{p.qty}</td>
                        <td className="py-3 text-right font-semibold tabular-nums text-zinc-100">{brl(p.revenue)}</td>
                        <td className="py-3 text-right tabular-nums text-zinc-400">{p.discount > 0 ? brl(p.discount) : '—'}</td>
                        <td className="py-3 text-right tabular-nums text-zinc-400">{brl(p.cost)}</td>
                        <td className={cn('py-3 text-right tabular-nums', p.profit < 0 ? 'text-red-300' : 'text-emerald-300')}>{brl(p.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-zinc-700 font-semibold text-zinc-100">
                      <td className="pt-3">Total</td><td />
                      <td className="pt-3 text-right tabular-nums">{resumo.items}</td>
                      <td className="pt-3 text-right tabular-nums text-neon-300">{brl(resumo.gross)}</td>
                      <td className="pt-3 text-right tabular-nums">{brl(resumo.discounts)}</td>
                      <td className="pt-3 text-right tabular-nums">{brl(resumo.costs)}</td>
                      <td className="pt-3 text-right tabular-nums">{brl(resumo.gross - resumo.costs)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </Panel>

          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Por forma de pagamento">
              {resumo.payments.length === 0 ? <p className="text-sm text-zinc-500">Sem dados no período.</p> : (
                <ul className="space-y-3">
                  {resumo.payments.map((p) => (
                    <li key={p.method} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-zinc-300">{p.label} <span className="text-zinc-500">· {p.count} pedido(s)</span></span>
                      <span className="text-right tabular-nums"><span className="font-semibold text-zinc-100">{brl(p.gross)}</span>{p.fees > 0 && <span className="block text-xs text-zinc-500">taxa {brl(p.fees)}</span>}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel title="Últimos meses (receita bruta)">
              {byMonth.length === 0 ? <p className="text-sm text-zinc-500">Sem vendas registradas.</p> : (
                <ul className="space-y-3">
                  {byMonth.map((m) => {
                    const max = Math.max(1, ...byMonth.map((x) => x.revenue));
                    return (
                      <li key={m.key} className="text-sm">
                        <div className="flex items-center justify-between"><span className="capitalize text-zinc-300">{monthLabel(m.key)}</span><span className="font-semibold tabular-nums text-zinc-100">{brl(m.revenue)}</span></div>
                        <div className="mt-1 h-1.5 rounded-full bg-zinc-800"><div className="h-full rounded-full bg-neon-500" style={{ width: `${(m.revenue / max) * 100}%` }} /></div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          <p className="text-xs text-zinc-500">
            Receita bruta = soma de (valor do item × quantidade) dos pedidos pagos ou concluídos; cancelados ficam de fora. Custos e taxas usam os valores atuais das abas Custos e taxas.
          </p>
        </>
      )}

      {/* ───────── AGENTE DE CAIXA ───────── */}
      {tab === 'agente' && <FinanceiroAgente ctx={agentCtx} onGoTo={(t) => setTab(t)} />}

      {/* ───────── CAIXA ───────── */}
      {tab === 'caixa' && (
        <>
          <Panel
            title="Caixa aberto"
            action={
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-xs text-zinc-400">
                  Fechar até
                  <input type="date" value={cutoff} max={todayKey()} onChange={(e) => e.target.value && setCutoff(e.target.value)} className={cn(input, 'w-auto py-1.5')} />
                </label>
                <button
                  onClick={() => doPdf(printReport(reportOf('Pré-fechamento de caixa — AirNext', `Até ${fmtDay(cutoff)}`, ['Conferência antes de fechar. Nada foi salvo.'], caixa)))}
                  disabled={!openSold.length && !openExp.length}
                  className={btn}
                ><FileText className="h-4 w-4" /> Conferir em PDF</button>
                <button onClick={openCloseModal} disabled={!canClose} className={btnPrimary}><Lock className="h-4 w-4" /> Fechar caixa</button>
              </div>
            }
          >
            {openSold.length === 0 && openExp.length === 0 ? (
              <p className="text-sm text-zinc-500">Caixa zerado: todas as vendas até {fmtDay(cutoff)} já foram fechadas.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi tone="main" icon={Banknote} label="Receita bruta" value={brl(caixa.gross)} hint={`${caixa.count} pedido(s) · ${caixa.items} item(ns)${caixa.discounts > 0 ? ` · descontos ${brl(caixa.discounts)}` : ''}`} />
                <Kpi icon={Wallet} label="Recebido esperado" value={brl(caixaExpected)} hint="Bruta menos taxas de pagamento" />
                <Kpi icon={Receipt} label="Custos + despesas" value={brl(caixa.costs + caixa.expensesTotal)} />
                <Kpi tone={caixa.net < 0 ? 'bad' : 'default'} icon={TrendingUp} label="Lucro líquido" value={brl(caixa.net)} hint={`Margem ${pct(caixa.margin)}`} />
              </div>
            )}
            {laterSold > 0 && <p className="mt-3 text-xs text-zinc-500">{laterSold} venda(s) posteriores a {fmtDay(cutoff)} ficam de fora e continuam no caixa aberto.</p>}
          </Panel>

          <Panel title={`Vendas deste caixa (${openSold.length})`}>
            {caixa.orders.length === 0 ? <p className="text-sm text-zinc-500">Nenhuma venda aberta.</p> : (
              <div className="max-h-96 overflow-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead className="sticky top-0 bg-zinc-900 text-left text-xs uppercase tracking-wider text-zinc-500">
                    <tr><th className="pb-2 font-medium">Pedido</th><th className="pb-2 font-medium">Data</th><th className="pb-2 font-medium">Cliente</th><th className="pb-2 font-medium">Pagamento</th><th className="pb-2 text-right font-medium">Valor</th></tr>
                  </thead>
                  <tbody>
                    {caixa.orders.map((o) => (
                      <tr key={o.id} className="border-t border-zinc-800">
                        <td className="py-2.5 font-mono text-xs text-zinc-300">{o.number}</td>
                        <td className="py-2.5 text-zinc-400">{fmtDateTime(o.date)}</td>
                        <td className="py-2.5 text-zinc-300">{o.customer}</td>
                        <td className="py-2.5 text-zinc-400">{o.payment}</td>
                        <td className="py-2.5 text-right font-semibold tabular-nums text-zinc-100">{brl(o.gross)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}

      {/* ───────── VENDAS LANÇADAS ───────── */}
      {tab === 'vendas' && (
        <FinanceiroVendas
          fin={fin}
          customers={customers}
          productNames={knownProducts.map((p) => p.key)}
          closedOrderIds={closedOrderIds}
          notify={notify}
          pending={pendingCust}
          dismissedCount={dismissed.length}
          onDismiss={(id) => saveDismissed(Array.from(new Set([...dismissed, id])))}
          onRestore={() => saveDismissed([])}
        />
      )}

      {/* ───────── DESPESAS ───────── */}
      {tab === 'despesas' && (
        <>
          <Panel title="Nova despesa">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end">
              <Field label="Descrição"><input className={input} value={dDesc} maxLength={200} onChange={(e) => setDDesc(e.target.value)} placeholder="Ex.: Chips NFC, frete, anúncio" /></Field>
              <Field label="Categoria">
                <select className={input} value={dCat} onChange={(e) => setDCat(e.target.value)}>{CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}</select>
              </Field>
              <Field label="Valor (R$)"><input className={input} inputMode="decimal" value={dVal} onChange={(e) => setDVal(e.target.value)} placeholder="0,00" /></Field>
              <Field label="Data"><input type="date" className={input} value={dDate} max={todayKey()} onChange={(e) => setDDate(e.target.value)} /></Field>
              <button onClick={submitDespesa} disabled={busy || fin.missing} className={btnPrimary}><Plus className="h-4 w-4" /> Adicionar</button>
            </div>
          </Panel>

          <Panel
            title={`Despesas (${fin.despesas.length})`}
            action={
              <div className="flex items-center gap-3 text-sm">
                <span className="text-zinc-400">Em aberto: <strong className="tabular-nums text-zinc-100">{brl(despesasOpenTotal)}</strong></span>
                <button
                  className={btn}
                  disabled={!fin.despesas.length}
                  onClick={() => downloadCsv('despesas-airnext.csv', expenseRows(fin.despesas.map((d) => ({ description: d.description, category: d.category, amount: d.amount, date: d.spent_at }))))}
                ><Download className="h-4 w-4" /> CSV</button>
              </div>
            }
          >
            {fin.despesas.length === 0 ? <p className="text-sm text-zinc-500">Nenhuma despesa lançada.</p> : (
              <div className="max-h-[28rem] overflow-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead className="sticky top-0 bg-zinc-900 text-left text-xs uppercase tracking-wider text-zinc-500">
                    <tr><th className="pb-2 font-medium">Data</th><th className="pb-2 font-medium">Descrição</th><th className="pb-2 font-medium">Categoria</th><th className="pb-2 text-right font-medium">Valor</th><th className="pb-2" /></tr>
                  </thead>
                  <tbody>
                    {fin.despesas.map((d) => (
                      <tr key={d.id} className="border-t border-zinc-800">
                        <td className="py-2.5 text-zinc-400">{fmtDay(d.spent_at)}</td>
                        <td className="py-2.5 text-zinc-200">{d.description}</td>
                        <td className="py-2.5 text-zinc-400">{d.category}</td>
                        <td className="py-2.5 text-right font-semibold tabular-nums text-zinc-100">{brl(d.amount)}</td>
                        <td className="py-2.5 pl-3 text-right">
                          {d.closing_id ? (
                            <span className="inline-flex items-center gap-1 text-xs text-zinc-500"><Lock className="h-3 w-3" /> fechada</span>
                          ) : (
                            <button onClick={() => deleteDespesa(d.id)} aria-label="Excluir despesa" className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"><Trash2 className="h-4 w-4" /></button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}

      {/* ───────── CUSTOS E TAXAS ───────── */}
      {tab === 'custos' && (
        <>
          <Panel title="Taxas de pagamento (%)" action={<button onClick={saveTaxas} disabled={busy || fin.missing || (pixDraft === null && cardDraft === null)} className={btnPrimary}>Salvar taxas</button>}>
            <div className="grid max-w-md gap-3 sm:grid-cols-2">
              <Field label="Pix (%)"><input className={input} inputMode="decimal" value={pixDraft ?? fmtInput(fin.config.fee_pix_pct)} onChange={(e) => setPixDraft(e.target.value)} /></Field>
              <Field label="Cartão (%)"><input className={input} inputMode="decimal" value={cardDraft ?? fmtInput(fin.config.fee_card_pct)} onChange={(e) => setCardDraft(e.target.value)} /></Field>
            </div>
            <p className="mt-3 text-xs text-zinc-500">A taxa é descontada da receita bruta de cada pedido, conforme a forma de pagamento. Pedidos sem forma de pagamento não têm taxa.</p>
          </Panel>

          <Panel
            title="Preço de tabela e custo dos produtos"
            action={
              <div className="flex flex-wrap gap-2">
                <button onClick={fillDefaultList} disabled={fin.missing} className={btn}>Preencher preços padrão</button>
                <button onClick={saveCustos} disabled={busy || fin.missing || (!Object.keys(costDraft).length && !Object.keys(listDraft).length)} className={btnPrimary}>Salvar</button>
              </div>
            }
          >
            {knownProducts.length === 0 ? <p className="text-sm text-zinc-500">Os produtos aparecem aqui assim que houver pedidos.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-zinc-500">
                    <tr><th className="pb-2 font-medium">Produto</th><th className="pb-2 text-right font-medium">Último preço cobrado</th><th className="pb-2 text-right font-medium">Preço de tabela (R$)</th><th className="pb-2 text-right font-medium">Custo unitário (R$)</th><th className="pb-2 text-right font-medium">Margem</th></tr>
                  </thead>
                  <tbody>
                    {knownProducts.map((p) => {
                      const text = costDraft[p.key] ?? fmtInput(fin.custos[p.key]);
                      const parsed = text.trim() ? parseMoney(text) : 0;
                      const margin = parsed !== null && p.price > 0 ? ((p.price - parsed) / p.price) * 100 : null;
                      return (
                        <tr key={p.key} className="border-t border-zinc-800">
                          <td className="py-2.5 pr-3 text-zinc-200">{p.key}</td>
                          <td className="py-2.5 text-right tabular-nums text-zinc-400">{p.price > 0 ? brl(p.price) : '—'}</td>
                          <td className="py-2.5 pl-3 text-right">
                            <input
                              className={cn(input, 'ml-auto w-28 text-right')}
                              inputMode="decimal"
                              placeholder="—"
                              value={listDraft[p.key] ?? fmtInput(fin.tabela[p.key])}
                              aria-label={`Preço de tabela de ${p.key}`}
                              onChange={(e) => setListDraft((prev) => ({ ...prev, [p.key]: e.target.value }))}
                            />
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            <input
                              className={cn(input, 'ml-auto w-28 text-right', parsed === null && 'border-red-500/60')}
                              inputMode="decimal"
                              placeholder="0,00"
                              value={text}
                              aria-label={`Custo de ${p.key}`}
                              onChange={(e) => setCostDraft((prev) => ({ ...prev, [p.key]: e.target.value }))}
                            />
                          </td>
                          <td className={cn('py-2.5 text-right tabular-nums', margin !== null && margin < 0 ? 'text-red-300' : 'text-zinc-400')}>{margin === null ? '—' : pct(margin)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-zinc-500">O preço de tabela serve para calcular quanto você deu de desconto (tabela − cobrado). Alterar custos, taxas e preços recalcula os períodos abertos; fechamentos já feitos não mudam.</p>
          </Panel>
        </>
      )}

      {/* ───────── FECHAMENTOS ───────── */}
      {tab === 'historico' && (
        <>
          {fin.fechamentos.length === 0 ? (
            <Panel title="Fechamentos de caixa"><p className="text-sm text-zinc-500">Nenhum caixa fechado ainda. Use a aba Caixa para fechar o primeiro.</p></Panel>
          ) : fin.fechamentos.map((f, idx) => {
            const expected = r2(f.gross - f.fees);
            const diff = f.counted_amount == null ? null : r2(f.counted_amount - expected);
            const open = expandedId === f.id;
            return (
              <section key={f.id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-100"><Lock className="h-4 w-4 text-zinc-500" /> {fmtDay(f.period_start)} a {fmtDay(f.period_end)}</h3>
                    <p className="mt-0.5 text-xs text-zinc-500">Fechado em {fmtDateTime(f.closed_at)}{f.closed_by ? ` por ${f.closed_by}` : ''} · {f.orders_count} pedido(s) · {f.items_count} item(ns)</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => fechamentoPdf(f)} className={btn}><FileText className="h-4 w-4" /> PDF</button>
                    <button onClick={() => fechamentoCsv(f)} className={btn}><Download className="h-4 w-4" /> CSV</button>
                    {idx === 0 && <button onClick={() => setReopenTarget(f)} className={cn(btn, 'hover:text-orange-300')}><RotateCcw className="h-4 w-4" /> Reabrir</button>}
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
                  {([
                    ['Receita bruta', brl(f.gross)], ['Taxas', brl(f.fees)], ['Custos', brl(f.product_costs)], ['Despesas', brl(f.expenses)], ['Lucro líquido', brl(f.net)],
                  ] as const).map(([l, v]) => (
                    <div key={l} className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3"><p className="text-[11px] uppercase tracking-wider text-zinc-500">{l}</p><p className="mt-1 font-semibold tabular-nums text-zinc-100">{v}</p></div>
                  ))}
                </div>
                {diff !== null && (
                  <p className={cn('mt-3 text-sm', diff === 0 ? 'text-emerald-300' : 'text-orange-300')}>
                    Conferido {brl(f.counted_amount ?? 0)} · esperado {brl(expected)} · {diff === 0 ? 'bateu certinho' : `diferença de ${brl(diff)}`}
                  </p>
                )}
                {f.notes && <p className="mt-2 text-sm text-zinc-400">Obs.: {f.notes}</p>}
                <button onClick={() => setExpandedId(open ? null : f.id)} className="mt-3 inline-flex items-center gap-1 text-xs text-neon-300 hover:text-neon-200">
                  {open ? 'Ocultar produtos' : 'Ver produtos deste fechamento'} <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
                </button>
                {open && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[480px] text-sm">
                      <thead className="text-left text-xs uppercase tracking-wider text-zinc-500"><tr><th className="pb-2 font-medium">Produto</th><th className="pb-2 text-right font-medium">Qtd</th><th className="pb-2 text-right font-medium">Receita</th><th className="pb-2 text-right font-medium">Lucro</th></tr></thead>
                      <tbody>
                        {f.snapshot.products.map((p) => (
                          <tr key={p.key} className="border-t border-zinc-800"><td className="py-2 text-zinc-200">{p.name}</td><td className="py-2 text-right tabular-nums text-zinc-300">{p.qty}</td><td className="py-2 text-right tabular-nums text-zinc-100">{brl(p.revenue)}</td><td className="py-2 text-right tabular-nums text-zinc-400">{brl(p.profit)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
          {fin.fechamentos.length > 1 && <p className="text-xs text-zinc-500">Só o fechamento mais recente pode ser reaberto, para manter o histórico em ordem.</p>}
        </>
      )}

      {/* ───────── MODAL: FECHAR CAIXA ───────── */}
      <Modal isOpen={closeOpen} onClose={() => !busy && setCloseOpen(false)} title="Fechar caixa" description={`Vendas e despesas abertas até ${fmtDay(cutoff)}. Depois de fechar, elas saem do caixa aberto e ficam gravadas no histórico.`}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 text-sm">
            {([
              ['Receita bruta', brl(caixa.gross)], ['Taxas', brl(caixa.fees)], ['Custo dos produtos', brl(caixa.costs)], ['Despesas', brl(caixa.expensesTotal)],
            ] as const).map(([l, v]) => (
              <div key={l} className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3"><p className="text-[11px] uppercase tracking-wider text-zinc-500">{l}</p><p className="font-semibold tabular-nums text-zinc-100">{v}</p></div>
            ))}
            {caixa.discounts > 0 && <p className="col-span-2 text-xs text-zinc-500">Valor de tabela {brl(caixa.listTotal)} · descontos concedidos {brl(caixa.discounts)}.</p>}
            <div className="col-span-2 rounded-xl border border-neon-500/40 bg-neon-500/[0.06] p-3"><p className="text-[11px] uppercase tracking-wider text-zinc-400">Lucro líquido</p><p className="text-xl font-semibold tabular-nums text-neon-300">{brl(caixa.net)}</p></div>
          </div>
          <Field label={`Valor recebido conferido (opcional) — esperado ${brl(caixaExpected)}`}>
            <input className={cn(input, countedInvalid && 'border-red-500/60')} inputMode="decimal" value={countedText} onChange={(e) => setCountedText(e.target.value)} placeholder="Quanto realmente entrou (Pix + cartão)" />
          </Field>
          {countedValue !== null && !countedInvalid && (
            <p className={cn('text-sm', r2(countedValue - caixaExpected) === 0 ? 'text-emerald-300' : 'text-orange-300')}>
              {r2(countedValue - caixaExpected) === 0 ? 'Bateu certinho.' : `Diferença de ${brl(countedValue - caixaExpected)}.`}
            </p>
          )}
          {countedInvalid && <p className="text-sm text-red-300">Valor conferido inválido.</p>}
          <Field label="Observações (opcional)"><textarea className={cn(input, 'min-h-[72px]')} maxLength={2000} value={closeNotes} onChange={(e) => setCloseNotes(e.target.value)} /></Field>
          <label className="flex items-start gap-2 text-sm text-zinc-300">
            <input type="checkbox" className="mt-1" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            Conferi os valores: {caixa.count} pedido(s) e {openExp.length} despesa(s) serão fechados.
          </label>
          <div className="flex justify-end gap-2">
            <button onClick={() => setCloseOpen(false)} disabled={busy} className={btn}>Cancelar</button>
            <button onClick={doClose} disabled={busy || !confirmed || countedInvalid || !canClose} className={btnPrimary}><Lock className="h-4 w-4" /> {busy ? 'Fechando…' : 'Confirmar fechamento'}</button>
          </div>
        </div>
      </Modal>

      {/* ───────── MODAL: REABRIR ───────── */}
      <Modal isOpen={!!reopenTarget} onClose={() => !busy && setReopenTarget(null)} title="Reabrir caixa?" description="Os pedidos e as despesas deste fechamento voltam para o caixa aberto e o registro do fechamento é apagado.">
        <div className="flex justify-end gap-2">
          <button onClick={() => setReopenTarget(null)} disabled={busy} className={btn}>Cancelar</button>
          <button onClick={doReopen} disabled={busy} className={btnPrimary}><RotateCcw className="h-4 w-4" /> {busy ? 'Reabrindo…' : 'Reabrir caixa'}</button>
        </div>
      </Modal>
    </div>
  );
}
