/* Agendamento inteligente (clínicas, salões, barbearias, estética…).
   Guardado em form.__agendamento (objeto) junto com os outros campos "__" do perfil.
   O cliente escolhe serviço, dia e horário; o pedido segue pelo WhatsApp do negócio,
   que confirma. Não há calendário compartilhado: o sistema gera os horários a partir da
   agenda de funcionamento e o estabelecimento confirma a disponibilidade real. */

import { formatBRL, normalizeWhatsappNumber } from './catalogoPro';

export type Servico = { id: string; nome: string; duracao: number; preco: number | null };
export type Profissional = { id: string; nome: string };
export type DiaHorario = { aberto: boolean; abre: string; fecha: string; pausaDe: string; pausaAte: string };

export interface AgendaConfig {
  titulo: string;
  servicos: Servico[];
  profissionais: Profissional[];
  /** Índice 0 = domingo … 6 = sábado. */
  horarios: DiaHorario[];
  /** Passo entre horários, em minutos. */
  intervalo: number;
  /** Antecedência mínima para marcar, em minutos. */
  antecedencia: number;
  /** Quantos dias à frente o cliente pode marcar. */
  diasAFrente: number;
  /** Datas bloqueadas (YYYY-MM-DD): feriados, férias… */
  folgas: string[];
  aviso: string;
  /** WhatsApp que recebe os agendamentos. Vazio = WhatsApp do perfil. */
  whatsapp: string;
  /** Categoria escolhida (id de AGENDA_MODELOS ou 'personalizado'). Vazio = padrão. */
  categoria: string;
  /** Como o dono chama o que é agendado (Serviço, Aula, Sessão, Mesa…). Vazio = padrão da categoria. */
  termoServico: string;
  /** Como chama quem atende (Profissional, Professor, Terapeuta…). Vazio = padrão da categoria. */
  termoProfissional: string;
  /** Frase de apoio abaixo do título. Vazio = frase padrão. */
  descricao: string;
  /** Texto do botão final. Vazio = padrão. */
  textoBotao: string;
}

export const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const rid = () => Math.random().toString(36).slice(2, 10);
const pad = (n: number) => String(n).padStart(2, '0');
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const dia = (aberto: boolean, abre = '09:00', fecha = '18:00', pausaDe = '12:00', pausaAte = '13:00'): DiaHorario =>
  ({ aberto, abre, fecha, pausaDe, pausaAte });

export const defaultHorarios = (): DiaHorario[] => [
  dia(false), dia(true), dia(true), dia(true), dia(true), dia(true), dia(true, '09:00', '13:00', '', ''),
];

export const newServico = (): Servico => ({ id: rid(), nome: '', duracao: 30, preco: null });
export const newProfissional = (): Profissional => ({ id: rid(), nome: '' });

export const DEFAULT_AGENDA: AgendaConfig = {
  titulo: 'Agende seu horário',
  servicos: [],
  profissionais: [],
  horarios: defaultHorarios(),
  intervalo: 30,
  antecedencia: 60,
  diasAFrente: 30,
  folgas: [],
  aviso: '',
  whatsapp: '',
  categoria: '',
  termoServico: '',
  termoProfissional: '',
  descricao: '',
  textoBotao: '',
};

export const DURACOES = [15, 20, 30, 40, 45, 60, 75, 90, 120, 150, 180];
export const INTERVALOS = [15, 30, 60];
export const ANTECEDENCIAS: { v: number; label: string }[] = [
  { v: 0, label: 'Sem mínimo' }, { v: 30, label: '30 min' }, { v: 60, label: '1 hora' },
  { v: 120, label: '2 horas' }, { v: 240, label: '4 horas' }, { v: 1440, label: '1 dia' },
];
export const JANELAS = [7, 14, 30, 60];

export type AgendaModelo = {
  id: string; label: string; titulo: string;
  /** Singular: "Serviço", "Aula", "Sessão"… */
  servico: string;
  /** Quem atende: "Profissional", "Professor"… */
  profissional: string;
  servicos: { nome: string; duracao: number }[];
};

export const CATEGORIA_PERSONALIZADA = 'personalizado';

export const AGENDA_MODELOS: AgendaModelo[] = [
  { id: 'barbearia', label: 'Barbearia', titulo: 'Agende seu corte', servico: 'Serviço', profissional: 'Profissional',
    servicos: [{ nome: 'Corte', duracao: 30 }, { nome: 'Barba', duracao: 30 }, { nome: 'Corte + Barba', duracao: 60 }, { nome: 'Sobrancelha', duracao: 15 }] },
  { id: 'salao', label: 'Salão de beleza', titulo: 'Agende seu horário', servico: 'Serviço', profissional: 'Profissional',
    servicos: [{ nome: 'Corte', duracao: 60 }, { nome: 'Escova', duracao: 45 }, { nome: 'Coloração', duracao: 120 }, { nome: 'Hidratação', duracao: 60 }, { nome: 'Manicure', duracao: 45 }] },
  { id: 'clinica', label: 'Clínica', titulo: 'Agende sua consulta', servico: 'Atendimento', profissional: 'Profissional',
    servicos: [{ nome: 'Consulta', duracao: 40 }, { nome: 'Retorno', duracao: 20 }, { nome: 'Avaliação inicial', duracao: 60 }, { nome: 'Exame', duracao: 30 }] },
  { id: 'estetica', label: 'Estética', titulo: 'Agende seu atendimento', servico: 'Procedimento', profissional: 'Profissional',
    servicos: [{ nome: 'Limpeza de pele', duracao: 60 }, { nome: 'Massagem relaxante', duracao: 60 }, { nome: 'Depilação', duracao: 30 }, { nome: 'Design de sobrancelha', duracao: 30 }] },
  { id: 'terapia', label: 'Terapia e bem-estar', titulo: 'Agende sua sessão', servico: 'Sessão', profissional: 'Terapeuta',
    servicos: [{ nome: 'Primeira sessão', duracao: 60 }, { nome: 'Sessão', duracao: 50 }, { nome: 'Sessão online', duracao: 50 }] },
  { id: 'personal', label: 'Personal e academia', titulo: 'Agende seu treino', servico: 'Treino', profissional: 'Instrutor',
    servicos: [{ nome: 'Aula experimental', duracao: 45 }, { nome: 'Treino personalizado', duracao: 60 }, { nome: 'Avaliação física', duracao: 45 }] },
  { id: 'aulas', label: 'Aulas e cursos', titulo: 'Agende sua aula', servico: 'Aula', profissional: 'Professor',
    servicos: [{ nome: 'Aula experimental', duracao: 60 }, { nome: 'Aula particular', duracao: 60 }, { nome: 'Reforço', duracao: 90 }] },
  { id: 'pet', label: 'Pet shop e veterinário', titulo: 'Agende para o seu pet', servico: 'Serviço', profissional: 'Profissional',
    servicos: [{ nome: 'Banho', duracao: 60 }, { nome: 'Tosa', duracao: 60 }, { nome: 'Banho e tosa', duracao: 90 }, { nome: 'Consulta veterinária', duracao: 30 }] },
  { id: 'consultoria', label: 'Consultoria, advocacia e contabilidade', titulo: 'Agende uma reunião', servico: 'Reunião', profissional: 'Consultor',
    servicos: [{ nome: 'Reunião inicial', duracao: 30 }, { nome: 'Consultoria', duracao: 60 }, { nome: 'Retorno', duracao: 30 }] },
  { id: 'foto', label: 'Fotografia e eventos', titulo: 'Agende seu ensaio', servico: 'Serviço', profissional: 'Fotógrafo',
    servicos: [{ nome: 'Reunião de orçamento', duracao: 30 }, { nome: 'Ensaio', duracao: 90 }, { nome: 'Cobertura de evento', duracao: 180 }] },
  { id: 'auto', label: 'Oficina e estética automotiva', titulo: 'Agende seu serviço', servico: 'Serviço', profissional: 'Técnico',
    servicos: [{ nome: 'Orçamento', duracao: 30 }, { nome: 'Revisão', duracao: 60 }, { nome: 'Lavagem', duracao: 45 }] },
  { id: 'tatuagem', label: 'Tatuagem e piercing', titulo: 'Agende sua sessão', servico: 'Sessão', profissional: 'Tatuador',
    servicos: [{ nome: 'Orçamento', duracao: 30 }, { nome: 'Piercing', duracao: 30 }, { nome: 'Tatuagem pequena', duracao: 120 }] },
  { id: 'restaurante', label: 'Reserva de mesa', titulo: 'Reserve sua mesa', servico: 'Mesa', profissional: 'Ambiente',
    servicos: [{ nome: 'Mesa para 2', duracao: 60 }, { nome: 'Mesa para 4', duracao: 90 }, { nome: 'Mesa para 6 ou mais', duracao: 120 }] },
  { id: CATEGORIA_PERSONALIZADA, label: 'Personalizada', titulo: 'Agende seu horário', servico: 'Serviço', profissional: 'Profissional', servicos: [] },
];

export const modeloAgenda = (id?: string): AgendaModelo | undefined => AGENDA_MODELOS.find(m => m.id === id);

/** Títulos que vêm prontos (padrão ou de algum modelo) — podem ser trocados ao mudar de categoria. */
export const TITULOS_PADRAO: string[] = ['Agende seu horário', ...AGENDA_MODELOS.map(m => m.titulo)];

/** Textos que a página pública usa, já com os padrões da categoria aplicados. */
export function termosDaAgenda(cfg: AgendaConfig) {
  const m = modeloAgenda(cfg.categoria);
  const servico = cfg.termoServico.trim() || m?.servico || 'Serviço';
  const profissional = cfg.termoProfissional.trim() || m?.profissional || 'Profissional';
  return {
    servico,
    profissional,
    descricao: cfg.descricao.trim() || 'Escolha o dia e o horário. A confirmação é feita pelo WhatsApp.',
    botao: cfg.textoBotao.trim() || 'Confirmar agendamento no WhatsApp',
  };
}

/** Sugere o modelo conforme o ramo (id em config/businessSegments.ts). */
export const modeloDoRamo = (segmentId?: string): string | null => {
  if (!segmentId) return null;
  if (segmentId === 'barbearia') return 'barbearia';
  if (segmentId === 'salao') return 'salao';
  if (segmentId === 'estetica') return 'estetica';
  if (['clinica-medica', 'clinica-odonto', 'psicologia'].includes(segmentId)) return 'clinica';
  return null;
};

/* ─── leitura segura ─────────────────────────────────────────── */

const clampInt = (v: unknown, min: number, max: number, fb: number) => {
  const n = typeof v === 'number' ? Math.round(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
};
const hhmm = (v: unknown, fb: string) => (typeof v === 'string' && HHMM.test(v) ? v : fb);
const hhmmOpt = (v: unknown) => (typeof v === 'string' && HHMM.test(v) ? v : '');

export function parseAgenda(raw: unknown): AgendaConfig {
  const r: any = raw && typeof raw === 'object' ? raw : {};
  const base = defaultHorarios();
  const horarios = Array.from({ length: 7 }, (_, i) => {
    const h: any = Array.isArray(r.horarios) ? r.horarios[i] : null;
    if (!h || typeof h !== 'object') return base[i];
    return {
      aberto: h.aberto === true,
      abre: hhmm(h.abre, '09:00'),
      fecha: hhmm(h.fecha, '18:00'),
      pausaDe: hhmmOpt(h.pausaDe),
      pausaAte: hhmmOpt(h.pausaAte),
    };
  });
  return {
    titulo: String(r.titulo || DEFAULT_AGENDA.titulo).slice(0, 40),
    servicos: (Array.isArray(r.servicos) ? r.servicos : [])
      .filter((s: any) => s && typeof s === 'object')
      .map((s: any) => ({
        id: String(s.id || rid()),
        nome: String(s.nome || '').slice(0, 60),
        duracao: clampInt(s.duracao, 5, 480, 30),
        preco: typeof s.preco === 'number' && Number.isFinite(s.preco) && s.preco > 0 ? s.preco : null,
      }))
      .slice(0, 30),
    profissionais: (Array.isArray(r.profissionais) ? r.profissionais : [])
      .filter((p: any) => p && typeof p === 'object')
      .map((p: any) => ({ id: String(p.id || rid()), nome: String(p.nome || '').slice(0, 40) }))
      .slice(0, 12),
    horarios,
    intervalo: INTERVALOS.includes(r.intervalo) ? r.intervalo : DEFAULT_AGENDA.intervalo,
    antecedencia: clampInt(r.antecedencia, 0, 10080, DEFAULT_AGENDA.antecedencia),
    diasAFrente: clampInt(r.diasAFrente, 1, 90, DEFAULT_AGENDA.diasAFrente),
    folgas: (Array.isArray(r.folgas) ? r.folgas : []).filter((f: unknown) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)).slice(0, 60),
    aviso: String(r.aviso || '').slice(0, 160),
    whatsapp: String(r.whatsapp || '').slice(0, 30),
    categoria: String(r.categoria || '').slice(0, 30),
    termoServico: String(r.termoServico || '').slice(0, 24),
    termoProfissional: String(r.termoProfissional || '').slice(0, 24),
    descricao: String(r.descricao || '').slice(0, 140),
    textoBotao: String(r.textoBotao || '').slice(0, 40),
  };
}

/* ─── horários ───────────────────────────────────────────────── */

export const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
export const fmtMin = (t: number) => `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };

/** Horários livres de um dia para um atendimento de `duracao` minutos. */
export function slotsDoDia(cfg: AgendaConfig, duracao: number, date: Date, now: Date = new Date()): string[] {
  const d = cfg.horarios[date.getDay()];
  if (!d?.aberto || cfg.folgas.includes(ymd(date))) return [];
  const open = toMin(d.abre);
  const close = toMin(d.fecha);
  if (open >= close) return [];
  const pA = d.pausaDe ? toMin(d.pausaDe) : -1;
  const pB = d.pausaAte ? toMin(d.pausaAte) : -1;
  const hasPause = pA >= 0 && pB > pA;
  const dur = Math.max(5, duracao);
  const minTime = now.getTime() + cfg.antecedencia * 60_000;
  const out: string[] = [];
  for (let t = open; t + dur <= close; t += cfg.intervalo) {
    if (hasPause && t < pB && t + dur > pA) continue;
    const when = new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(t / 60), t % 60);
    if (when.getTime() < minTime) continue;
    out.push(fmtMin(t));
  }
  return out;
}

/** Dias que o cliente pode escolher (hoje até `diasAFrente`), já sem folgas e dias fechados. */
export function diasDaJanela(cfg: AgendaConfig, now: Date = new Date()): Date[] {
  const out: Date[] = [];
  for (let i = 0; i <= cfg.diasAFrente; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    if (cfg.horarios[d.getDay()]?.aberto && !cfg.folgas.includes(ymd(d))) out.push(d);
  }
  return out;
}

/** Primeiro horário possível dentro da janela. */
export function proximoHorario(cfg: AgendaConfig, duracao: number, now: Date = new Date()): { date: Date; hora: string } | null {
  for (const d of diasDaJanela(cfg, now)) {
    const s = slotsDoDia(cfg, duracao, d, now);
    if (s.length) return { date: d, hora: s[0] };
  }
  return null;
}

export const periodoDe = (hora: string): 'Manhã' | 'Tarde' | 'Noite' => {
  const h = toMin(hora) / 60;
  return h < 12 ? 'Manhã' : h < 18 ? 'Tarde' : 'Noite';
};

export function rotuloDia(d: Date, now: Date = new Date()): string {
  const hoje = ymd(now);
  const amanha = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12));
  if (ymd(d) === hoje) return 'Hoje';
  if (ymd(d) === amanha) return 'Amanhã';
  return d.toLocaleDateString('pt-BR', { weekday: 'long' });
}

export const dataExtenso = (d: Date) =>
  d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });

export const fmtDuracao = (min: number) =>
  min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${min % 60 ? pad(min % 60) : ''}`;

/* ─── mensagem do WhatsApp ───────────────────────────────────── */

export function buildAgendaMessage(p: {
  storeName: string; servicos: Servico[]; profissional: string; date: Date; hora: string;
  nome: string; telefone: string; obs: string;
  termoServico?: string; termoProfissional?: string;
}): string {
  const dur = p.servicos.reduce((s, x) => s + x.duracao, 0);
  const todosComPreco = p.servicos.length > 0 && p.servicos.every(s => s.preco);
  const total = p.servicos.reduce((s, x) => s + (x.preco || 0), 0);
  const out = [
    `*Pedido de agendamento${p.storeName ? ` — ${p.storeName}` : ''}*`,
    '',
    `*${p.termoServico || 'Serviço'}:* ${p.servicos.map(s => s.nome).join(' + ')}`,
    `*Duração:* ${fmtDuracao(dur)}${todosComPreco ? ` · *Valor:* ${formatBRL(total)}` : ''}`,
    `*${p.termoProfissional || 'Profissional'}:* ${p.profissional || 'Sem preferência'}`,
    `*Data:* ${dataExtenso(p.date)}`,
    `*Horário:* ${p.hora}`,
    '',
    `*Nome:* ${p.nome.trim()}`,
    `*Telefone:* ${p.telefone.trim()}`,
  ];
  if (p.obs.trim()) out.push(`*Observações:* ${p.obs.trim()}`);
  out.push('', 'Poderia confirmar a disponibilidade? Obrigado!');
  return out.join('\n');
}

export const agendaWhatsappOk = (phone: string) => normalizeWhatsappNumber(phone).length >= 12;
