import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import { Modal } from '@/components/admin/ui/Modal';
import type { Result, NewDespesa, NewMove } from '@/hooks/useFinanceiro';
import { CATEGORIAS, MOTIVOS_ENTRADA, MOTIVOS_SAIDA, parseMoney, todayKey, type CashMove, type Despesa } from '@/lib/financeiro';
import { Field, btn, btnPrimary, input } from './FinanceiroUi';

const fmt = (n: number) => String(n).replace('.', ',');

/** Edição dos detalhes de uma despesa (descrição, categoria, valor e data). */
export function EditDespesaModal({ target, onClose, onSave, notify }: {
  target: Despesa | null;
  onClose: () => void;
  onSave: (id: string, d: NewDespesa) => Promise<Result>;
  notify: (type: 'ok' | 'err', text: string) => void;
}) {
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState<string>(CATEGORIAS[0]);
  const [val, setVal] = useState('');
  const [date, setDate] = useState(todayKey());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!target) return;
    setDesc(target.description); setCat(target.category); setVal(fmt(target.amount)); setDate(target.spent_at);
  }, [target]);

  const submit = async () => {
    if (!target || busy) return;
    const amount = parseMoney(val);
    if (!desc.trim()) return notify('err', 'Escreva a descrição da despesa.');
    if (amount === null || amount <= 0) return notify('err', 'Informe um valor maior que zero.');
    if (!date) return notify('err', 'Informe a data.');
    setBusy(true);
    const res = await onSave(target.id, { description: desc, category: cat, amount, spent_at: date });
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao salvar.');
    notify('ok', 'Despesa atualizada.');
    onClose();
  };

  // Categoria antiga que não está na lista continua selecionável.
  const cats = Array.from(new Set<string>([...CATEGORIAS, ...(target ? [target.category] : [])]));
  return (
    <Modal isOpen={!!target} onClose={() => !busy && onClose()} title="Editar despesa">
      <div className="space-y-3">
        <Field label="Descrição"><input className={input} maxLength={200} value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Categoria"><select className={input} value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
          <Field label="Valor (R$)"><input className={cn(input, 'text-right')} inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} /></Field>
          <Field label="Data"><input type="date" className={input} value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} disabled={busy} className={btn}>Cancelar</button>
          <button onClick={submit} disabled={busy} className={btnPrimary}><Save className="h-4 w-4" /> {busy ? 'Salvando…' : 'Salvar alterações'}</button>
        </div>
      </div>
    </Modal>
  );
}

/** Edição dos detalhes de uma entrada ou saída do caixa. */
export function EditMoveModal({ target, onClose, onSave, notify }: {
  target: CashMove | null;
  onClose: () => void;
  onSave: (id: string, m: NewMove) => Promise<Result>;
  notify: (type: 'ok' | 'err', text: string) => void;
}) {
  const [kind, setKind] = useState<'entrada' | 'saida'>('entrada');
  const [reason, setReason] = useState('');
  const [val, setVal] = useState('');
  const [date, setDate] = useState(todayKey());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!target) return;
    setKind(target.kind); setReason(target.reason); setVal(fmt(target.amount)); setDate(target.moved_at);
  }, [target]);

  const submit = async () => {
    if (!target || busy) return;
    const amount = parseMoney(val);
    if (!reason.trim()) return notify('err', 'Escreva o motivo da movimentação.');
    if (amount === null || amount <= 0) return notify('err', 'Informe um valor maior que zero.');
    if (!date) return notify('err', 'Informe a data.');
    setBusy(true);
    const res = await onSave(target.id, { kind, amount, reason, moved_at: date });
    setBusy(false);
    if (!res.ok) return notify('err', res.error ?? 'Erro ao salvar.');
    notify('ok', 'Movimentação atualizada.');
    onClose();
  };

  const sugestoes = kind === 'entrada' ? MOTIVOS_ENTRADA : MOTIVOS_SAIDA;
  return (
    <Modal isOpen={!!target} onClose={() => !busy && onClose()} title="Editar movimentação">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {(['entrada', 'saida'] as const).map((k) => (
            <button key={k} onClick={() => setKind(k)}
              className={cn(btn, kind === k && (k === 'entrada' ? 'border-emerald-500/60 text-emerald-300' : 'border-red-500/60 text-red-300'))}>
              {k === 'entrada' ? 'Entrada' : 'Saída'}
            </button>
          ))}
        </div>
        <Field label="Motivo"><input className={input} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <div className="flex flex-wrap gap-1.5">
          {sugestoes.filter((s) => s !== 'Outro').map((s) => (
            <button key={s} onClick={() => setReason(s)} className="rounded-full border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:text-zinc-100">{s}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Valor (R$)"><input className={cn(input, 'text-right')} inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} /></Field>
          <Field label="Data"><input type="date" className={input} value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} disabled={busy} className={btn}>Cancelar</button>
          <button onClick={submit} disabled={busy} className={btnPrimary}><Save className="h-4 w-4" /> {busy ? 'Salvando…' : 'Salvar alterações'}</button>
        </div>
      </div>
    </Modal>
  );
}
