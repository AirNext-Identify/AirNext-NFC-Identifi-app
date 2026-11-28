import { useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowDownCircle, ArrowUpCircle, Banknote, CheckCircle2, FileText, Lock, Pencil, Plus, Receipt, Scale,
  Trash2, TrendingUp, Wallet, Wand2,
} from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import { Modal } from '@/components/admin/ui/Modal';
import type { Order } from '@/lib/orders';
import type { useFinanceiro } from '@/hooks/useFinanceiro';
import {
  MOTIVOS_DIFERENCA, MOTIVOS_ENTRADA, MOTIVOS_SAIDA, brl, cashFlow, fmtDateTime, fmtDay, parseMoney, printReport, r2, reportOf, todayKey,
  type CashMove, type Despesa, type Resumo,
} from '@/lib/financeiro';
import { Field, Panel, btn, btnPrimary, input } from './FinanceiroUi';
import { EditMoveModal } from './FinanceiroEdicao';

interface Props {
  fin: ReturnType<typeof useFinanceiro>;
  caixa: Resumo;
  openSold: Order[];
  openExp: Despesa[];
  cutoff: string;
  setCutoff: (day: string) => void;
  laterSold: number;
  /** Pedidos que ainda aguardam pagamento (não entram no caixa). */
  awaitingPayment: number;
  adminName?: string;
  notify: (type: 'ok' | 'err', text: string) => void;
  onClosed: () => void;
  doPdf: (ok: boolean) => void;
}

const pct = (n: number) => `${n.toFixed(1).replace('.', ',')}%`;
const fmt = (n: number) => String(n).replace('.', ',');
const EPS = 0.005;

function Tile({ icon: Icon, label, value, hint, tone }: { icon: typeof Banknote; label: string; value: string; hint?: string; tone?: 'main' | 'bad' }) {
  return (
    <div className={cn('rounded-xl border p-3', tone === 'main' ? 'border-neon-500/40 bg-neon-500/[0.06]' : 'border-zinc-800 bg-zinc-950/50')}>
      <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-zinc-400"><Icon className="h-3.5 w-3.5" /> {label}</p>
      <p className={cn('mt-1 text-lg font-semibold tabular-nums', tone === 'bad' ? 'text-red-300' : 'text-zinc-100')}>{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}

function Line({ label, hint, value, sign, strong }: { label: string; hint?: string; value: string; sign?: '+' | '−' | '='; strong?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between gap-3 py-2', strong ? 'border-t border-zinc-700 text-base font-semibold' : 'border-t border-zinc-800/70 text-sm')}>
      <div className="min-w-0">
        <p className={cn(strong ? 'text-zinc-100' : 'text-zinc-300')}><span className="mr-2 inline-block w-3 text-zinc-500">{sign}</span>{label}</p>
        {hint && <p className="ml-5 text-[11px] text-zinc-500">{hint}</p>}
      </div>
      <p className={cn('shrink-0 tabular-nums', strong ? 'text-zinc-50' : 'text-zinc-200')}>{value}</p>
    </div>
  );
}

/** Caixa: saldo inicial + vendas + entradas − despesas − saídas = esperado; você informa o valor real e a diferença é explicada. */
export function FinanceiroCaixa({ fin, caixa, openSold, openExp, cutoff, setCutoff, laterSold, awaitingPayment, adminName, notify, onClosed, doPdf }: Props) {
  const [busy, setBusy] = useState(false);

  // Saldo e valor real
  const [openingText, setOpeningText] = useState<string | null>(null);
  const [countedText, setCountedText] = useState('');
  const [diffReason, setDiffReason] = useState('');

  // Nova movimentação
  const [mKind, setMKind] = useState<'entrada' | 'saida'>('saida');
  const [mVal, setMVal] = useState('');
  const [mReason, setMReason] = useState('');
  const [mDate, setMDate] = useState(todayKey());
  const [editMove, setEditMove] = useState<CashMove | null>(null);

  // Fechamento
  const [closeOpen, setCloseOpen] = useState(false);
  const [closeNotes, setCloseNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [skipCount, setSkipCount] = useState(false);

  const openMoves = useMemo(() => fin.moves.filter((m) => !m.closing_id && m.moved_at <= cutoff), [fin.moves, cutoff]);
  const laterMoves = useMemo(() => fin.moves.filter((m) => !m.closing_id && m.moved_at > cutoff).length, [fin.moves, cutoff]);

  // O saldo de abertura sugerido é o valor real contado no último fechamento (se foi feito com a conferência de caixa).
  const last = fin.fechamentos[0];
  const suggested = last && last.expected_cash != null ? r2(last.counted_amount ?? last.expected_cash) : 0;
  const openingParsed = openingText === null ? suggested : parseMoney(openingText);
  const openingInvalid = openingText !== null && (openingParsed === null || openingParsed < 0);
  const opening = openingInvalid ? 0 : openingParsed ?? 0;

  const flow = useMemo(() => cashFlow(opening, caixa, openMoves), [opening, caixa, openMoves]);

  const counted = countedText.trim() ? parseMoney(countedText) : null;
  const countedInvalid = !!countedText.trim() && (counted === null || counted < 0);
  const diff = counted !== null && !countedInvalid ? r2(counted - flow.expected) : null;
  const hasDiff = diff !== null && Math.abs(diff) >= EPS;
  const diffPct = diff !== null && flow.expected > 0 ? (diff / flow.expected) * 100 : null;

  const noPayment = openSold.filter((o) => !o.payment_method).length;
  const nothingToClose = openSold.length === 0 && openExp.length === 0 && openMoves.length === 0;

  const checks: { ok: boolean; level: 'bloqueio' | 'aviso'; text: string }[] = [
    { ok: diff !== null || skipCount, level: 'bloqueio', text: 'Informe o valor real que está no caixa (ou marque “fechar sem conferir” na confirmação).' },
    { ok: !hasDiff || !!diffReason.trim(), level: 'bloqueio', text: 'Explique o motivo da diferença encontrada.' },
    { ok: flow.expected >= 0, level: 'aviso', text: 'O saldo esperado ficou negativo: confira saídas, despesas e o saldo inicial.' },
    { ok: noPayment === 0, level: 'aviso', text: `${noPayment} venda(s) sem forma de pagamento: a taxa não foi calculada.` },
    { ok: awaitingPayment === 0, level: 'aviso', text: `${awaitingPayment} pedido(s) ainda aguardando pagamento ficam fora deste caixa.` },
    { ok: laterSold === 0 && laterMoves === 0, level: 'aviso', text: `Há lançamentos depois de ${fmtDay(cutoff)} que continuam no caixa aberto.` },
  ];
  const blocked = checks.some((c) => !c.ok && c.level === 'bloqueio') && !(skipCount && diff === null && !hasDiff ? false : false);
  const warnings = checks.filter((c) => !c.ok && c.level === 'aviso');

  /* ── Movimentações ── */
  const addMove = async () => {
    const amount = parseMoney(mVal);
    if (!mReason.trim()) return notify('err', 'Diga o motivo: o caixa precisa explicar cada entrada e saída.');
    if (amount === null || amount <= 0) return notify('err', 'Informe um valor maior que zero.');
    if (!mDate) return notify('err', 'Informe a data.');
    setBusy(true);
    const res = await fin.addMove({ kind: mKind, amount, reason: mReason, moved_at: mDate });
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao salvar.');
    setMVal(''); setMReason('');
    notify('ok', mKind === 'entrada' ? 'Entrada registrada.' : 'Saída registrada.');
  };

  const deleteMove = async (id: string) => {
    if (!window.confirm('Excluir esta movimentação?')) return;
    const res = await fin.removeMove(id);
    notify(res.ok ? 'ok' : 'err', res.ok ? 'Movimentação excluída.' : res.error ?? 'Erro ao excluir.');
  };

  /** Lança a diferença como entrada/saída de ajuste, para o saldo esperado bater com o real. */
  const adjustDifference = async () => {
    if (diff === null || !hasDiff) return;
    if (!diffReason.trim()) return notify('err', 'Escolha ou escreva o motivo da diferença antes de ajustar.');
    setBusy(true);
    const res = await fin.addMove({ kind: diff > 0 ? 'entrada' : 'saida', amount: Math.abs(diff), reason: `Ajuste de caixa: ${diffReason.trim()}`, moved_at: cutoff });
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao ajustar.');
    setDiffReason('');
    notify('ok', 'Diferença lançada como ajuste. O saldo esperado agora bate com o valor real.');
  };

  const cashMeta = [
    `Saldo inicial ${brl(flow.opening)} + vendas recebidas ${brl(flow.received)} + entradas ${brl(flow.entradas)} − despesas ${brl(flow.despesas)} − saídas ${brl(flow.saidas)} = esperado ${brl(flow.expected)}`,
    ...(counted !== null && !countedInvalid ? [`Valor real no caixa: ${brl(counted)} · diferença ${brl(diff ?? 0)}${diffReason.trim() ? ` (${diffReason.trim()})` : ''}`] : []),
  ];

  /* ── Fechar ── */
  const openCloseModal = () => { setCloseNotes(''); setConfirmed(false); setSkipCount(false); setCloseOpen(true); };
  const canClose = !fin.missing && !nothingToClose && !countedInvalid && !openingInvalid
    && (diff !== null || skipCount) && (!hasDiff || !!diffReason.trim()) && confirmed;

  const doClose = async () => {
    if (busy || !canClose) return;
    const days = [...openSold.map((o) => o.finalized_at || o.updated_at || o.created_at).map((iso) => iso.slice(0, 10)), ...openExp.map((d) => d.spent_at), ...openMoves.map((m) => m.moved_at)].filter(Boolean).sort();
    setBusy(true);
    const res = await fin.fecharCaixa({
      periodStart: days[0] ?? cutoff,
      periodEnd: cutoff,
      closedBy: adminName ?? null,
      gross: caixa.gross, fees: caixa.fees, productCosts: caixa.costs, expenses: caixa.expensesTotal, net: caixa.net,
      countedAmount: diff !== null ? counted : null,
      openingBalance: flow.opening,
      expectedCash: flow.expected,
      difference: diff,
      differenceReason: hasDiff ? diffReason : '',
      moveIds: openMoves.map((m) => m.id),
      ordersCount: caixa.count, itemsCount: caixa.items,
      orderIds: openSold.map((o) => o.id),
      expenseIds: openExp.map((d) => d.id),
      snapshot: {
        discounts: caixa.discounts, products: caixa.products, payments: caixa.payments, orders: caixa.orders, expenses: caixa.expenses,
        moves: openMoves.map((m) => ({ kind: m.kind, amount: m.amount, reason: m.reason, date: m.moved_at })),
      },
      notes: closeNotes,
    });
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao fechar o caixa.');
    setCloseOpen(false); setCountedText(''); setDiffReason(''); setOpeningText(null);
    notify('ok', 'Caixa fechado. O valor real vira o saldo inicial do próximo caixa.');
    onClosed();
  };

  const motivos = mKind === 'entrada' ? MOTIVOS_ENTRADA : MOTIVOS_SAIDA;

  return (
    <>
      <Panel
        title="Caixa aberto"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-zinc-400">
              Fechar até
              <input type="date" value={cutoff} max={todayKey()} onChange={(e) => e.target.value && setCutoff(e.target.value)} className={cn(input, 'w-auto py-1.5')} />
            </label>
            <button onClick={() => doPdf(printReport(reportOf('Pré-fechamento de caixa — AirNext', `Até ${fmtDay(cutoff)}`, ['Conferência antes de fechar. Nada foi salvo.', ...cashMeta], caixa)))} disabled={nothingToClose} className={btn}>
              <FileText className="h-4 w-4" /> Conferir em PDF
            </button>
            <button onClick={openCloseModal} disabled={fin.missing || nothingToClose} className={btnPrimary}><Lock className="h-4 w-4" /> Fechar caixa</button>
          </div>
        }
      >
        {nothingToClose ? (
          <p className="text-sm text-zinc-500">Caixa zerado: tudo até {fmtDay(cutoff)} já foi fechado.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile tone="main" icon={Banknote} label="Receita bruta" value={brl(caixa.gross)} hint={`${caixa.count} pedido(s) · ${caixa.items} item(ns)${caixa.discounts > 0 ? ` · descontos ${brl(caixa.discounts)}` : ''}`} />
            <Tile icon={Wallet} label="Recebido (líquido)" value={brl(flow.received)} hint="Bruta menos taxas de pagamento" />
            <Tile icon={Receipt} label="Custos + despesas" value={brl(caixa.costs + caixa.expensesTotal)} />
            <Tile tone={caixa.net < 0 ? 'bad' : undefined} icon={TrendingUp} label="Lucro líquido" value={brl(caixa.net)} hint={`Margem ${pct(caixa.margin)}`} />
          </div>
        )}
        {(laterSold > 0 || laterMoves > 0) && <p className="mt-3 text-xs text-zinc-500">{laterSold + laterMoves} lançamento(s) posteriores a {fmtDay(cutoff)} ficam de fora e continuam no caixa aberto.</p>}
      </Panel>

      {/* ───────── Conferência do caixa ───────── */}
      <Panel title="Conferência do caixa" action={<span className="text-xs text-zinc-500">Quanto deveria ter × quanto tem de verdade</span>}>
        {fin.movesMissing && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-orange-500/40 bg-orange-500/10 p-3 text-sm text-orange-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>Para registrar entradas e saídas e guardar a diferença, rode uma vez <code className="rounded bg-black/30 px-1">sql/33_financeiro_catalogo_caixa.sql</code> no Supabase.</p>
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <Field label={`Saldo inicial (R$)${last && last.expected_cash != null ? ` — sugerido: valor real do último fechamento` : ''}`}>
              <div className="flex gap-2">
                <input className={cn(input, 'text-right', openingInvalid && 'border-red-500/60')} inputMode="decimal"
                  value={openingText ?? fmt(suggested)} onChange={(e) => setOpeningText(e.target.value)} placeholder="0,00" />
                {openingText !== null && <button onClick={() => setOpeningText(null)} className={btn}>Usar sugerido</button>}
              </div>
            </Field>
            <div className="mt-3">
              <Line sign="+" label="Saldo inicial" hint={last ? `Fechamento anterior em ${fmtDay(last.period_end)}` : 'Nenhum fechamento anterior'} value={brl(flow.opening)} />
              <Line sign="+" label="Vendas recebidas" hint={`${caixa.count} pedido(s), já sem taxas`} value={brl(flow.received)} />
              <Line sign="+" label="Entradas avulsas" hint={`${openMoves.filter((m) => m.kind === 'entrada').length} lançamento(s)`} value={brl(flow.entradas)} />
              <Line sign="−" label="Despesas em aberto" hint={`${openExp.length} despesa(s)`} value={brl(flow.despesas)} />
              <Line sign="−" label="Saídas avulsas" hint={`${openMoves.filter((m) => m.kind === 'saida').length} lançamento(s)`} value={brl(flow.saidas)} />
              <Line sign="=" strong label="Saldo esperado" value={brl(flow.expected)} />
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-4">
            <Field label="Valor real no caixa agora (R$)">
              <input className={cn(input, 'py-3 text-right text-xl font-semibold', countedInvalid && 'border-red-500/60')} inputMode="decimal"
                value={countedText} onChange={(e) => setCountedText(e.target.value)} placeholder="Conte e digite quanto tem" />
            </Field>
            {countedInvalid && <p className="mt-2 text-sm text-red-300">Valor inválido.</p>}

            {diff !== null && (
              <div className={cn('mt-4 rounded-xl border p-3', !hasDiff ? 'border-emerald-500/40 bg-emerald-500/10' : diff > 0 ? 'border-sky-500/40 bg-sky-500/10' : 'border-red-500/40 bg-red-500/10')}>
                <p className={cn('flex items-center gap-2 text-sm font-semibold', !hasDiff ? 'text-emerald-300' : diff > 0 ? 'text-sky-300' : 'text-red-300')}>
                  {!hasDiff ? <><CheckCircle2 className="h-4 w-4" /> Bateu certinho</> : <><Scale className="h-4 w-4" /> {diff > 0 ? 'Sobrou' : 'Faltou'} {brl(Math.abs(diff))}{diffPct !== null ? ` (${pct(Math.abs(diffPct))})` : ''}</>}
                </p>
                <p className="mt-1 text-xs text-zinc-400">Esperado {brl(flow.expected)} · real {brl(counted ?? 0)}</p>
              </div>
            )}

            {hasDiff && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-medium text-zinc-400">Por que deu diferença?</p>
                <div className="flex flex-wrap gap-1.5">
                  {MOTIVOS_DIFERENCA.filter((m) => m !== 'Outro').map((m) => (
                    <button key={m} onClick={() => setDiffReason(m)} className={cn('rounded-full border px-2.5 py-1 text-xs', diffReason === m ? 'border-neon-500/60 text-neon-300' : 'border-zinc-800 text-zinc-400 hover:text-zinc-100')}>{m}</button>
                  ))}
                </div>
                <input className={input} maxLength={500} value={diffReason} onChange={(e) => setDiffReason(e.target.value)} placeholder="Escreva o motivo (obrigatório para fechar)" />
                <button onClick={adjustDifference} disabled={busy || fin.movesMissing} className={btn}><Wand2 className="h-4 w-4" /> Lançar a diferença como ajuste</button>
                <p className="text-[11px] text-zinc-500">O ajuste cria uma {diff! > 0 ? 'entrada' : 'saída'} de {brl(Math.abs(diff!))} com esse motivo, e o saldo esperado passa a bater.</p>
              </div>
            )}
          </div>
        </div>
      </Panel>

      {/* ───────── Entradas e saídas ───────── */}
      <Panel title={`Entradas e saídas avulsas (${openMoves.length})`} action={<span className="text-xs text-zinc-500">Tudo que mexeu no caixa fora das vendas</span>}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[auto_1fr_1fr_1fr_auto] lg:items-end">
          <div className="flex gap-2">
            {(['entrada', 'saida'] as const).map((k) => (
              <button key={k} onClick={() => { setMKind(k); setMReason(''); }}
                className={cn(btn, 'flex-1', mKind === k && (k === 'entrada' ? 'border-emerald-500/60 text-emerald-300' : 'border-red-500/60 text-red-300'))}>
                {k === 'entrada' ? <ArrowDownCircle className="h-4 w-4" /> : <ArrowUpCircle className="h-4 w-4" />} {k === 'entrada' ? 'Entrada' : 'Saída'}
              </button>
            ))}
          </div>
          <Field label="Motivo"><input className={input} maxLength={200} value={mReason} onChange={(e) => setMReason(e.target.value)} placeholder="Por que esse dinheiro entrou/saiu?" /></Field>
          <Field label="Valor (R$)"><input className={cn(input, 'text-right')} inputMode="decimal" value={mVal} onChange={(e) => setMVal(e.target.value)} placeholder="0,00" /></Field>
          <Field label="Data"><input type="date" className={input} value={mDate} max={todayKey()} onChange={(e) => setMDate(e.target.value)} /></Field>
          <button onClick={addMove} disabled={busy || fin.movesMissing} className={btnPrimary}><Plus className="h-4 w-4" /> Registrar</button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {motivos.filter((m) => m !== 'Outro').map((m) => (
            <button key={m} onClick={() => setMReason(m)} className="rounded-full border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:text-zinc-100">{m}</button>
          ))}
        </div>

        {openMoves.length === 0 ? <p className="mt-4 text-sm text-zinc-500">Nenhuma entrada ou saída avulsa neste caixa.</p> : (
          <div className="mt-4 max-h-80 overflow-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="sticky top-0 bg-zinc-900 text-left text-xs uppercase tracking-wider text-zinc-500">
                <tr><th className="pb-2 font-medium">Data</th><th className="pb-2 font-medium">Tipo</th><th className="pb-2 font-medium">Motivo</th><th className="pb-2 text-right font-medium">Valor</th><th className="pb-2" /></tr>
              </thead>
              <tbody>
                {openMoves.map((m) => (
                  <tr key={m.id} className="border-t border-zinc-800">
                    <td className="py-2.5 text-zinc-400">{fmtDay(m.moved_at)}</td>
                    <td className={cn('py-2.5 text-xs font-semibold', m.kind === 'entrada' ? 'text-emerald-300' : 'text-red-300')}>{m.kind === 'entrada' ? 'Entrada' : 'Saída'}</td>
                    <td className="py-2.5 text-zinc-200">{m.reason}</td>
                    <td className={cn('py-2.5 text-right font-semibold tabular-nums', m.kind === 'entrada' ? 'text-emerald-300' : 'text-red-300')}>{m.kind === 'entrada' ? '+' : '−'}{brl(m.amount)}</td>
                    <td className="py-2.5 pl-3 text-right">
                      <button onClick={() => setEditMove(m)} aria-label="Editar movimentação" className={cn(btn, 'border-0 bg-transparent p-1.5')}><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => deleteMove(m.id)} aria-label="Excluir movimentação" className={cn(btn, 'border-0 bg-transparent p-1.5 hover:text-red-400')}><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* ───────── Antes de fechar ───────── */}
      {!nothingToClose && (
        <Panel title="Antes de fechar">
          <ul className="space-y-2 text-sm">
            {checks.map((c) => (
              <li key={c.text} className={cn('flex items-start gap-2', c.ok ? 'text-emerald-300/90' : c.level === 'bloqueio' ? 'text-red-300' : 'text-orange-300')}>
                {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{c.ok ? c.text.replace(/^Informe/, 'Informado:').replace(/^Explique/, 'Explicado:').replace(/^O saldo esperado ficou negativo.*/, 'Saldo esperado positivo.').replace(/^\d+ venda.*/, 'Todas as vendas têm forma de pagamento.').replace(/^\d+ pedido.*/, 'Nenhum pedido aguardando pagamento.').replace(/^Há lançamentos.*/, 'Nada fora do período.') : c.text}</span>
              </li>
            ))}
          </ul>
          {!blocked && warnings.length === 0 && <p className="mt-3 text-sm font-medium text-emerald-300">Tudo certo para fechar.</p>}
        </Panel>
      )}

      <Panel title={`Vendas deste caixa (${openSold.length})`}>
        {caixa.orders.length === 0 ? <p className="text-sm text-zinc-500">Nenhuma venda aberta.</p> : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="sticky top-0 bg-zinc-900 text-left text-xs uppercase tracking-wider text-zinc-500">
                <tr><th className="pb-2 font-medium">Pedido</th><th className="pb-2 font-medium">Data</th><th className="pb-2 font-medium">Cliente</th><th className="pb-2 font-medium">Pagamento</th><th className="pb-2 text-right font-medium">Receita</th></tr>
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

      <EditMoveModal target={editMove} onClose={() => setEditMove(null)} onSave={fin.updateMove} notify={notify} />

      {/* ───────── MODAL: FECHAR CAIXA ───────── */}
      <Modal isOpen={closeOpen} onClose={() => !busy && setCloseOpen(false)} title="Fechar caixa" description={`Tudo que está aberto até ${fmtDay(cutoff)} fica gravado no histórico e sai do caixa aberto.`}>
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 px-3">
            <Line sign="+" label="Saldo inicial" value={brl(flow.opening)} />
            <Line sign="+" label="Vendas recebidas" value={brl(flow.received)} />
            <Line sign="+" label="Entradas avulsas" value={brl(flow.entradas)} />
            <Line sign="−" label="Despesas" value={brl(flow.despesas)} />
            <Line sign="−" label="Saídas avulsas" value={brl(flow.saidas)} />
            <Line sign="=" strong label="Saldo esperado" value={brl(flow.expected)} />
          </div>

          {diff !== null ? (
            <div className={cn('rounded-xl border p-3 text-sm', !hasDiff ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200' : 'border-orange-500/40 bg-orange-500/10 text-orange-200')}>
              Valor real <strong>{brl(counted ?? 0)}</strong> · {!hasDiff ? 'bateu certinho.' : `${diff > 0 ? 'sobra' : 'falta'} de ${brl(Math.abs(diff))}`}
              {hasDiff && <span className="mt-1 block text-xs">Motivo: {diffReason.trim() || <em>não informado (volte e explique)</em>}</span>}
            </div>
          ) : (
            <label className="flex items-start gap-2 rounded-xl border border-orange-500/40 bg-orange-500/10 p-3 text-sm text-orange-200">
              <input type="checkbox" className="mt-1" checked={skipCount} onChange={(e) => setSkipCount(e.target.checked)} />
              Você ainda não informou o valor real do caixa. Marque aqui para fechar sem conferir (o próximo caixa abrirá com o saldo esperado).
            </label>
          )}

          <Field label="Observações (opcional)"><textarea className={cn(input, 'min-h-[72px]')} maxLength={2000} value={closeNotes} onChange={(e) => setCloseNotes(e.target.value)} /></Field>
          <label className="flex items-start gap-2 text-sm text-zinc-300">
            <input type="checkbox" className="mt-1" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            Conferi os valores: {caixa.count} pedido(s), {openExp.length} despesa(s) e {openMoves.length} movimentação(ões) serão fechados.
          </label>
          <div className="flex justify-end gap-2">
            <button onClick={() => setCloseOpen(false)} disabled={busy} className={btn}>Cancelar</button>
            <button onClick={doClose} disabled={busy || !canClose} className={btnPrimary}><Lock className="h-4 w-4" /> {busy ? 'Fechando…' : 'Confirmar fechamento'}</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
