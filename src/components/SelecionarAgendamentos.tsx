import { useState } from 'react';
import { quando, type Agendamento } from '../lib/agendamentos';

export default function SelecionarAgendamentos({ itens, verbo, onConfirmar }: { itens: Agendamento[]; verbo: 'Cancelar' | 'Excluir'; onConfirmar: (ids: string[]) => void }) {
  const [sel, setSel] = useState<string[]>([]);
  const validos = sel.filter(id => itens.some(a => a.id === id));
  if (!itens.length) return <p className="mt-2 text-zinc-400">Não há agendamentos para {verbo.toLowerCase()}.</p>;
  return (
    <div className="mt-2 space-y-1">
      <div className="max-h-56 space-y-1 overflow-y-auto">
        {itens.map(a => (
          <label key={a.id} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1">
            <input type="checkbox" className="h-4 w-4 shrink-0" checked={sel.includes(a.id)} onChange={() => setSel(s => s.includes(a.id) ? s.filter(x => x !== a.id) : [...s, a.id])} />
            <span className="text-xs"><strong>{quando(a.inicio)}</strong> · {a.nome}<br />{a.servicos}</span>
          </label>
        ))}
      </div>
      <button disabled={!validos.length} className="min-h-[40px] w-full rounded-full bg-red-500/10 text-xs font-semibold text-red-400 disabled:opacity-40" onClick={() => { onConfirmar(validos); setSel([]); }}>
        {verbo} selecionados ({validos.length})
      </button>
    </div>
  );
}
