/**
 * Extras do link na bio: horário de atendimento e apps secundários.
 *
 * Ficam dentro de `profileData.__layout` (chave que o banco já aceita), então não exigem migração.
 * Os resolvers sempre devolvem valores válidos; o que vier fora do esperado cai no padrão.
 */

/* ───────── Horário de atendimento ───────── */

export interface HoursDay { day: number; open: string; close: string; closed: boolean }
export type HoursMode = 'week' | 'always' | 'text';

export interface BioHours {
  enabled?: boolean;
  mode?: HoursMode;
  days?: HoursDay[];
  /** Texto livre (mode 'text'), ex.: "Atendimento com hora marcada". */
  text?: string;
  /** Fuso do negócio (IANA). Padrão: horário de Brasília. */
  tz?: string;
}

export interface ResolvedHours { enabled: boolean; mode: HoursMode; days: HoursDay[]; text: string; tz: string }

export const DAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const DEFAULT_TZ = 'America/Sao_Paulo';
export const TIMEZONES: { id: string; name: string }[] = [
  { id: 'America/Sao_Paulo', name: 'Brasília (GMT-3)' },
  { id: 'America/Manaus', name: 'Manaus (GMT-4)' },
  { id: 'America/Rio_Branco', name: 'Rio Branco (GMT-5)' },
  { id: 'America/Noronha', name: 'Fernando de Noronha (GMT-2)' },
  { id: 'Europe/Lisbon', name: 'Lisboa' },
];

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Segunda a sexta 09–18, sábado 09–13, domingo fechado. */
export const defaultDays = (): HoursDay[] => Array.from({ length: 7 }, (_, day) => ({
  day,
  open: '09:00',
  close: day === 6 ? '13:00' : '18:00',
  closed: day === 0,
}));

export function resolveHours(h?: BioHours | null): ResolvedHours {
  const x = (h && typeof h === 'object' ? h : {}) as BioHours;
  const base = defaultDays();
  const days = base.map(b => {
    const f = Array.isArray(x.days) ? x.days.find(d => d && d.day === b.day) : undefined;
    return {
      day: b.day,
      open: f && HHMM.test(f.open) ? f.open : b.open,
      close: f && HHMM.test(f.close) ? f.close : b.close,
      closed: f ? !!f.closed : b.closed,
    };
  });
  const tz = typeof x.tz === 'string' && TIMEZONES.some(t => t.id === x.tz) ? x.tz : DEFAULT_TZ;
  return {
    enabled: !!x.enabled,
    mode: x.mode === 'always' || x.mode === 'text' ? x.mode : 'week',
    days,
    text: typeof x.text === 'string' ? x.text.slice(0, 160) : '',
    tz,
  };
}

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/** Dia da semana (0=domingo) e minutos desde 00:00 no fuso do negócio. */
function nowIn(tz: string, at: Date): { day: number; min: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at);
    const get = (t: string) => parts.find(p => p.type === t)?.value || '';
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day: day < 0 ? at.getDay() : day, min: Number(get('hour')) * 60 + Number(get('minute')) };
  } catch {
    return { day: at.getDay(), min: at.getHours() * 60 + at.getMinutes() };
  }
}

export interface OpenStatus {
  open: boolean;
  /** Frase curta: "Aberto agora · fecha às 18:00" / "Fechado · abre amanhã às 09:00". */
  label: string;
  /** Índice do dia de hoje no fuso do negócio (para destacar na tabela). */
  today: number;
}

const fmt = (t: string) => (t.endsWith(':00') ? `${t.slice(0, 2).replace(/^0/, '')}h` : t);

export function computeOpenStatus(h: ResolvedHours, at: Date = new Date()): OpenStatus | null {
  if (!h.enabled) return null;
  const { day, min } = nowIn(h.tz, at);
  if (h.mode === 'text') return null;
  if (h.mode === 'always') return { open: true, label: 'Aberto 24 horas', today: day };

  const today = h.days[day];
  const yest = h.days[(day + 6) % 7];
  // Madrugada do turno que começou ontem e atravessa a meia-noite
  if (!yest.closed && toMin(yest.close) <= toMin(yest.open) && min < toMin(yest.close)) {
    return { open: true, label: `Aberto agora · fecha às ${fmt(yest.close)}`, today: day };
  }
  if (!today.closed) {
    const o = toMin(today.open); const c = toMin(today.close);
    const overnight = c <= o;
    if (overnight ? min >= o : min >= o && min < c) {
      return { open: true, label: `Aberto agora · fecha às ${fmt(today.close)}`, today: day };
    }
    if (min < o) return { open: false, label: `Fechado · abre hoje às ${fmt(today.open)}`, today: day };
  }
  for (let i = 1; i <= 7; i++) {
    const d = h.days[(day + i) % 7];
    if (!d.closed) {
      const when = i === 1 ? 'amanhã' : DAY_NAMES[d.day].toLowerCase();
      return { open: false, label: `Fechado · abre ${when} às ${fmt(d.open)}`, today: day };
    }
  }
  return { open: false, label: 'Fechado', today: day };
}

/** Agrupa dias seguidos com o mesmo horário: "Seg a Sex · 9h às 18h". Ordem começa na segunda. */
export function summarizeWeek(h: ResolvedHours): { days: string; hours: string; indexes: number[] }[] {
  const short = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const order = [1, 2, 3, 4, 5, 6, 0];
  const key = (d: HoursDay) => (d.closed ? 'closed' : `${d.open}-${d.close}`);
  const out: { days: string; hours: string; indexes: number[] }[] = [];
  let i = 0;
  while (i < order.length) {
    const first = h.days[order[i]];
    let j = i;
    while (j + 1 < order.length && key(h.days[order[j + 1]]) === key(first)) j++;
    const label = j === i ? short[order[i]] : j === i + 1 ? `${short[order[i]]} e ${short[order[j]]}` : `${short[order[i]]} a ${short[order[j]]}`;
    out.push({ days: label, hours: first.closed ? 'Fechado' : `${fmt(first.open)} às ${fmt(first.close)}`, indexes: order.slice(i, j + 1) });
    i = j + 1;
  }
  return out;
}

/* ───────── Apps secundários ───────── */

export type SecondaryPos = 'top' | 'bottom';

export interface BioSecondary {
  /** Onde ficam: acima dos links principais ou no fim da página, perto do rodapé. */
  pos?: SecondaryPos;
  /** Título opcional da área ("Mais apps", "Me encontre também"…). */
  title?: string;
}

export interface ResolvedSecondary { pos: SecondaryPos; title: string }

export function resolveSecondary(s?: BioSecondary | null): ResolvedSecondary {
  const x = (s && typeof s === 'object' ? s : {}) as BioSecondary;
  return {
    pos: x.pos === 'top' ? 'top' : 'bottom',
    title: typeof x.title === 'string' ? x.title.slice(0, 40) : '',
  };
}
