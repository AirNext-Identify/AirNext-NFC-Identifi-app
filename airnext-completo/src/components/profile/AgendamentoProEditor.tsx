import { useState } from 'react';
import { CalendarCheck, Copy, Plus, Trash2, X } from 'lucide-react';
import {
  AgendaConfig, DiaHorario, AGENDA_MODELOS, ANTECEDENCIAS, DIAS_SEMANA, DURACOES, INTERVALOS, JANELAS,
  modeloDoRamo, modeloAgenda, termosDaAgenda, TITULOS_PADRAO, CATEGORIA_PERSONALIZADA, newProfissional, newServico, fmtDuracao, parseYmd,
} from '../../lib/agendamentoPro';
import { parsePrecoInput, pickWhatsapp } from '../../lib/catalogoPro';

type Props = {
  config: AgendaConfig;
  onChange: (c: AgendaConfig) => void;
  /** Id do ramo do negócio (barbearia, salao, clinica-medica…) — destaca o modelo certo. */
  segmentId?: string;
  /** Melhor número do perfil (WhatsApp, telefone ou do cartão de contato), se houver. */
  perfilWhatsapp?: string;
};

const input = 'w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40';
const lbl = 'text-[10.5px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 block';
const chip = (on: boolean) =>
  `min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-all ${on ? 'border-neon-500 bg-neon-600 text-white shadow-sm shadow-neon-600/25' : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/30 hover:text-white'}`;

function Switch({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${value ? 'bg-neon-600' : 'bg-zinc-700/70'}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full shadow transition-transform ${value ? 'translate-x-6 bg-white' : 'translate-x-1 bg-white'}`} />
    </button>
  );
}

export default function AgendamentoProEditor({ config: cfg, onChange, segmentId, perfilWhatsapp = '' }: Props) {
  const [novaFolga, setNovaFolga] = useState('');
  const set = (p: Partial<AgendaConfig>) => onChange({ ...cfg, ...p });
  const sugerido = modeloDoRamo(segmentId);

  const patchServ = (id: string, p: Partial<AgendaConfig['servicos'][number]>) =>
    set({ servicos: cfg.servicos.map(s => (s.id === id ? { ...s, ...p } : s)) });
  const patchDia = (i: number, p: Partial<DiaHorario>) =>
    set({ horarios: cfg.horarios.map((h, k) => (k === i ? { ...h, ...p } : h)) });

  const semWhatsapp = !pickWhatsapp(cfg.whatsapp, perfilWhatsapp);
  const atual = cfg.categoria || sugerido || '';
  const modeloAtual = modeloAgenda(atual);
  const termos = termosDaAgenda({ ...cfg, categoria: atual });

  // Escolher a categoria: ajusta título e nomes padrão e, se ainda não há serviços, já sugere alguns.
  const escolherCategoria = (id: string) => {
    const m = modeloAgenda(id);
    if (!m) return;
    const vazio = !cfg.servicos.some(s => s.nome.trim());
    set({
      categoria: id,
      servicos: vazio ? m.servicos.map(sv => ({ ...newServico(), ...sv })) : cfg.servicos,
      titulo: !cfg.titulo.trim() || TITULOS_PADRAO.includes(cfg.titulo) ? m.titulo : cfg.titulo,
    });
  };

  const faltamSugeridos = (modeloAtual?.servicos || []).filter(sv => !cfg.servicos.some(x => x.nome.trim().toLowerCase() === sv.nome.toLowerCase()));
  const addSugeridos = () => {
    if (!modeloAtual) return;
    set({ servicos: [...cfg.servicos.filter(x => x.nome.trim()), ...faltamSugeridos.map(sv => ({ ...newServico(), ...sv }))] });
  };

  const copiarSegunda = () => {
    const base = cfg.horarios[1];
    set({ horarios: cfg.horarios.map((h, i) => (i >= 2 && i <= 5 ? { ...base } : h)) });
  };

  const addFolga = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(novaFolga) || cfg.folgas.includes(novaFolga)) return;
    set({ folgas: [...cfg.folgas, novaFolga].sort() });
    setNovaFolga('');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-zinc-300"><CalendarCheck className="h-4 w-4" /></div>
        <p className="text-[11px] leading-relaxed text-zinc-500">
          O cliente escolhe serviço, dia e horário. O sistema mostra só os horários que cabem no tempo do serviço, respeitando seu expediente, pausa e antecedência. O pedido segue para o seu WhatsApp, onde você confirma.
        </p>
      </div>

      {semWhatsapp && (
        <div className="space-y-2 rounded-xl border border-orange-500/30 bg-orange-500/10 p-3" role="alert">
          <p className="text-xs font-bold text-orange-300">Falta um WhatsApp para receber os agendamentos</p>
          <p className="text-[11px] leading-relaxed text-orange-200/80">
            Sem um número com DDD, o cliente vê “Agendamento online indisponível”. Informe abaixo (ex.: 47 99999-9999) ou preencha o WhatsApp do perfil.
          </p>
          <input className={input} inputMode="tel" maxLength={30} value={cfg.whatsapp} onChange={e => set({ whatsapp: e.target.value })} placeholder="WhatsApp com DDD" aria-label="WhatsApp que recebe os agendamentos" />
        </div>
      )}

      <div>
        <span className={lbl}>Categoria do seu negócio</span>
        <div className="flex flex-wrap gap-2">
          {AGENDA_MODELOS.map(m => (
            <button key={m.id} type="button" onClick={() => escolherCategoria(m.id)} className={chip(atual === m.id)} aria-pressed={atual === m.id}>
              {m.label}{!cfg.categoria && sugerido === m.id ? ' · sugerido' : ''}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">
          {atual === CATEGORIA_PERSONALIZADA
            ? 'Personalizada: você monta tudo do seu jeito. Adicione seus serviços abaixo e ajuste os nomes em "Personalizar textos".'
            : 'Ao escolher, o título e os nomes se ajustam à categoria e já sugerimos alguns serviços. Tudo pode ser editado.'}
        </p>
        {faltamSugeridos.length > 0 && cfg.servicos.some(x => x.nome.trim()) && (
          <button type="button" onClick={addSugeridos} className="mt-2 flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-[11px] font-bold text-zinc-300 hover:bg-white/5">
            <Plus className="h-3.5 w-3.5" /> Adicionar serviços sugeridos ({faltamSugeridos.length})
          </button>
        )}
      </div>

      <div>
        <label className={lbl} htmlFor="ag-titulo">Título da seção</label>
        <input id="ag-titulo" className={input} maxLength={40} value={cfg.titulo} onChange={e => set({ titulo: e.target.value })} placeholder="Agende seu horário" />
      </div>

      {/* serviços */}
      <div className="space-y-2">
        <span className={lbl}>{termos.servico === 'Serviço' ? 'Serviços' : `Opções de ${termos.servico.toLowerCase()}`}</span>
        {cfg.servicos.map(s => (
          <div key={s.id} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <input className={input} placeholder="Ex.: Corte masculino" maxLength={60} value={s.nome} onChange={e => patchServ(s.id, { nome: e.target.value })} aria-label="Nome do serviço" />
            <div className="flex items-center gap-2">
              <select className={`${input} !w-auto flex-1`} value={s.duracao} onChange={e => patchServ(s.id, { duracao: Number(e.target.value) })} aria-label="Duração">
                {[...new Set([...DURACOES, s.duracao])].sort((a, b) => a - b).map(d => <option key={d} value={d} className="bg-zinc-900">{fmtDuracao(d)}</option>)}
              </select>
              <input className={`${input} !w-28 shrink-0`} inputMode="decimal" placeholder="Preço" aria-label="Preço"
                key={`${s.id}-${s.preco ?? ''}`} defaultValue={s.preco ?? ''} onBlur={e => patchServ(s.id, { preco: parsePrecoInput(e.target.value) })} />
              <button type="button" aria-label="Remover serviço" onClick={() => set({ servicos: cfg.servicos.filter(x => x.id !== s.id) })}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => set({ servicos: [...cfg.servicos, newServico()] })}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-neon-600 hover:bg-neon-500 text-sm font-semibold text-white shadow-sm shadow-neon-600/25">
          <Plus className="h-4 w-4" /> Adicionar serviço
        </button>
      </div>

      {/* profissionais */}
      <div className="space-y-2">
        <div>
          <span className={lbl}>{termos.profissional} (opcional)</span>
          <p className="-mt-1 text-[11px] text-zinc-500">Se cadastrar, o cliente pode escolher com quem quer ser atendido.</p>
        </div>
        {cfg.profissionais.map(p => (
          <div key={p.id} className="flex items-center gap-2">
            <input className={input} placeholder="Nome do profissional" maxLength={40} value={p.nome}
              onChange={e => set({ profissionais: cfg.profissionais.map(x => (x.id === p.id ? { ...x, nome: e.target.value } : x)) })} />
            <button type="button" aria-label="Remover profissional" onClick={() => set({ profissionais: cfg.profissionais.filter(x => x.id !== p.id) })}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => set({ profissionais: [...cfg.profissionais, newProfissional()] })}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 text-xs font-semibold text-zinc-300 hover:bg-white/5">
          <Plus className="h-4 w-4" /> Adicionar à lista
        </button>
      </div>

      {/* horários */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className={`${lbl} !mb-0`}>Horário de atendimento</span>
          <button type="button" onClick={copiarSegunda} className="flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-[11px] font-bold text-zinc-300 hover:bg-white/5">
            <Copy className="h-3.5 w-3.5" /> Copiar segunda → terça a sexta
          </button>
        </div>
        {cfg.horarios.map((h, i) => (
          <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-white">{DIAS_SEMANA[i]}</span>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-zinc-500">{h.aberto ? 'Aberto' : 'Fechado'}</span>
                <Switch value={h.aberto} onChange={v => patchDia(i, { aberto: v })} label={`${DIAS_SEMANA[i]} aberto`} />
              </div>
            </div>
            {h.aberto && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div><label className={lbl}>Abre</label><input type="time" className={input} value={h.abre} onChange={e => e.target.value && patchDia(i, { abre: e.target.value })} /></div>
                <div><label className={lbl}>Fecha</label><input type="time" className={input} value={h.fecha} onChange={e => e.target.value && patchDia(i, { fecha: e.target.value })} /></div>
                <div><label className={lbl}>Pausa de</label><input type="time" className={input} value={h.pausaDe} onChange={e => patchDia(i, { pausaDe: e.target.value })} /></div>
                <div><label className={lbl}>Pausa até</label><input type="time" className={input} value={h.pausaAte} onChange={e => patchDia(i, { pausaAte: e.target.value })} /></div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* regras */}
      <div className="space-y-4">
        <div>
          <span className={lbl}>Intervalo entre horários</span>
          <div className="flex flex-wrap gap-2">{INTERVALOS.map(v => <button key={v} type="button" onClick={() => set({ intervalo: v })} className={chip(cfg.intervalo === v)}>{v} min</button>)}</div>
        </div>
        <div>
          <span className={lbl}>Antecedência mínima</span>
          <div className="flex flex-wrap gap-2">{ANTECEDENCIAS.map(a => <button key={a.v} type="button" onClick={() => set({ antecedencia: a.v })} className={chip(cfg.antecedencia === a.v)}>{a.label}</button>)}</div>
        </div>
        <div>
          <span className={lbl}>Quanto tempo à frente o cliente pode marcar</span>
          <div className="flex flex-wrap gap-2">{JANELAS.map(v => <button key={v} type="button" onClick={() => set({ diasAFrente: v })} className={chip(cfg.diasAFrente === v)}>{v} dias</button>)}</div>
        </div>
      </div>

      {/* folgas */}
      <div className="space-y-2">
        <div>
          <span className={lbl}>Folgas e feriados</span>
          <p className="-mt-1 text-[11px] text-zinc-500">Dias em que não haverá atendimento.</p>
        </div>
        <div className="flex gap-2">
          <input type="date" className={input} value={novaFolga} onChange={e => setNovaFolga(e.target.value)} aria-label="Data da folga" />
          <button type="button" onClick={addFolga} disabled={!novaFolga} className="min-h-[44px] shrink-0 rounded-lg bg-neon-600 px-5 text-xs font-bold text-white hover:bg-neon-500 disabled:opacity-40">Adicionar</button>
        </div>
        {cfg.folgas.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {cfg.folgas.map(f => (
              <span key={f} className="flex min-h-[40px] items-center gap-1 rounded-full bg-white/10 pl-3 pr-1 text-xs font-semibold text-white">
                {parseYmd(f).toLocaleDateString('pt-BR')}
                <button type="button" aria-label={`Remover folga ${f}`} onClick={() => set({ folgas: cfg.folgas.filter(x => x !== f) })} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10"><X className="h-3.5 w-3.5" /></button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* personalização dos textos */}
      <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
        <div>
          <span className={lbl}>Personalizar textos</span>
          <p className="-mt-1 text-[11px] text-zinc-500">Deixe vazio para usar o padrão da categoria.</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={lbl} htmlFor="ag-termo-serv">O que é agendado</label>
            <input id="ag-termo-serv" className={input} maxLength={24} value={cfg.termoServico} onChange={e => set({ termoServico: e.target.value })} placeholder={termos.servico} />
          </div>
          <div>
            <label className={lbl} htmlFor="ag-termo-prof">Quem atende</label>
            <input id="ag-termo-prof" className={input} maxLength={24} value={cfg.termoProfissional} onChange={e => set({ termoProfissional: e.target.value })} placeholder={termos.profissional} />
          </div>
        </div>
        <div>
          <label className={lbl} htmlFor="ag-desc">Frase abaixo do título</label>
          <input id="ag-desc" className={input} maxLength={140} value={cfg.descricao} onChange={e => set({ descricao: e.target.value })} placeholder={termos.descricao} />
        </div>
        <div>
          <label className={lbl} htmlFor="ag-botao">Texto do botão final</label>
          <input id="ag-botao" className={input} maxLength={40} value={cfg.textoBotao} onChange={e => set({ textoBotao: e.target.value })} placeholder={termos.botao} />
        </div>
      </div>

      <div>
        <label className={lbl} htmlFor="ag-aviso">Aviso para o cliente (opcional)</label>
        <input id="ag-aviso" className={input} maxLength={160} value={cfg.aviso} onChange={e => set({ aviso: e.target.value })} placeholder="Ex.: Tolerância de 10 min de atraso" />
      </div>
      <div>
        <label className={lbl} htmlFor="ag-wpp">WhatsApp que recebe os agendamentos (opcional)</label>
        <input id="ag-wpp" className={input} inputMode="tel" maxLength={30} value={cfg.whatsapp} onChange={e => set({ whatsapp: e.target.value })} placeholder="Vazio = usa o WhatsApp do perfil" />
      </div>
    </div>
  );
}
