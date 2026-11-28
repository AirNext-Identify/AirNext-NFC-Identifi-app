import { useMemo, useState } from 'react';
import { AlertTriangle, EyeOff, Lock, Plus, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import type { Customer } from '@/types/admin';
import type { useFinanceiro } from '@/hooks/useFinanceiro';
import {
  brl, defaultListPrice, fmtDay, itemsFromTotal, localDay, matchCustomer, newSaleNumber, parseMoney, r2, todayKey,
} from '@/lib/financeiro';
import { Field, Panel, btn, btnPrimary, input } from './FinanceiroUi';

interface Props {
  fin: ReturnType<typeof useFinanceiro>;
  customers: Customer[];
  productNames: string[];
  closedOrderIds: Set<string>;
  notify: (type: 'ok' | 'err', text: string) => void;
  /** Clientes ativos que ainda não têm venda registrada. */
  pending: Customer[];
  dismissedCount: number;
  onDismiss: (id: string) => void;
  onRestore: () => void;
}

type PendDraft = { name?: string; qty?: string; total?: string; date?: string };
interface ItemDraft { name: string; qty: string; price: string }

const emptyItem = (): ItemDraft => ({ name: '', qty: '1', price: '' });
const cadastroDay = (c: Customer) => localDay(c.registeredAt);

export function FinanceiroVendas({ fin, customers, productNames, closedOrderIds, notify, pending, dismissedCount, onDismiss, onRestore }: Props) {
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, PendDraft>>({});

  // Nova venda
  const [nCustomer, setNCustomer] = useState('');
  const [nDate, setNDate] = useState(todayKey());
  const [nPay, setNPay] = useState<'' | 'pix' | 'cartao'>('');
  const [nItems, setNItems] = useState<ItemDraft[]>([emptyItem()]);
  const [nNotes, setNNotes] = useState('');

  const setDraft = (id: string, patch: PendDraft) => setDrafts((p) => ({ ...p, [id]: { ...p[id], ...patch } }));

  /** Preço de tabela: o que você salvou em Custos e taxas, ou o padrão da AirNext. */
  const listFor = (name: string): number | null => fin.tabela[name.trim()] ?? defaultListPrice(name);

  /* ── Clientes ativos sem venda lançada ── */
  const launchPending = async (c: Customer) => {
    if (busy) return;
    const d = drafts[c.id] ?? {};
    const name = (d.name ?? 'AirNext Stand').trim();
    const qty = Number(d.qty ?? '1');
    const total = parseMoney(d.total ?? '');
    const date = d.date ?? cadastroDay(c);
    if (!name) return notify('err', 'Informe o produto vendido.');
    if (!Number.isInteger(qty) || qty < 1) return notify('err', 'Quantidade inválida.');
    if (total === null || total <= 0) return notify('err', `Informe o valor cobrado de ${c.name}.`);
    if (!date) return notify('err', 'Informe a data da venda.');
    const lp = listFor(name);
    setBusy(true);
    const res = await fin.addManualSales([{
      sale_number: newSaleNumber(),
      customer_name: c.name,
      customer_id: c.id,
      items: itemsFromTotal(name, qty, total, lp ? lp * qty : null),
      total: r2(total),
      payment_method: null,
      sold_at: date,
      notes: 'Lançada a partir do cadastro do cliente',
    }]);
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao lançar a venda.');
    setDrafts((p) => { const next = { ...p }; delete next[c.id]; return next; });
    notify('ok', `Venda de ${c.name} lançada.`);
  };

  /* ── Nova venda ── */
  const typedCustomer = useMemo(() => (nCustomer.trim() ? matchCustomer(nCustomer, customers) : null), [nCustomer, customers]);
  const typedActivation = typedCustomer ? cadastroDay(typedCustomer) : null;
  const nTotal = r2(nItems.reduce((a, it) => a + (parseMoney(it.price) ?? 0) * (Number(it.qty) || 0), 0));

  const setItem = (idx: number, patch: Partial<ItemDraft>) => setNItems((p) => p.map((it, i) => (i === idx ? { ...it, ...patch } : it)));

  const saveNew = async () => {
    if (busy) return;
    if (!nCustomer.trim()) return notify('err', 'Informe o cliente.');
    if (!nDate) return notify('err', 'Informe a data da venda.');
    const items: { name: string; qty: number; price: number; list_price?: number }[] = [];
    for (const it of nItems) {
      if (!it.name.trim() && !it.price.trim()) continue; // linha em branco
      const qty = Number(it.qty);
      const price = parseMoney(it.price);
      if (!it.name.trim()) return notify('err', 'Dê um nome para cada item.');
      if (!Number.isInteger(qty) || qty < 1) return notify('err', `Quantidade inválida em "${it.name}".`);
      if (price === null || price < 0) return notify('err', `Valor inválido em "${it.name}".`);
      const lp = listFor(it.name);
      items.push({ name: it.name.trim(), qty, price, ...(lp ? { list_price: lp } : {}) });
    }
    if (!items.length) return notify('err', 'Adicione pelo menos um item.');
    const total = r2(items.reduce((a, it) => a + it.price * it.qty, 0));
    if (total <= 0) return notify('err', 'O valor total precisa ser maior que zero.');
    setBusy(true);
    const res = await fin.addManualSales([{
      sale_number: newSaleNumber(),
      customer_name: typedCustomer?.name ?? nCustomer,
      customer_id: typedCustomer?.id ?? null,
      items, total,
      payment_method: nPay || null,
      sold_at: nDate,
      notes: nNotes,
    }]);
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao salvar.');
    setNCustomer(''); setNItems([emptyItem()]); setNNotes(''); setNPay('');
    notify('ok', 'Venda lançada.');
  };

  const changeDate = async (id: string, day: string) => {
    const res = await fin.updateManualSaleDate(id, day);
    if (!res.ok) notify('err', res.error ?? 'Erro ao mudar a data.');
  };

  const remove = async (id: string) => {
    if (!window.confirm('Excluir esta venda lançada? Ela sai da receita.')) return;
    const res = await fin.removeManualSale(id);
    notify(res.ok ? 'ok' : 'err', res.ok ? 'Venda excluída.' : res.error ?? 'Erro ao excluir.');
  };

  if (fin.manualMissing) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4 text-sm text-orange-200">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          <strong>Falta criar a tabela de vendas lançadas.</strong> Rode uma vez o script <code className="rounded bg-black/30 px-1">sql/31_financeiro_vendas_manuais.sql</code> no SQL Editor do Supabase e recarregue a página.
        </p>
      </div>
    );
  }

  return (
    <>
      {(pending.length > 0 || dismissedCount > 0) && (
        <Panel
          title={pending.length ? `Clientes ativos sem venda lançada (${pending.length})` : 'Clientes sem venda lançada'}
          action={dismissedCount > 0 ? <button onClick={onRestore} className="text-xs text-neon-300 hover:text-neon-200">Mostrar {dismissedCount} oculto(s)</button> : undefined}
        >
          {pending.length === 0 ? (
            <p className="text-sm text-zinc-500">Tudo lançado. Os clientes ocultos podem ser reexibidos acima.</p>
          ) : (
            <>
              <p className="mb-4 text-sm text-zinc-400">
                A data vem do <strong className="text-zinc-300">cadastro</strong> do cliente. Informe o valor cobrado e lance. Se não for uma venda (ex.: sua conta oficial) ou já estiver lançada, clique em Ocultar.
              </p>
              <div className="space-y-3">
                {pending.map((c) => {
                  const d = drafts[c.id] ?? {};
                  const name = d.name ?? 'AirNext Stand';
                  const qty = Number(d.qty ?? '1') || 1;
                  const total = parseMoney(d.total ?? '');
                  const lp = listFor(name);
                  const listTotal = lp ? lp * qty : null;
                  return (
                    <div key={c.id} className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3 sm:p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-100">{c.name}{c.company ? <span className="text-zinc-500"> · {c.company}</span> : null}</p>
                          <p className="text-xs text-zinc-500">{c.email} · cadastro em {fmtDay(cadastroDay(c))} · {c.productCount} produto(s) no painel</p>
                        </div>
                        <button onClick={() => onDismiss(c.id)} className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300"><EyeOff className="h-3.5 w-3.5" /> Ocultar</button>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-[2fr_5rem_1fr_1fr_auto] sm:items-end">
                        <Field label="Produto"><input className={input} list="fin-products" value={name} onChange={(e) => setDraft(c.id, { name: e.target.value })} /></Field>
                        <Field label="Qtd"><input className={cn(input, 'text-right')} inputMode="numeric" value={d.qty ?? '1'} onChange={(e) => setDraft(c.id, { qty: e.target.value })} /></Field>
                        <Field label="Valor cobrado (R$)"><input className={input} inputMode="decimal" placeholder={listTotal ? String(listTotal).replace('.', ',') : '0,00'} value={d.total ?? ''} onChange={(e) => setDraft(c.id, { total: e.target.value })} /></Field>
                        <Field label="Data"><input type="date" className={input} max={todayKey()} value={d.date ?? cadastroDay(c)} onChange={(e) => setDraft(c.id, { date: e.target.value })} /></Field>
                        <button onClick={() => launchPending(c)} disabled={busy} className={btnPrimary}>Lançar</button>
                      </div>
                      {listTotal !== null && total !== null && total > 0 && (
                        listTotal > total
                          ? <p className="mt-2 text-xs text-emerald-300">Tabela {brl(listTotal)} · desconto de {brl(listTotal - total)}</p>
                          : listTotal < total
                            ? <p className="mt-2 text-xs text-orange-300">Tabela {brl(listTotal)} · valor {brl(total - listTotal)} acima da tabela. Confira.</p>
                            : null
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Panel>
      )}

      <Panel title="Lançar nova venda">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Cliente" className="lg:col-span-2">
            <input className={input} list="fin-customers" value={nCustomer} maxLength={200} onChange={(e) => setNCustomer(e.target.value)} placeholder="Nome do cliente ou empresa" />
            <datalist id="fin-customers">{customers.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          </Field>
          <Field label="Data da venda">
            <input type="date" className={input} value={nDate} max={todayKey()} onChange={(e) => setNDate(e.target.value)} />
          </Field>
          <Field label="Pagamento">
            <select className={input} value={nPay} onChange={(e) => setNPay(e.target.value as '' | 'pix' | 'cartao')}>
              <option value="">Não informado</option><option value="pix">Pix</option><option value="cartao">Cartão</option>
            </select>
          </Field>
        </div>
        {typedActivation && (
          <p className="mt-2 text-xs text-zinc-400">
            {typedCustomer?.name} se cadastrou em {fmtDay(typedActivation)}.{' '}
            <button onClick={() => setNDate(typedActivation)} className="text-neon-300 hover:text-neon-200">Usar essa data</button>
          </p>
        )}

        <div className="mt-4 space-y-2">
          {nItems.map((it, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_4.5rem_6.5rem_auto] items-end gap-2">
              <Field label={idx === 0 ? 'Produto / serviço' : ''}>
                <input className={input} list="fin-products" value={it.name} onChange={(e) => setItem(idx, { name: e.target.value })} placeholder="Ex.: AirNext Stand" />
              </Field>
              <Field label={idx === 0 ? 'Qtd' : ''}><input className={cn(input, 'text-right')} inputMode="numeric" value={it.qty} onChange={(e) => setItem(idx, { qty: e.target.value })} /></Field>
              <Field label={idx === 0 ? 'Valor unit.' : ''}><input className={cn(input, 'text-right')} inputMode="decimal" placeholder="0,00" value={it.price} onChange={(e) => setItem(idx, { price: e.target.value })} /></Field>
              <button onClick={() => setNItems((p) => (p.length > 1 ? p.filter((_, i) => i !== idx) : p))} disabled={nItems.length === 1} aria-label="Remover item" className="mb-0.5 rounded-lg p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-30"><X className="h-4 w-4" /></button>
            </div>
          ))}
          <datalist id="fin-products">{productNames.map((n) => <option key={n} value={n} />)}</datalist>
          <button onClick={() => setNItems((p) => [...p, emptyItem()])} className="text-sm text-neon-300 hover:text-neon-200"><Plus className="mr-1 inline h-4 w-4" />Adicionar item</button>
        </div>

        {nItems.some((it) => listFor(it.name) !== null && parseMoney(it.price) !== null) && (
          <ul className="mt-3 space-y-0.5 text-xs">
            {nItems.map((it, idx) => {
              const lp = listFor(it.name);
              const p = parseMoney(it.price);
              if (lp === null || p === null) return null;
              return p < lp
                ? <li key={idx} className="text-emerald-300">{it.name}: tabela {brl(lp)} · desconto de {brl(lp - p)} por unidade</li>
                : <li key={idx} className="text-zinc-500">{it.name}: tabela {brl(lp)} (sem desconto)</li>;
            })}
          </ul>
        )}

        <Field label="Observações (opcional)" className="mt-4"><input className={input} maxLength={2000} value={nNotes} onChange={(e) => setNNotes(e.target.value)} /></Field>
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sm text-zinc-400">Total: <strong className="text-lg tabular-nums text-zinc-100">{brl(nTotal)}</strong></p>
          <button onClick={saveNew} disabled={busy} className={btnPrimary}><Plus className="h-4 w-4" /> Lançar venda</button>
        </div>
      </Panel>

      <Panel title={`Vendas lançadas (${fin.manualSales.length})`}>
        {fin.manualSales.length === 0 ? <p className="text-sm text-zinc-500">Nenhuma venda lançada ainda.</p> : (
          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="sticky top-0 bg-zinc-900 text-left text-xs uppercase tracking-wider text-zinc-500">
                <tr><th className="pb-2 font-medium">Data</th><th className="pb-2 font-medium">Cliente</th><th className="pb-2 font-medium">Itens</th><th className="pb-2 text-right font-medium">Total</th><th className="pb-2" /></tr>
              </thead>
              <tbody>
                {fin.manualSales.map((m) => (
                  <tr key={m.id} className="border-t border-zinc-800">
                    <td className="py-2.5 pr-3">
                      {closedOrderIds.has(`manual:${m.id}`)
                        ? <span className="text-zinc-400">{fmtDay(m.sold_at)}</span>
                        : <input type="date" aria-label={`Data da venda de ${m.customer_name}`} className={cn(input, 'w-36 py-1')} max={todayKey()} value={m.sold_at} onChange={(e) => e.target.value && changeDate(m.id, e.target.value)} />}
                    </td>
                    <td className="py-2.5 pr-3 text-zinc-200">{m.customer_name}<span className="block font-mono text-[11px] text-zinc-500">{m.sale_number}</span></td>
                    <td className="py-2.5 pr-3 text-zinc-400">{m.items.map((it) => `${it.qty}× ${it.name}`).join(', ') || '—'}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums text-zinc-100">{brl(m.total)}</td>
                    <td className="py-2.5 pl-3 text-right">
                      {closedOrderIds.has(`manual:${m.id}`)
                        ? <span className="inline-flex items-center gap-1 text-xs text-zinc-500"><Lock className="h-3 w-3" /> fechada</span>
                        : <button onClick={() => remove(m.id)} aria-label="Excluir venda" className={cn(btn, 'border-0 bg-transparent p-1.5 hover:text-red-400')}><Trash2 className="h-4 w-4" /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
