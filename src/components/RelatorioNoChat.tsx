import { useState } from 'react';
import { STATUS, horaDe, type Agendamento } from '../lib/agendamentos';

const COR: Record<string, string> = { pendente: 'bg-amber-500/20 text-amber-300', confirmado: 'bg-sky-500/20 text-sky-300', compareceu: 'bg-emerald-500/20 text-emerald-300', cancelado: 'bg-zinc-700 text-zinc-300', expirado: 'bg-red-500/20 text-red-300' };

export default function RelatorioNoChat({ itens, onDetalhes }: { itens: Agendamento[]; onDetalhes: (a: Agendamento) => void }) {
  const [aberto, setAberto] = useState(false);
  const total = (...s: string[]) => itens.filter(a => s.includes(a.status)).length;
  const dia = (a: Agendamento) => new Date(a.inicio).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
  const resumo: [string, number][] = [['Total', itens.length], ['Chegaram', total('compareceu')], ['Confirmados', total('pendente', 'confirmado')], ['Cancelados e faltas', total('cancelado', 'expirado')]];
  return (
    <div className="mt-2 space-y-2">
      <div className="grid grid-cols-2 gap-1">
        {resumo.map(([nome, n]) => <div key={nome} className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5"><strong className="block text-lg">{n}</strong><span className="text-[11px] text-zinc-400">{nome}</span></div>)}
      </div>
      <button aria-expanded={aberto} className="min-h-[40px] w-full rounded-full bg-ap-btn text-xs font-semibold text-white" onClick={() => setAberto(!aberto)}>
        {aberto ? 'Fechar relatório' : 'Ver relatório aqui'}
      </button>
      {aberto && (
        <div className="max-h-72 overflow-y-auto rounded-lg border border-zinc-700 bg-zinc-900">
          {itens.map((a, i) => (
            <div key={a.id}>
              {(!i || dia(itens[i - 1]) !== dia(a)) && <p className="bg-sky-500/20 px-2 py-1 text-[11px] font-bold capitalize text-sky-300">{dia(a)}</p>}
              <button className="flex min-h-[44px] w-full items-center gap-2 border-b border-zinc-800 px-2 py-1.5 text-left text-xs" onClick={() => onDetalhes(a)}>
                <strong>{horaDe(a.inicio)}</strong>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{a.nome}</span><span className="block truncate text-zinc-400">{a.servicos}</span></span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${COR[a.status]}`}>{STATUS[a.status]}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
