import { useState, type ReactNode } from 'react';
import { CalendarCheck, CalendarOff, CheckCircle2, ChevronDown, Circle, Clock, Copy, MessageCircle, Plus, SlidersHorizontal, Trash2, Type, UserRound, Scissors, X } from 'lucide-react';
import {
  AgendaConfig, DiaHorario, AGENDA_MODELOS, ANTECEDENCIAS, DIAS_SEMANA, DIAS_CURTOS, DURACOES, INTERVALOS, JANELAS,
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

/* 16px no mobile evita o zoom automático do iOS; min-w-0 impede o campo de estourar o grid. */
const input = 'block w-full min-w-0 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40 focus:ring-2 focus:ring-white/10';
const lbl = 'mb-1.5 block text-xs font-semibold text-zinc-400';
const hint = 'text-xs leading-relaxed text-zinc-500';
const chip = (on: boolean) =>
  `min-h-[44px] rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 ${on ? 'border-neon-500 bg-neon-600 text-white' : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/30 hover:text-white'}`;
const ghostBtn = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 text-sm font-semibold text-zinc-200 transition-colors hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500';
const dangerIcon = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-red-400 transition-colors hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400';

/** Interruptor: trilho flex com folga interna, o botão nunca sai do trilho (antes usava translate absoluto). */
function Switch({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}
      className={`inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent ${value ? 'bg-neon-600' : 'bg-zinc-700'}`}>
      <span aria-hidden className={`block h-6 w-6 rounded-full bg-[#ffffff] shadow-md transition-transform duration-200 ${value ? 'translate-x-6' : 'translate-x-0'}`} />
    </button>
  );
}

type SecId = 'negocio' | 'servicos' | 'equipe' | 'horarios' | 'regras' | 'textos';

function Section({ id, open, onToggle, icon, title, summary, status, children }: {
  id: SecId; open: boolean; onToggle: (id: SecId) => void; icon: ReactNode; title: string; summary: string; status?: 'ok' | 'pendente'; children: ReactNode;
}) {
  return (
    <section id={`ag-${id}`} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
      <button type="button" onClick={() => onToggle(id)} aria-expanded={open} aria-controls={`ag-${id}-body`}
        className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neon-500">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-zinc-200">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-white">{title}</span>
          <span className="mt-0.5 block truncate text-xs text-zinc-500">{summary}</span>
        </span>
        {status === 'pendente' && <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-400">Falta</span>}
        {status === 'ok' && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-label="Completo" />}
        <ChevronDown className={`h-5 w-5 shrink-0 text-zinc-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div id={`ag-${id}-body`} className="space-y-5 border-t border-white/10 p-4">{children}</div>}
    </section>
  );
}

/** Ordem de exibição: segunda a domingo (os dados continuam 0 = domingo). */
const ORDEM_DIAS = [1, 2, 3, 4, 5, 6, 0];

export default function AgendamentoProEditor({ config: cfg, onChange, segmentId, perfilWhatsapp = '' }: Props) {
  const [novaFolga, setNovaFolga] = useState('');
  const [aberta, setAberta] = useState<SecId | null>('servicos');
  const toggle = (id: SecId) => setAberta(a => (a === id ? null : id));
  const irPara = (id: SecId) => {
    setAberta(id);
    requestAnimationFrame(() => document.getElementById(`ag-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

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

  const servicosOk = cfg.servicos.filter(s => s.nome.trim());
  const diasAbertos = cfg.horarios.filter(h => h.aberto);
  const okWhats = !semWhatsapp;
  const okServ = servicosOk.length > 0;
  const okDias = diasAbertos.length > 0;
  const pronto = okWhats && okServ && okDias;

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

  const duplicarServ = (id: string) => {
    const i = cfg.servicos.findIndex(s => s.id === id);
    if (i < 0) return;
    const copia = { ...cfg.servicos[i], id: newServico().id };
    set({ servicos: [...cfg.servicos.slice(0, i + 1), copia, ...cfg.servicos.slice(i + 1)] });
  };

  /** Usa o expediente da segunda para os outros dias úteis (terça a sexta). */
  const copiarSegunda = () => {
    const base = cfg.horarios[1];
    set({ horarios: cfg.horarios.map((h, i) => (i >= 2 && i <= 5 ? { ...base } : h)) });
  };
  /** Usa o primeiro dia aberto como modelo para todos os dias abertos. */
  const igualarAbertos = () => {
    const base = cfg.horarios.find(h => h.aberto);
    if (!base) return;
    set({ horarios: cfg.horarios.map(h => (h.aberto ? { ...base } : h)) });
  };

  const addFolga = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(novaFolga) || cfg.folgas.includes(novaFolga)) return;
    set({ folgas: [...cfg.folgas, novaFolga].sort() });
    setNovaFolga('');
  };

  const resumoHorario = () => {
    if (!diasAbertos.length) return 'Nenhum dia aberto';
    const dias = ORDEM_DIAS.filter(i => cfg.horarios[i].aberto).map(i => DIAS_CURTOS[i]);
    const h = cfg.horarios.find(x => x.aberto)!;
    return `${dias.length === 7 ? 'Todos os dias' : dias.join(', ')} · ${h.abre}–${h.fecha}`;
  };

  const passos: { id: SecId; label: string; ok: boolean }[] = [
    { id: 'servicos', label: termos.servico === 'Serviço' ? 'Serviços' : termos.servico, ok: okServ },
    { id: 'horarios', label: 'Horários', ok: okDias },
    { id: 'negocio', label: 'WhatsApp', ok: okWhats },
  ];

  return (
    <div className="space-y-4">
      {/* topo: o que o cliente vê + checklist */}
      <div className={`rounded-2xl border p-4 ${pronto ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-white/10 bg-white/[0.03]'}`}>
        <div className="flex items-start gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${pronto ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/[0.07] text-zinc-200'}`}><CalendarCheck className="h-5 w-5" /></span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white">{pronto ? 'Agendamento pronto para receber pedidos' : 'Monte sua agenda em 3 passos'}</p>
            <p className={`mt-1 ${hint}`}>O cliente escolhe serviço, dia e horário e o pedido chega no seu WhatsApp para você confirmar.</p>
          </div>
        </div>
        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {passos.map(p => (
            <li key={p.id}>
              <button type="button" onClick={() => irPara(p.id)}
                className="flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-left text-sm font-semibold text-zinc-200 transition-colors hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500">
                {p.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" /> : <Circle className="h-4 w-4 shrink-0 text-zinc-500" />}
                <span className="truncate">{p.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {semWhatsapp && (
        <div className="space-y-2 rounded-2xl border border-red-500/30 bg-red-500/10 p-4" role="alert">
          <p className="text-sm font-bold text-red-300">Falta um WhatsApp para receber os agendamentos</p>
          <p className="text-xs leading-relaxed text-red-200">Sem um número com DDD, o cliente vê “Agendamento online indisponível”. Informe abaixo (ex.: 47 99999-9999) ou preencha o WhatsApp do perfil.</p>
          <input className={input} inputMode="tel" maxLength={30} value={cfg.whatsapp} onChange={e => set({ whatsapp: e.target.value })} placeholder="WhatsApp com DDD" aria-label="WhatsApp que recebe os agendamentos" />
        </div>
      )}

      {/* 1. negócio */}
      <Section id="negocio" open={aberta === 'negocio'} onToggle={toggle} icon={<MessageCircle className="h-5 w-5" />} title="Negócio e contato"
        summary={`${modeloAtual?.label || 'Escolha a categoria'} · ${okWhats ? 'WhatsApp ok' : 'sem WhatsApp'}`} status={okWhats ? 'ok' : 'pendente'}>
        <div>
          <span className={lbl}>Categoria do seu negócio</span>
          <div className="flex flex-wrap gap-2">
            {AGENDA_MODELOS.map(m => (
              <button key={m.id} type="button" onClick={() => escolherCategoria(m.id)} className={chip(atual === m.id)} aria-pressed={atual === m.id}>
                {m.label}{!cfg.categoria && sugerido === m.id ? ' · sugerido' : ''}
              </button>
            ))}
          </div>
          <p className={`mt-2 ${hint}`}>
            {atual === CATEGORIA_PERSONALIZADA
              ? 'Personalizada: você monta tudo do seu jeito. Adicione seus serviços e ajuste os nomes em “Textos da página”.'
              : 'Ao escolher, o título e os nomes se ajustam e já sugerimos alguns serviços. Tudo pode ser editado.'}
          </p>
        </div>
        <div>
          <label className={lbl} htmlFor="ag-titulo">Título da seção</label>
          <input id="ag-titulo" className={input} maxLength={40} value={cfg.titulo} onChange={e => set({ titulo: e.target.value })} placeholder="Agende seu horário" />
        </div>
        <div>
          <label className={lbl} htmlFor="ag-wpp">WhatsApp que recebe os agendamentos</label>
          <input id="ag-wpp" className={input} inputMode="tel" maxLength={30} value={cfg.whatsapp} onChange={e => set({ whatsapp: e.target.value })} placeholder="Vazio = usa o WhatsApp do perfil" />
        </div>
        <div>
          <label className={lbl} htmlFor="ag-aviso">Aviso para o cliente (opcional)</label>
          <input id="ag-aviso" className={input} maxLength={160} value={cfg.aviso} onChange={e => set({ aviso: e.target.value })} placeholder="Ex.: Tolerância de 10 min de atraso" />
        </div>
      </Section>

      {/* 2. serviços */}
      <Section id="servicos" open={aberta === 'servicos'} onToggle={toggle} icon={<Scissors className="h-5 w-5" />}
        title={termos.servico === 'Serviço' ? 'Serviços' : `Opções de ${termos.servico.toLowerCase()}`}
        summary={okServ ? `${servicosOk.length} cadastrado${servicosOk.length > 1 ? 's' : ''}` : 'Nenhum ainda'} status={okServ ? 'ok' : 'pendente'}>
        {faltamSugeridos.length > 0 && cfg.servicos.some(x => x.nome.trim()) && (
          <button type="button" onClick={addSugeridos} className={`${ghostBtn} w-full`}><Plus className="h-4 w-4" /> Adicionar sugeridos ({faltamSugeridos.length})</button>
        )}
        <ul className="space-y-3">
          {cfg.servicos.map((s, idx) => (
            <li key={s.id} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-zinc-500">{termos.servico} {idx + 1}</span>
                <div className="flex items-center">
                  <button type="button" aria-label="Duplicar" onClick={() => duplicarServ(s.id)} className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500"><Copy className="h-4 w-4" /></button>
                  <button type="button" aria-label="Remover" onClick={() => set({ servicos: cfg.servicos.filter(x => x.id !== s.id) })} className={dangerIcon}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <div>
                <label className={lbl}>Nome</label>
                <input className={input} placeholder="Ex.: Corte masculino" maxLength={60} value={s.nome} onChange={e => patchServ(s.id, { nome: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className={lbl}>Duração</label>
                  <select className={input} value={s.duracao} onChange={e => patchServ(s.id, { duracao: Number(e.target.value) })}>
                    {[...new Set([...DURACOES, s.duracao])].sort((a, b) => a - b).map(d => <option key={d} value={d} className="bg-zinc-900">{fmtDuracao(d)}</option>)}
                  </select>
                </div>
                <div className="min-w-0">
                  <label className={lbl}>Preço (R$)</label>
                  <input className={input} inputMode="decimal" placeholder="Opcional" key={`${s.id}-${s.preco ?? ''}`} defaultValue={s.preco ?? ''} onBlur={e => patchServ(s.id, { preco: parsePrecoInput(e.target.value) })} />
                </div>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => set({ servicos: [...cfg.servicos, newServico()] })}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-neon-600 text-sm font-semibold text-white transition-colors hover:bg-neon-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent">
          <Plus className="h-4 w-4" /> Adicionar {termos.servico.toLowerCase()}
        </button>
      </Section>

      {/* 3. equipe */}
      <Section id="equipe" open={aberta === 'equipe'} onToggle={toggle} icon={<UserRound className="h-5 w-5" />} title={`${termos.profissional} (opcional)`}
        summary={cfg.profissionais.length ? `${cfg.profissionais.length} cadastrado${cfg.profissionais.length > 1 ? 's' : ''}` : 'Cliente não escolhe com quem'}>
        <p className={hint}>Se cadastrar, o cliente pode escolher com quem quer ser atendido. Deixe vazio se atende sozinho.</p>
        <ul className="space-y-2">
          {cfg.profissionais.map(p => (
            <li key={p.id} className="flex items-center gap-2">
              <input className={input} placeholder="Nome" aria-label="Nome" maxLength={40} value={p.nome}
                onChange={e => set({ profissionais: cfg.profissionais.map(x => (x.id === p.id ? { ...x, nome: e.target.value } : x)) })} />
              <button type="button" aria-label="Remover" onClick={() => set({ profissionais: cfg.profissionais.filter(x => x.id !== p.id) })} className={dangerIcon}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => set({ profissionais: [...cfg.profissionais, newProfissional()] })} className={`${ghostBtn} w-full border-dashed`}>
          <Plus className="h-4 w-4" /> Adicionar à lista
        </button>
      </Section>

      {/* 4. horários */}
      <Section id="horarios" open={aberta === 'horarios'} onToggle={toggle} icon={<Clock className="h-5 w-5" />} title="Horário de atendimento"
        summary={resumoHorario()} status={okDias ? 'ok' : 'pendente'}>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button type="button" onClick={copiarSegunda} className={ghostBtn}><Copy className="h-4 w-4 shrink-0" /> <span className="truncate">Segunda → terça a sexta</span></button>
          <button type="button" onClick={igualarAbertos} className={ghostBtn}><Copy className="h-4 w-4 shrink-0" /> <span className="truncate">Mesmo horário nos abertos</span></button>
        </div>
        <ul className="space-y-3">
          {ORDEM_DIAS.map(i => {
            const h = cfg.horarios[i];
            return (
              <li key={i} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{DIAS_SEMANA[i]}</p>
                    <p className="text-xs text-zinc-500">{h.aberto ? `${h.abre}–${h.fecha}` : 'Fechado'}</p>
                  </div>
                  <Switch value={h.aberto} onChange={v => patchDia(i, { aberto: v })} label={`${DIAS_SEMANA[i]} aberto`} />
                </div>
                {h.aberto && (
                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
                    <div className="min-w-0"><label className={lbl}>Abre</label><input type="time" className={input} value={h.abre} onChange={e => e.target.value && patchDia(i, { abre: e.target.value })} /></div>
                    <div className="min-w-0"><label className={lbl}>Fecha</label><input type="time" className={input} value={h.fecha} onChange={e => e.target.value && patchDia(i, { fecha: e.target.value })} /></div>
                    <div className="min-w-0"><label className={lbl}>Pausa de</label><input type="time" className={input} value={h.pausaDe} onChange={e => patchDia(i, { pausaDe: e.target.value })} /></div>
                    <div className="min-w-0"><label className={lbl}>Pausa até</label><input type="time" className={input} value={h.pausaAte} onChange={e => patchDia(i, { pausaAte: e.target.value })} /></div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="space-y-2 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2"><CalendarOff className="h-4 w-4 text-zinc-400" /><span className="text-sm font-bold text-white">Folgas e feriados</span></div>
          <p className={hint}>Dias em que não haverá atendimento.</p>
          <div className="flex items-center gap-2">
            <input type="date" className={input} value={novaFolga} onChange={e => setNovaFolga(e.target.value)} aria-label="Data da folga" />
            <button type="button" onClick={addFolga} disabled={!novaFolga}
              className="min-h-[48px] shrink-0 rounded-xl bg-neon-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-neon-500 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500">Adicionar</button>
          </div>
          {cfg.folgas.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {cfg.folgas.map(f => (
                <span key={f} className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-white/10 pl-3.5 pr-1 text-sm font-semibold text-white">
                  {parseYmd(f).toLocaleDateString('pt-BR')}
                  <button type="button" aria-label={`Remover folga ${f}`} onClick={() => set({ folgas: cfg.folgas.filter(x => x !== f) })}
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500"><X className="h-3.5 w-3.5" /></button>
                </span>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* 5. regras */}
      <Section id="regras" open={aberta === 'regras'} onToggle={toggle} icon={<SlidersHorizontal className="h-5 w-5" />} title="Regras de marcação"
        summary={`A cada ${cfg.intervalo} min · até ${cfg.diasAFrente} dias à frente`}>
        <div>
          <span className={lbl}>Intervalo entre horários</span>
          <div className="flex flex-wrap gap-2">{INTERVALOS.map(v => <button key={v} type="button" aria-pressed={cfg.intervalo === v} onClick={() => set({ intervalo: v })} className={chip(cfg.intervalo === v)}>{v} min</button>)}</div>
        </div>
        <div>
          <span className={lbl}>Antecedência mínima</span>
          <div className="flex flex-wrap gap-2">{ANTECEDENCIAS.map(a => <button key={a.v} type="button" aria-pressed={cfg.antecedencia === a.v} onClick={() => set({ antecedencia: a.v })} className={chip(cfg.antecedencia === a.v)}>{a.label}</button>)}</div>
        </div>
        <div>
          <span className={lbl}>Até quando o cliente pode marcar</span>
          <div className="flex flex-wrap gap-2">{JANELAS.map(v => <button key={v} type="button" aria-pressed={cfg.diasAFrente === v} onClick={() => set({ diasAFrente: v })} className={chip(cfg.diasAFrente === v)}>{v} dias</button>)}</div>
        </div>
      </Section>

      {/* 6. textos */}
      <Section id="textos" open={aberta === 'textos'} onToggle={toggle} icon={<Type className="h-5 w-5" />} title="Textos da página" summary="Nomes e frases que o cliente lê">
        <p className={hint}>Deixe vazio para usar o padrão da categoria.</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label className={lbl} htmlFor="ag-termo-serv">O que é agendado</label>
            <input id="ag-termo-serv" className={input} maxLength={24} value={cfg.termoServico} onChange={e => set({ termoServico: e.target.value })} placeholder={termos.servico} />
          </div>
          <div className="min-w-0">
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
      </Section>
    </div>
  );
}
