import { useState } from 'react';
import { diasDaJanela, ymd, type AgendaConfig } from '../lib/agendamentoPro';
import { ativo, horariosLivres, type Agendamento } from '../lib/agendamentos';

export default function CalendarioLivre({ cfg, lista, diaInicial = '' }: { cfg: AgendaConfig; lista: Agendamento[]; diaInicial?: string }) {
  const now = new Date();
  const [servico, setServico] = useState(0);
  const [mes, setMes] = useState(() => diaInicial ? Math.max(0, (Number(diaInicial.slice(0, 4)) - now.getFullYear()) * 12 + Number(diaInicial.slice(5, 7)) - 1 - now.getMonth()) : 0);
  const [dia, setDia] = useState(diaInicial);
  const [hora, setHora] = useState('');
  const [copiado, setCopiado] = useState(false);

  const duracao = cfg.servicos[servico]?.duracao || 30;
  const ocupados = lista.filter(a => ativo(a) || a.status === 'compareceu');
  const janela = diasDaJanela(cfg, now);
  const livres = new Map(janela.map(d => [ymd(d), horariosLivres(cfg, duracao, d, ocupados, '', now)]));
  const primeiro = new Date(now.getFullYear(), now.getMonth() + mes, 1);
  const total = new Date(primeiro.getFullYear(), primeiro.getMonth() + 1, 0).getDate();
  const fim = janela[janela.length - 1] || now;
  const meses = (fim.getFullYear() - now.getFullYear()) * 12 + fim.getMonth() - now.getMonth();
  const escolhido = dia && livres.get(dia)?.length ? dia : [...livres].find(([, h]) => h.length)?.[0] || '';
  const horas = livres.get(escolhido) || [];
  const marcada = horas.includes(hora) ? hora : '';
  const dataBr = escolhido.split('-').reverse().slice(0, 2).join('/');
  const convite = `Tenho horário livre em ${dataBr} às ${marcada}. Quer marcar?`;
  const chip = 'min-h-[36px] rounded-lg text-xs font-semibold';

  return (
    <div className="mt-2 space-y-2">
      <select aria-label="Serviço" className="h-9 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 text-xs" value={servico} onChange={e => setServico(Number(e.target.value))}>
        {cfg.servicos.map((s, i) => <option key={i} value={i}>{s.nome} ({s.duracao} min)</option>)}
      </select>
      <div className="flex items-center justify-between">
        <button className={`${chip} w-9 bg-zinc-900 disabled:opacity-30`} aria-label="Mês anterior" disabled={mes <= 0} onClick={() => setMes(mes - 1)}>‹</button>
        <strong className="capitalize">{primeiro.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</strong>
        <button className={`${chip} w-9 bg-zinc-900 disabled:opacity-30`} aria-label="Próximo mês" disabled={mes >= meses} onClick={() => setMes(mes + 1)}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((n, i) => <span key={i} className="text-[11px] text-zinc-500">{n}</span>)}
        {Array.from({ length: primeiro.getDay() }, (_, i) => <span key={`v${i}`} />)}
        {Array.from({ length: total }, (_, i) => {
          const k = ymd(new Date(primeiro.getFullYear(), primeiro.getMonth(), i + 1, 12));
          const n = livres.get(k)?.length || 0;
          return (
            <button key={k} disabled={!n} onClick={() => { setDia(k); setHora(''); }} aria-pressed={k === escolhido}
              aria-label={`Dia ${i + 1}: ${n ? `${n} horários livres` : 'indisponível'}`}
              className={`${chip} ${k === escolhido ? 'bg-ap-btn text-white' : n ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/10 text-red-400 line-through opacity-60'}`}>{i + 1}</button>
          );
        })}
      </div>
      <p className="text-[11px] text-zinc-500">Verde: tem vaga. Riscado: indisponível.</p>
      {!escolhido && <p>Não há horário livre para esse serviço no período da agenda.</p>}
      {escolhido && <p className="font-semibold">{dataBr}: {horas.length} horário(s) livre(s)</p>}
      <div className="grid grid-cols-4 gap-1">
        {horas.map(h => <button key={h} aria-pressed={h === marcada} className={`${chip} ${h === marcada ? 'bg-ap-btn text-white' : 'border border-zinc-700 bg-zinc-900'}`} onClick={() => { setHora(h); setCopiado(false); }}>{h}</button>)}
      </div>
      {marcada && (
        <div className="grid grid-cols-2 gap-1">
          <button className={`${chip} bg-ap-btn text-white`} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(convite)}`, '_blank', 'noopener,noreferrer')}>Oferecer no WhatsApp</button>
          <button className={`${chip} border border-zinc-700 bg-zinc-900`} onClick={() => void navigator.clipboard.writeText(convite).then(() => setCopiado(true))}>{copiado ? 'Copiado' : 'Copiar convite'}</button>
        </div>
      )}
    </div>
  );
}
