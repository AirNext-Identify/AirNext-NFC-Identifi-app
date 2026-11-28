import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, EyeOff, Eye, Package, Plus, Sparkles, Trash2 } from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import type { useFinanceiro } from '@/hooks/useFinanceiro';
import { CATALOGO_PADRAO, brl, parseMoney, type CatalogItem } from '@/lib/financeiro';
import { Field, Panel, btn, btnPrimary, input } from './FinanceiroUi';

interface Props {
  fin: ReturnType<typeof useFinanceiro>;
  /** Produtos que já aparecem em pedidos (para importar para o catálogo). */
  knownKeys: string[];
  notify: (type: 'ok' | 'err', text: string) => void;
}

interface Draft { key?: string; list?: string; cost?: string; active?: boolean }
const fmt = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','));
const pct = (n: number) => `${n.toFixed(1).replace('.', ',')}%`;

/** Lista de produtos padrão: você escolhe quais existem, o preço padrão, o custo e a ordem. */
export function FinanceiroCatalogo({ fin, knownKeys, notify }: Props) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState(false);
  const [nName, setNName] = useState('');
  const [nList, setNList] = useState('');
  const [nCost, setNCost] = useState('');

  const items = fin.catalogo;
  const dirtyKeys = Object.keys(drafts);
  const setDraft = (key: string, patch: Draft) => setDrafts((p) => ({ ...p, [key]: { ...p[key], ...patch } }));
  const nextSort = useMemo(() => (items.length ? Math.max(...items.map((i) => i.sort)) + 1 : 1), [items]);
  const importable = useMemo(() => knownKeys.filter((k) => !items.some((i) => i.key === k) && !k.includes('+')), [knownKeys, items]);

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, okMsg: string) => {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    notify(res.ok ? 'ok' : 'err', res.ok ? okMsg : res.error ?? 'Erro ao salvar.');
    return res.ok;
  };

  const addProduct = async () => {
    const name = nName.trim();
    const list = nList.trim() ? parseMoney(nList) : null;
    const cost = nCost.trim() ? parseMoney(nCost) : 0;
    if (!name) return notify('err', 'Dê um nome ao produto.');
    if (items.some((i) => i.key.toLowerCase() === name.toLowerCase())) return notify('err', 'Esse produto já está no catálogo.');
    if ((nList.trim() && (list === null || list < 0)) || cost === null || cost < 0) return notify('err', 'Preço ou custo inválido.');
    if (await run(() => fin.saveCatalog([{ key: name, list, cost, active: true, sort: nextSort }]), `"${name}" adicionado ao catálogo.`)) {
      setNName(''); setNList(''); setNCost('');
    }
  };

  const seedDefaults = () => {
    const novos = CATALOGO_PADRAO.filter((d) => !items.some((i) => i.key === d.key));
    if (!novos.length) return notify('ok', 'Os produtos padrão já estão no catálogo.');
    run(() => fin.saveCatalog(novos.map((d, i) => ({ key: d.key, list: d.list, cost: fin.custos[d.key] ?? 0, active: true, sort: nextSort + i }))), 'Produtos padrão da AirNext adicionados. Ajuste os preços como quiser.');
  };

  const importKnown = () => {
    if (!importable.length) return;
    run(() => fin.saveCatalog(importable.map((k, i) => ({ key: k, list: fin.tabela[k] ?? null, cost: fin.custos[k] ?? 0, active: true, sort: nextSort + i }))), `${importable.length} produto(s) importado(s) dos pedidos.`);
  };

  const saveAll = async () => {
    const list: { key: string; list: number | null; cost: number; active: boolean; sort: number }[] = [];
    const oldKeys: string[] = [];
    for (const it of items) {
      const d = drafts[it.key];
      if (!d) continue;
      const key = (d.key ?? it.key).trim();
      const list_ = d.list === undefined ? it.list : d.list.trim() ? parseMoney(d.list) : null;
      const cost = d.cost === undefined ? it.cost : d.cost.trim() ? parseMoney(d.cost) : 0;
      if (!key) return notify('err', 'Todo produto precisa de nome.');
      if (key !== it.key && items.some((o) => o.key.toLowerCase() === key.toLowerCase())) return notify('err', `Já existe "${key}" no catálogo.`);
      if (d.list !== undefined && d.list.trim() && (list_ === null || list_ < 0)) return notify('err', `Preço inválido em "${it.key}".`);
      if (cost === null || cost < 0) return notify('err', `Custo inválido em "${it.key}".`);
      list.push({ key, list: list_, cost, active: d.active ?? it.active, sort: it.sort });
      if (key !== it.key) oldKeys.push(it.key);
    }
    if (!list.length) return notify('ok', 'Nenhuma alteração para salvar.');
    if (await run(() => fin.saveCatalog(list, oldKeys), 'Catálogo salvo. Preços e lucros foram recalculados.')) setDrafts({});
  };

  const move = (idx: number, dir: -1 | 1) => {
    const a = items[idx]; const b = items[idx + dir];
    if (!a || !b) return;
    run(() => fin.saveCatalog([
      { key: a.key, list: a.list, cost: a.cost, active: a.active, sort: b.sort === a.sort ? b.sort + dir : b.sort },
      { key: b.key, list: b.list, cost: b.cost, active: b.active, sort: a.sort },
    ]), 'Ordem atualizada.');
  };

  const remove = async (it: CatalogItem) => {
    if (!window.confirm(`Tirar "${it.key}" do catálogo? As vendas antigas continuam com o preço e o custo dele.`)) return;
    await run(() => fin.removeCatalogItem(it.key), 'Produto removido do catálogo.');
    setDrafts((p) => { const n = { ...p }; delete n[it.key]; return n; });
  };

  if (fin.catalogMissing) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4 text-sm text-orange-200">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <p><strong>Falta atualizar o banco.</strong> Rode uma vez o script <code className="rounded bg-black/30 px-1">sql/33_financeiro_catalogo_caixa.sql</code> no SQL Editor do Supabase e recarregue esta página.</p>
      </div>
    );
  }

  return (
    <Panel
      title="Catálogo de produtos padrão"
      action={
        <div className="flex flex-wrap gap-2">
          <button onClick={seedDefaults} disabled={busy || fin.missing} className={btn}><Sparkles className="h-4 w-4" /> Padrões AirNext</button>
          {importable.length > 0 && <button onClick={importKnown} disabled={busy} className={btn}><Package className="h-4 w-4" /> Importar dos pedidos ({importable.length})</button>}
          <button onClick={saveAll} disabled={busy || !dirtyKeys.length} className={btnPrimary}>Salvar alterações{dirtyKeys.length ? ` (${dirtyKeys.length})` : ''}</button>
        </div>
      }
    >
      <p className="mb-4 text-sm text-zinc-400">
        Estes são os produtos que aparecem ao lançar uma venda. O <strong className="text-zinc-300">preço padrão</strong> é usado para calcular descontos e já vem preenchido; o <strong className="text-zinc-300">custo</strong> alimenta o lucro. Produtos desativados somem das listas, mas não perdem o histórico.
      </p>

      <div className="grid gap-3 rounded-xl border border-dashed border-zinc-800 p-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
        <Field label="Novo produto"><input className={input} value={nName} maxLength={300} onChange={(e) => setNName(e.target.value)} placeholder="Ex.: AirNext Pulseira" /></Field>
        <Field label="Preço padrão (R$)"><input className={cn(input, 'text-right')} inputMode="decimal" value={nList} onChange={(e) => setNList(e.target.value)} placeholder="0,00" /></Field>
        <Field label="Custo (R$)"><input className={cn(input, 'text-right')} inputMode="decimal" value={nCost} onChange={(e) => setNCost(e.target.value)} placeholder="0,00" /></Field>
        <button onClick={addProduct} disabled={busy || fin.missing} className={btnPrimary}><Plus className="h-4 w-4" /> Adicionar</button>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500">Nenhum produto no catálogo ainda. Clique em “Padrões AirNext” para começar com Stand, Stand Personalizado e Plaquinha Google, ou adicione os seus.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-zinc-500">
              <tr><th className="pb-2 font-medium">Produto</th><th className="pb-2 text-right font-medium">Preço padrão</th><th className="pb-2 text-right font-medium">Custo</th><th className="pb-2 text-right font-medium">Margem</th><th className="pb-2 text-right font-medium">Ações</th></tr>
            </thead>
            <tbody>
              {items.map((it, idx) => {
                const d = drafts[it.key] ?? {};
                const active = d.active ?? it.active;
                const listTxt = d.list ?? fmt(it.list);
                const costTxt = d.cost ?? fmt(it.cost);
                const l = listTxt.trim() ? parseMoney(listTxt) : null;
                const c = costTxt.trim() ? parseMoney(costTxt) : 0;
                const margin = l && l > 0 && c !== null ? ((l - c) / l) * 100 : null;
                return (
                  <tr key={it.key} className={cn('border-t border-zinc-800', !active && 'opacity-50')}>
                    <td className="py-2 pr-3"><input className={input} value={d.key ?? it.key} maxLength={300} aria-label={`Nome de ${it.key}`} onChange={(e) => setDraft(it.key, { key: e.target.value })} /></td>
                    <td className="py-2 pl-3 text-right"><input className={cn(input, 'ml-auto w-28 text-right')} inputMode="decimal" placeholder="—" value={listTxt} aria-label={`Preço padrão de ${it.key}`} onChange={(e) => setDraft(it.key, { list: e.target.value })} /></td>
                    <td className="py-2 pl-3 text-right"><input className={cn(input, 'ml-auto w-28 text-right', c === null && 'border-red-500/60')} inputMode="decimal" placeholder="0,00" value={costTxt} aria-label={`Custo de ${it.key}`} onChange={(e) => setDraft(it.key, { cost: e.target.value })} /></td>
                    <td className={cn('py-2 pl-3 text-right tabular-nums', margin !== null && margin < 0 ? 'text-red-300' : 'text-zinc-400')}>{margin === null ? '—' : `${pct(margin)} · ${brl((l ?? 0) - (c ?? 0))}`}</td>
                    <td className="py-2 pl-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => move(idx, -1)} disabled={busy || idx === 0} aria-label="Subir" className={cn(btn, 'border-0 bg-transparent p-1.5')}><ArrowUp className="h-4 w-4" /></button>
                        <button onClick={() => move(idx, 1)} disabled={busy || idx === items.length - 1} aria-label="Descer" className={cn(btn, 'border-0 bg-transparent p-1.5')}><ArrowDown className="h-4 w-4" /></button>
                        <button onClick={() => setDraft(it.key, { active: !active })} aria-label={active ? 'Desativar' : 'Ativar'} title={active ? 'Desativar (some das listas)' : 'Ativar'} className={cn(btn, 'border-0 bg-transparent p-1.5')}>{active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
                        <button onClick={() => remove(it)} aria-label="Remover do catálogo" className={cn(btn, 'border-0 bg-transparent p-1.5 hover:text-red-400')}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
