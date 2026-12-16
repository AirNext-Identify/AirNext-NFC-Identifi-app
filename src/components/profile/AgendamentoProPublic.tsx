import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CalendarCheck, Check, Clock, Copy, MessageCircle, Sparkles, X } from 'lucide-react';
import { descobrirCodigo, fmtCodigo } from '../../lib/agendamentoCodigo';
import {
  parseAgenda, diasDaJanela, periodoDe, rotuloDia, dataExtenso, fmtDuracao, ymd, parseYmd,
  buildAgendaMessage, agendaWhatsappOk, termosDaAgenda, DIAS_CURTOS,
} from '../../lib/agendamentoPro';
import { horariosLivres, type Ocupado } from '../../lib/agendamentos';
import { supabase } from '../../lib/supabase';
import { buildWhatsappUrl, formatBRL, pickWhatsapp } from '../../lib/catalogoPro';
import { contrastOn, normHex } from '../../lib/iconStudio';

type Props = {
  config?: unknown;
  productId?: string;
  phone?: string;
  storeName?: string;
  accent?: string;
  light?: boolean;
  radius?: number;
  /** Muda de valor para abrir a aba de agendamento de fora (ex.: pelo chat). */
  openRequest?: number;
};

const CLIENTE_KEY = 'airnext:cliente';
const loadCliente = (): { nome?: string; telefone?: string } => {
  try { const r = localStorage.getItem(CLIENTE_KEY); return r ? JSON.parse(r) : {}; } catch { return {}; }
};
const saveCliente = (nome: string, telefone: string) => {
  try {
    const prev = loadCliente();
    localStorage.setItem(CLIENTE_KEY, JSON.stringify({ ...prev, nome, telefone }));
  } catch { /* navegação privada */ }
};
const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

/* ─── aba (tela deslizante) com todo o fluxo de agendamento ──── */

function AgendaSheet({ title, light, onClose, children }: { title: string; light: boolean; onClose: () => void; children: ReactNode }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, []);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] shadow-2xl sm:rounded-[28px]"
        style={{ background: light ? '#ffffff' : '#111113', color: light ? '#18181b' : '#ffffff' }}
      >
        <div className="flex items-center justify-between gap-3 border-b px-5 py-3" style={{ borderColor: light ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)' }}>
          <h3 className="flex min-w-0 items-center gap-2 text-base font-bold"><CalendarCheck className="h-4 w-4 shrink-0" aria-hidden /><span className="truncate">{title}</span></h3>
          <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95" style={{ background: light ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.12)' }}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export default function AgendamentoProPublic({ config, productId, phone, storeName, accent = '#22c55e', light = false, radius = 16, openRequest = 0 }: Props) {
  const cfg = useMemo(() => parseAgenda(config), [config]);
  const termos = useMemo(() => termosDaAgenda(cfg), [cfg]);
  const servicos = useMemo(() => cfg.servicos.filter(s => s.nome.trim()), [cfg]);
  const profissionais = useMemo(() => cfg.profissionais.filter(p => p.nome.trim()), [cfg]);
  const now = useMemo(() => new Date(), []);

  const [sel, setSel] = useState<string[]>([]);
  const [prof, setProf] = useState('');
  const [diaSel, setDiaSel] = useState('');
  const [horaSel, setHoraSel] = useState('');
  const [nome, setNome] = useState(() => loadCliente().nome || '');
  const [tel, setTel] = useState(() => loadCliente().telefone || '');
  const [obs, setObs] = useState('');
  const [errs, setErrs] = useState<{ servico?: string; dia?: string; hora?: string; nome?: string; tel?: string }>({});
  const [sentUrl, setSentUrl] = useState('');
  const [codigo, setCodigo] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [open, setOpen] = useState(false);

  const [ocupados, setOcupados] = useState<Ocupado[]>([]);
  const [enviando, setEnviando] = useState(false);
  const carregar = async () => {
    if (!productId) return;
    const { data } = await supabase.rpc('horarios_ocupados', { p_product: productId });
    if (data) setOcupados(data as Ocupado[]);
  };
  useEffect(() => { if (open) void carregar(); }, [open, productId]);
  useEffect(() => { if (openRequest) { setSentUrl(''); setCodigo(''); setOpen(true); } }, [openRequest]);
  const profNome = profissionais.find(p => p.id === prof)?.nome || '';
  const livres = (d: Date) => horariosLivres(cfg, duracao, d, ocupados, profNome, now);

  const escolhidos = servicos.filter(s => sel.includes(s.id));
  const duracao = escolhidos.reduce((s, x) => s + x.duracao, 0);
  const total = escolhidos.reduce((s, x) => s + (x.preco || 0), 0);
  const totalCompleto = escolhidos.length > 0 && escolhidos.every(s => s.preco);

  const dias = duracao > 0 ? diasDaJanela(cfg, now).filter(d => livres(d).length > 0) : [];
  const dia = dias.find(d => ymd(d) === diaSel) || null;
  const slots = dia ? livres(dia) : [];
  const hora = slots.includes(horaSel) ? horaSel : '';
  const proximo = dias[0] ? { date: dias[0], hora: livres(dias[0])[0] } : null;
  const periodos = (['Manhã', 'Tarde', 'Noite'] as const)
    .map(p => ({ p, horas: slots.filter(h => periodoDe(h) === p) }))
    .filter(g => g.horas.length > 0);

  const destino = pickWhatsapp(cfg.whatsapp, phone);
  const acc = normHex(accent);
  const onAcc = acc ? contrastOn(acc) : '#ffffff';
  const text = light ? 'text-zinc-900' : 'text-white';
  const sub = light ? 'text-zinc-500' : 'text-zinc-400';
  const soft = light ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)';
  const inputCls = 'h-12 w-full px-4 text-[15px] outline-none placeholder:opacity-50 focus:ring-2';
  const inputStyle = { background: soft, borderRadius: Math.min(radius, 16), ['--tw-ring-color' as any]: accent };

  if (!servicos.length) return null;

  const toggle = (id: string) => {
    setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
    setErrs(e => ({ ...e, servico: undefined }));
  };

  const submit = async () => {
    if (enviando) return;
    const e: typeof errs = {};
    if (!escolhidos.length) e.servico = `Escolha pelo menos um item em “${termos.servico}”.`;
    else if (!dia) e.dia = 'Escolha o dia.';
    else if (!hora) e.hora = 'Escolha o horário.';
    if (nome.trim().length < 2) e.nome = 'Informe seu nome.';
    if (tel.replace(/\D/g, '').length < 10) e.tel = 'Informe um telefone com DDD.';
    setErrs(e);
    if (Object.keys(e).length || !dia) return;
    saveCliente(nome.trim(), tel);
    const msg = buildAgendaMessage({
      storeName: storeName || '', servicos: escolhidos,
      profissional: profNome,
      date: dia, hora, nome, telefone: tel, obs,
      termoServico: termos.servico, termoProfissional: termos.profissional,
    });
    let code = '';
    if (productId) {
      setEnviando(true);
      const [h, m] = hora.split(':').map(Number);
      const inicioIso = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, m).toISOString();
      const { data: rpcData, error } = await supabase.rpc('criar_agendamento', {
        p_product: productId, p_nome: nome.trim(), p_telefone: tel,
        p_servicos: escolhidos.map(s => s.nome).join(' + '), p_profissional: profNome, p_obs: obs,
        p_inicio: inicioIso, p_duracao: duracao,
      });
      setEnviando(false);
      if (error) {
        setErrs({ hora: /OCUPADO/.test(error.message) ? 'Esse horário acabou de ser reservado. Escolha outro.' : /LIMITE/.test(error.message) ? 'Você já tem 3 horários marcados.' : 'Não foi possível reservar. Tente de novo.' });
        void carregar();
        return;
      }
      code = await descobrirCodigo(rpcData, productId, tel, inicioIso).catch(() => '');
      void carregar();
    }
    const url = buildWhatsappUrl(destino, code ? `${msg}\n\n*Código do agendamento:* ${fmtCodigo(code)}` : msg);
    setCodigo(code);
    // Mostra a tela de sucesso NA MESMA página. Não abrimos mais uma aba em branco (window.open('')),
    // que ficava toda branca em iOS/Safari/navegadores embutidos. O WhatsApp abre pelo botão (toque do usuário).
    setSentUrl(url);
    // Sem window.open automático: depois de esperar o servidor o navegador abre uma aba vazia (about:blank). O botão abre o WhatsApp.
  };

  const Err = ({ m }: { m?: string }) => (m ? <p className="mt-2 text-[13px] font-medium text-red-500" role="alert">{m}</p> : null);

  if (!agendaWhatsappOk(destino)) {
    return (
      <section className="space-y-2">
        <h3 className={`text-sm font-bold uppercase tracking-wider ${text}`}>{cfg.titulo}</h3>
        <p className={`text-sm ${sub}`}>Agendamento online indisponível no momento. Use os contatos deste perfil para marcar seu horário.</p>
      </section>
    );
  }

  const sucesso = (
      <div className="flex flex-col items-center gap-4 py-2 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: accent, color: onAcc }}><Check className="h-8 w-8" strokeWidth={3} /></div>
        <h3 className={`text-xl font-bold ${text}`}>Horário confirmado</h3>
        <p className={`text-[15px] leading-relaxed ${sub}`}>Seu horário já está confirmado. Toque no botão abaixo para abrir o WhatsApp e <strong>enviar</strong> o aviso ao estabelecimento.</p>
        {codigo && (
          <div className="w-full rounded-2xl p-4" style={{ background: soft }}>
            <p className={`text-[11px] font-bold uppercase tracking-wider ${sub}`}>Seu código de agendamento</p>
            <p className={`mt-1 font-mono text-2xl font-bold tracking-[0.2em] ${text}`}>{fmtCodigo(codigo)}</p>
            <button type="button" onClick={() => { try { void navigator.clipboard.writeText(fmtCodigo(codigo)); setCopiado(true); window.setTimeout(() => setCopiado(false), 2000); } catch { /* sem clipboard */ } }}
              className={`mx-auto mt-2 flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold ${text}`} style={{ background: soft }}>
              <Copy className="h-4 w-4" aria-hidden /> {copiado ? 'Copiado!' : 'Copiar código'}
            </button>
            <p className={`mt-2 text-xs ${sub}`}>Guarde este código. Pelo botão <strong>Mensagem</strong> do perfil você consulta ou cancela o horário.</p>
          </div>
        )}
        <a href={sentUrl} {...(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ? {} : { target: '_blank', rel: 'noopener noreferrer' })} className="flex h-14 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold" style={{ background: accent, color: onAcc }}>
          <MessageCircle className="h-5 w-5" /> Abrir WhatsApp
        </a>
        <button type="button" onClick={() => { setSentUrl(''); setCodigo(''); setSel([]); setDiaSel(''); setHoraSel(''); setObs(''); }} className={`h-12 w-full rounded-full text-[15px] font-semibold ${text}`} style={{ background: soft }}>Fazer outro agendamento</button>
      </div>
  );

  const fluxo = (
    <div className="space-y-6">
      <div>
        <p className={`text-[13px] ${sub}`}>{termos.descricao}</p>
        {cfg.aviso && <p className={`mt-1.5 text-[13px] font-medium ${text}`} style={{ opacity: 0.8 }}>ℹ️ {cfg.aviso}</p>}
      </div>

      {/* 1. serviços */}
      <fieldset>
        <legend className={`mb-2.5 text-sm font-bold ${text}`}>1. {termos.servico}</legend>
        <div className="space-y-2">
          {servicos.map(s => {
            const on = sel.includes(s.id);
            return (
              <button key={s.id} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(s.id)}
                className={`flex min-h-[60px] w-full items-center gap-3 px-4 text-left transition active:scale-[0.99] ${text}`}
                style={{ background: soft, borderRadius: radius, boxShadow: on ? `inset 0 0 0 2px ${accent}` : undefined }}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold leading-tight">{s.nome}</span>
                  <span className={`mt-0.5 flex items-center gap-1.5 text-xs ${sub}`}><Clock className="h-3 w-3" aria-hidden />{fmtDuracao(s.duracao)}{s.preco ? ` · ${formatBRL(s.preco)}` : ''}</span>
                </span>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2" style={{ borderColor: on ? accent : 'currentColor', background: on ? accent : 'transparent', opacity: on ? 1 : 0.3 }}>
                  {on && <Check className="h-3.5 w-3.5" style={{ color: onAcc }} strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
        <Err m={errs.servico} />
      </fieldset>

      {/* 2. profissional */}
      {profissionais.length > 0 && escolhidos.length > 0 && (
        <fieldset>
          <legend className={`mb-2.5 text-sm font-bold ${text}`}>{termos.profissional} <span className={`font-normal ${sub}`}>(opcional)</span></legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {[{ id: '', nome: 'Sem preferência' }, ...profissionais].map(p => {
              const on = prof === p.id;
              return (
                <button key={p.id || 'any'} type="button" role="radio" aria-checked={on} onClick={() => setProf(p.id)}
                  className="min-h-[48px] rounded-full px-5 text-[14px] font-semibold transition active:scale-[0.98]"
                  style={{ background: on ? accent : soft, color: on ? onAcc : undefined }}>{p.nome}</button>
              );
            })}
          </div>
        </fieldset>
      )}

      {escolhidos.length > 0 && (
        <>
          {dias.length === 0 ? (
            <p className={`text-sm ${sub}`}>Não há horários livres para esse tempo de atendimento nos próximos dias. Fale conosco pelo WhatsApp.</p>
          ) : (
            <>
              {/* próximo horário inteligente */}
              {proximo && (
                <button type="button" onClick={() => { setDiaSel(ymd(proximo.date)); setHoraSel(proximo.hora); setErrs(e => ({ ...e, dia: undefined, hora: undefined })); }}
                  className={`flex min-h-[56px] w-full items-center gap-3 px-4 text-left transition active:scale-[0.99] ${text}`}
                  style={{ background: soft, borderRadius: radius }}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: accent, color: onAcc }}><Sparkles className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold">Próximo horário disponível</span>
                    <span className={`block text-xs ${sub}`}>{rotuloDia(proximo.date, now)}, {proximo.date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às {proximo.hora} · toque para escolher</span>
                  </span>
                </button>
              )}

              {/* 3. dia */}
              <div>
                <p className={`mb-2.5 text-sm font-bold ${text}`}>2. Dia</p>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2" role="radiogroup" aria-label="Dia">
                  {dias.map(d => {
                    const on = ymd(d) === diaSel;
                    return (
                      <button key={ymd(d)} type="button" role="radio" aria-checked={on} onClick={() => { setDiaSel(ymd(d)); setHoraSel(''); setErrs(e => ({ ...e, dia: undefined })); }}
                        className="flex h-[84px] w-[68px] shrink-0 flex-col items-center justify-center gap-0.5 transition active:scale-95"
                        style={{ background: on ? accent : soft, color: on ? onAcc : undefined, borderRadius: Math.min(radius, 20) }}>
                        <span className="text-[11px] font-semibold uppercase opacity-80">{DIAS_CURTOS[d.getDay()]}</span>
                        <span className="text-2xl font-bold leading-none">{d.getDate()}</span>
                        <span className="text-[11px] opacity-70">{d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>
                      </button>
                    );
                  })}
                </div>
                <Err m={errs.dia} />
              </div>

              {/* 4. horário */}
              {dia && (
                <div>
                  <p className={`mb-2.5 text-sm font-bold ${text}`}>3. Horário <span className={`font-normal capitalize ${sub}`}>· {dataExtenso(dia)}</span></p>
                  <div className="space-y-4">
                    {periodos.map(g => (
                      <div key={g.p}>
                        <p className={`mb-2 text-[11px] font-bold uppercase tracking-wider ${sub}`}>{g.p}</p>
                        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={g.p}>
                          {g.horas.map(h => {
                            const on = h === hora;
                            return (
                              <button key={h} type="button" role="radio" aria-checked={on} onClick={() => { setHoraSel(h); setErrs(e => ({ ...e, hora: undefined })); }}
                                className="h-12 text-[15px] font-semibold transition active:scale-95"
                                style={{ background: on ? accent : soft, color: on ? onAcc : undefined, borderRadius: Math.min(radius, 16) }}>{h}</button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  <Err m={errs.hora} />
                </div>
              )}

              {/* 5. dados */}
              <div className="space-y-4">
                <p className={`text-sm font-bold ${text}`}>4. Seus dados</p>
                <div>
                  <label htmlFor="ag-nome" className={`mb-1.5 block text-[13px] font-semibold ${text}`}>Nome</label>
                  <input id="ag-nome" className={`${inputCls} ${text}`} style={inputStyle} autoComplete="name" value={nome} onChange={e => { setNome(e.target.value); setErrs(x => ({ ...x, nome: undefined })); }} placeholder="Como podemos te chamar?" />
                  <Err m={errs.nome} />
                </div>
                <div>
                  <label htmlFor="ag-tel" className={`mb-1.5 block text-[13px] font-semibold ${text}`}>WhatsApp / telefone</label>
                  <input id="ag-tel" className={`${inputCls} ${text}`} style={inputStyle} inputMode="tel" autoComplete="tel" value={tel} onChange={e => { setTel(maskPhone(e.target.value)); setErrs(x => ({ ...x, tel: undefined })); }} placeholder="(11) 99999-9999" />
                  <Err m={errs.tel} />
                </div>
                <div>
                  <label htmlFor="ag-obs" className={`mb-1.5 block text-[13px] font-semibold ${text}`}>Observações (opcional)</label>
                  <textarea id="ag-obs" rows={2} maxLength={300} className={`w-full resize-none px-4 py-3 text-[15px] outline-none placeholder:opacity-50 focus:ring-2 ${text}`} style={inputStyle} value={obs} onChange={e => setObs(e.target.value)} placeholder="Algo que devemos saber?" />
                </div>
              </div>

              {/* resumo + confirmar */}
              <div className="space-y-3 p-4" style={{ background: soft, borderRadius: radius }}>
                <p className={`text-[11px] font-bold uppercase tracking-wider ${sub}`}>Resumo</p>
                <p className={`text-[15px] font-semibold ${text}`}>{escolhidos.map(s => s.nome).join(' + ')}</p>
                <p className={`text-sm ${sub}`}>
                  {fmtDuracao(duracao)}{totalCompleto ? ` · ${formatBRL(total)}` : ''}
                  {dia && hora ? <span className="capitalize"> · {dia.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })} às {hora}</span> : ''}
                </p>
              </div>

              <button type="button" onClick={submit}
                className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full text-base font-bold transition active:scale-[0.98]"
                style={{ background: accent, color: onAcc }}>
                <MessageCircle className="h-5 w-5" /> {termos.botao}
              </button>
              <p className={`text-center text-xs ${sub}`}>O horário é confirmado assim que você agenda.</p>
            </>
          )}
        </>
      )}
    </div>
  );

  return (
    <>
      <section className="flex items-center gap-3.5 p-4" style={{ background: soft, borderRadius: radius }}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ background: accent, color: onAcc }}><CalendarCheck className="h-5 w-5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h3 className={`text-[15px] font-bold leading-tight ${text}`}>{cfg.titulo}</h3>
          <p className={`mt-0.5 line-clamp-2 text-xs ${sub}`}>{termos.descricao}</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
          className="h-9 shrink-0 rounded-full px-5 text-[14px] font-semibold transition active:scale-95"
          style={{ background: accent, color: onAcc }}>
          Agendar
        </button>
      </section>
      {open && (
        <AgendaSheet title={cfg.titulo} light={light} onClose={() => setOpen(false)}>
          {sentUrl ? sucesso : fluxo}
        </AgendaSheet>
      )}
    </>
  );
}
