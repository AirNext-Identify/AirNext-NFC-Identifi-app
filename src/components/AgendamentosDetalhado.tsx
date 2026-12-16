import { useMemo, useState, type ReactNode } from 'react';
import { STATUS, ativo, horaDe, type Agendamento, type Status } from '../lib/agendamentos';
import { buildWhatsappUrl, normalizeWhatsappNumber } from '../lib/catalogoPro';
import { contar, daSemana, intervaloSemana, rotuloDia } from '../lib/relatorioSemana';

const PERIODOS = [['semana', 'Esta semana'], ['proxima', 'Próxima semana'], ['mes', 'Este mês'], ['tudo', 'Tudo']] as const;
type Periodo = (typeof PERIODOS)[number][0];
const FILTROS: ('todos' | Status)[] = ['todos', 'pendente', 'confirmado', 'compareceu', 'cancelado', 'expirado'];
const PRESENCA: Record<string, string> = { perguntado: 'Aguardando resposta', sim: 'Presença confirmada' };

const chip = (on: boolean) => `min-h-[36px] rounded-full px-3 text-xs font-semibold ${on ? 'bg-ap-btn text-white' : 'bg-zinc-800 text-zinc-300'}`;

type Props = {
  lista: Agendamento[];
  selo: (x: Agendamento) => ReactNode;
  onAbrir: (x: Agendamento) => void;
  onRelatorio: (offset: number) => void;
  onBaixar: (offset: number) => void;
};

export default function AgendamentosDetalhado({ lista, selo, onAbrir, onRelatorio, onBaixar }: Props) {
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [status, setStatus] = useState<'todos' | Status>('todos');

  const itens = useMemo(() => {
    const hoje = new Date();
    let base = lista;
    if (periodo === 'semana') base = daSemana(lista, 0);
    else if (periodo === 'proxima') base = daSemana(lista, 1);
    else if (periodo === 'mes') base = lista.filter(x => { const d = new Date(x.inicio); return d.getMonth() === hoje.getMonth() && d.getFullYear() === hoje.getFullYear(); });
    const filtrado = status === 'todos' ? base : base.filter(x => x.status === status);
    const asc = [...filtrado].sort((a, b) => +new Date(a.inicio) - +new Date(b.inicio));
    return periodo === 'tudo' ? asc.reverse() : asc;
  }, [lista, periodo, status]);

  const dias = useMemo(() => {
    const mapa = new Map<string, Agendamento[]>();
    itens.forEach(x => { const k = new Date(x.inicio).toDateString(); mapa.set(k, [...(mapa.get(k) || []), x]); });
    return [...mapa.entries()];
  }, [itens]);

  const c = contar(itens);
  const aVir = c.pendente + c.confirmado;
  const offset = periodo === 'proxima' ? 1 : 0;
  const semana = intervaloSemana(offset);
  const ultimo = new Date(semana.fim); ultimo.setDate(semana.fim.getDate() - 1);
  const rotuloSemana = `${rotuloDia(semana.ini, false)} a ${rotuloDia(ultimo, false)}`;

  const tiles: [string, number, string][] = [
    ['Total', c.total, 'text-white'], ['A vir', aVir, 'text-sky-300'], ['Compareceram', c.compareceu, 'text-emerald-300'],
    ['Cancelados', c.cancelado, 'text-zinc-300'], ['Expirados', c.expirado, 'text-red-300'],
  ];

  return (
    <section aria-label="Agendamentos detalhados" className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Período">
        {PERIODOS.map(([k, nome]) => <button key={k} aria-pressed={periodo === k} className={chip(periodo === k)} onClick={() => setPeriodo(k)}>{nome}</button>)}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
        {FILTROS.map(f => <button key={f} aria-pressed={status === f} className={chip(status === f)} onClick={() => setStatus(f)}>{f === 'todos' ? 'Todos' : STATUS[f]}</button>)}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {tiles.map(([nome, v, cor]) => (
          <div key={nome} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-3">
            <p className={`text-2xl font-bold ${cor}`}>{v}</p>
            <p className="text-xs text-zinc-400">{nome}</p>
          </div>
        ))}
      </div>

      {(periodo === 'semana' || periodo === 'proxima') && (
        <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <p className="text-sm font-semibold">Relatório completo da semana ({rotuloSemana})</p>
          <p className="text-xs text-zinc-400">PDF com resumo, comparação, desempenho, clientes e agenda detalhada.</p>
          <div className="flex flex-wrap gap-2">
            <button className="min-h-[40px] rounded-full bg-emerald-500 px-4 text-sm font-semibold text-black" onClick={() => onRelatorio(offset)}>Enviar PDF no WhatsApp</button>
            <button className="min-h-[40px] rounded-full bg-zinc-800 px-4 text-sm font-semibold" onClick={() => onBaixar(offset)}>Baixar PDF</button>
          </div>
        </div>
      )}

      {!dias.length && <p className="text-sm text-zinc-500">Nenhum agendamento neste filtro.</p>}
      {dias.map(([chave, doDia]) => (
        <div key={chave} className="space-y-2">
          <h3 className="sticky top-0 z-10 bg-black/80 py-1 text-sm font-semibold capitalize text-zinc-300 backdrop-blur">
            {rotuloDia(new Date(doDia[0].inicio))} <span className="font-normal text-zinc-500">· {doDia.length}</span>
          </h3>
          {doDia.map(x => {
            const zap = buildWhatsappUrl(normalizeWhatsappNumber(x.telefone), `Olá, ${x.nome}!`);
            return (
              <article key={x.id} className={`grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:grid-cols-[84px_minmax(0,1fr)_auto] ${ativo(x) ? '' : 'opacity-70'}`}>
                <div className="text-sm"><p className="text-lg font-bold">{horaDe(x.inicio)}</p><p className="text-xs text-zinc-500">até {horaDe(x.fim)}</p></div>
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold">{x.nome}{!x.visto && <span className="ml-2 text-xs text-emerald-400">Novo</span>}</p>
                  <p className="text-sm text-zinc-300">{x.servicos}{x.profissional && <span className="text-zinc-500"> · com {x.profissional}</span>}</p>
                  <p className="text-sm"><a className="text-sky-300 underline-offset-2 hover:underline" href={zap} target="_blank" rel="noopener noreferrer">{x.telefone}</a>
                    {x.presenca && PRESENCA[x.presenca] && <span className="ml-2 text-xs text-amber-300">{PRESENCA[x.presenca]}</span>}</p>
                  {x.obs && <p className="text-sm text-zinc-400">📝 {x.obs}</p>}
                </div>
                <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                  {selo(x)}
                  <button className="min-h-[36px] rounded-full bg-zinc-800 px-3 text-xs font-semibold" onClick={() => onAbrir(x)}>Gerenciar</button>
                </div>
              </article>
            );
          })}
        </div>
      ))}
    </section>
  );
}
