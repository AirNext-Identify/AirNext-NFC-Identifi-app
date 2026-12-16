import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CalendarCheck, CalendarSearch, MessageCircle, Send, UserPlus, X, XCircle } from 'lucide-react';
import {
  cancelarAgendamento, consultarAgendamento, fmtCodigo, normCodigo, CODIGO_LEN, type AgendamentoPublico,
} from '../../lib/agendamentoCodigo';
import { quando, STATUS, type Status } from '../../lib/agendamentos';

type Msg = { id: number; from: 'bot' | 'user'; text?: string; ag?: AgendamentoPublico };
type Step = 'menu' | 'codigo' | 'achou' | 'confirma';

type Props = {
  onClose: () => void;
  nome: string;
  foto?: string;
  accent: string;
  accentText: string;
  light: boolean;
  radius?: number;
  /** Sem productId (pré-visualização) a consulta da agenda fica indisponível. */
  productId?: string;
  hasAgenda: boolean;
  onSaveContact: () => void;
  onSchedule: () => void;
};

const ativoFuturo = (a: AgendamentoPublico) =>
  (a.status === 'pendente' || a.status === 'confirmado') && Date.parse(a.inicio) > Date.now();

export default function ChatContato({ onClose, nome, foto, accent, accentText, light, radius = 16, productId, hasAgenda, onSaveContact, onSchedule }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [step, setStep] = useState<Step>('menu');
  const [digitando, setDigitando] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [ag, setAg] = useState<AgendamentoPublico | null>(null);
  const idRef = useRef(0);
  const fimRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const text = light ? '#18181b' : '#ffffff';
  const soft = light ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.09)';
  const line = light ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)';
  const bubble = Math.min(radius, 20);

  const push = (m: Omit<Msg, 'id'>) => setMsgs(x => [...x, { ...m, id: ++idRef.current }]);
  const bot = (m: Omit<Msg, 'id' | 'from'>, delay = 450) =>
    new Promise<void>(res => {
      setDigitando(true);
      window.setTimeout(() => {
        setDigitando(false); push({ from: 'bot', ...m });
        // Mesmo som do Bento (carrega só quando o chat abre, para não pesar a página pública).
        void import('../../lib/sons').then(x => x.tocar('agente')).catch(() => {});
        res();
      }, delay);
    });
  const user = (t: string) => push({ from: 'user', text: t });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    void bot({ text: `Olá! 👋 Eu sou o atendimento de ${nome || 'este perfil'}. Como posso ajudar?` }, 350);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { fimRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, digitando, step]);

  const menu = async (t: string) => { setStep('menu'); await bot({ text: t }); };

  const salvar = async () => {
    user('Salvar contato');
    onSaveContact();
    await menu('Pronto! Se o download não começou, toque de novo em “Salvar contato”. Posso ajudar em mais alguma coisa?');
  };

  const pedirCodigo = async () => {
    user('Consultar minha agenda');
    if (!productId) { await menu('A consulta de agenda funciona na página publicada do perfil.'); return; }
    setStep('codigo');
    await bot({ text: `Claro! Digite o código do seu agendamento (${CODIGO_LEN} caracteres, ex.: AB3K-9XQ2). Você recebe esse código na hora em que agenda.` });
  };

  const agendar = () => { user('Agendar um horário'); onSchedule(); };

  const enviarCodigo = async () => {
    const c = normCodigo(codigo);
    if (c.length < CODIGO_LEN || !productId) return;
    user(fmtCodigo(c));
    setCodigo('');
    setStep('menu');
    setDigitando(true);
    const r = await consultarAgendamento(productId, c);
    setDigitando(false);
    if (r === 'ERRO') { setStep('codigo'); await bot({ text: 'Não consegui consultar agora. Tente de novo em instantes.' }, 200); return; }
    if (!r) { setStep('codigo'); await bot({ text: 'Não encontrei nenhum agendamento com esse código. Confira e digite de novo.' }); return; }
    setAg(r);
    push({ from: 'bot', text: 'Encontrei o seu agendamento:', ag: r });
    setStep('achou');
  };

  const pedirCancelar = async () => {
    if (!ag) return;
    user('Cancelar agendamento');
    setStep('confirma');
    await bot({ text: `Tem certeza que quer cancelar ${ag.servicos} em ${quando(ag.inicio)}?` });
  };

  const confirmarCancelar = async () => {
    if (!ag || !productId) return;
    user('Sim, cancelar');
    setStep('menu');
    setDigitando(true);
    const r = await cancelarAgendamento(productId, ag.codigo);
    setDigitando(false);
    if (r === 'OK') {
      setAg({ ...ag, status: 'cancelado' });
      await bot({ text: 'Agendamento cancelado. O estabelecimento já vê o cancelamento no painel. Quando quiser, é só marcar um novo horário. 💙' }, 200);
    } else if (r === 'JA_ENCERRADO') await bot({ text: 'Esse agendamento já está encerrado ou cancelado.' }, 200);
    else if (r === 'PASSOU') await bot({ text: 'Esse horário já passou, então não dá mais para cancelar por aqui.' }, 200);
    else await bot({ text: 'Não consegui cancelar agora. Tente de novo ou fale direto com o estabelecimento.' }, 200);
  };

  const manter = async () => { user('Não, manter'); await menu('Tudo certo, seu horário continua marcado. Posso ajudar em mais alguma coisa?'); };

  const Chip = ({ icon, label, onClick, danger }: { icon?: ReactNode; label: string; onClick: () => void; danger?: boolean }) => (
    <button type="button" onClick={onClick}
      className="flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition active:scale-95"
      style={danger ? { background: 'rgba(239,68,68,0.14)', color: '#ef4444' } : { background: soft, color: text, boxShadow: `inset 0 0 0 1px ${line}` }}>
      {icon}{label}
    </button>
  );

  const card = (a: AgendamentoPublico) => (
    <div className="mt-2 space-y-1 rounded-2xl p-3 text-[14px]" style={{ background: light ? '#fff' : 'rgba(0,0,0,0.3)', boxShadow: `inset 0 0 0 1px ${line}` }}>
      <p className="text-[11px] font-bold uppercase tracking-wider opacity-60">Código {fmtCodigo(a.codigo)}</p>
      <p className="font-semibold">{a.servicos}</p>
      <p className="opacity-80">{quando(a.inicio)}{a.profissional ? ` · ${a.profissional}` : ''}</p>
      <p className="font-semibold" style={{ color: a.status === 'cancelado' || a.status === 'expirado' ? '#ef4444' : accent }}>
        {STATUS[a.status as Status] ?? a.status}
      </p>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Chat">
      <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] shadow-2xl sm:h-[640px] sm:rounded-[28px]"
        style={{ background: light ? '#f4f4f5' : '#111113', color: text }}>
        <div className="flex items-center gap-3 border-b px-4 py-3" style={{ borderColor: line, background: light ? '#fff' : '#18181b' }}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full" style={{ background: accent, color: accentText }}>
            {foto ? <img src={foto} alt="" className="h-full w-full object-cover" /> : <MessageCircle className="h-5 w-5" aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold leading-tight">{nome || 'Mensagem'}</p>
            <p className="text-xs opacity-60">Contato, agenda e cancelamento</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95" style={{ background: soft }}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
          {msgs.map(m => (
            <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className="max-w-[85%] px-3.5 py-2.5 text-[15px] leading-snug"
                style={m.from === 'user'
                  ? { background: accent, color: accentText, borderRadius: bubble, borderBottomRightRadius: 6 }
                  : { background: light ? '#fff' : '#27272a', borderRadius: bubble, borderBottomLeftRadius: 6, boxShadow: light ? `inset 0 0 0 1px ${line}` : undefined }}>
                {m.text}
                {m.ag && card(m.ag)}
              </div>
            </div>
          ))}
          {digitando && (
            <div className="flex justify-start" aria-label="Digitando">
              <div className="flex gap-1 px-4 py-3" style={{ background: light ? '#fff' : '#27272a', borderRadius: bubble, borderBottomLeftRadius: 6 }}>
                {[0, 1, 2].map(i => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-current opacity-40" style={{ animationDelay: `${i * 120}ms` }} />)}
              </div>
            </div>
          )}
          <div ref={fimRef} />
        </div>

        <div className="border-t px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-3" style={{ borderColor: line, background: light ? '#fff' : '#18181b' }}>
          {step === 'menu' && !digitando && (
            <div className="flex flex-wrap gap-2">
              <Chip icon={<UserPlus className="h-4 w-4" />} label="Salvar contato" onClick={salvar} />
              {productId && <Chip icon={<CalendarSearch className="h-4 w-4" />} label="Consultar minha agenda" onClick={pedirCodigo} />}
              {hasAgenda && <Chip icon={<CalendarCheck className="h-4 w-4" />} label="Agendar um horário" onClick={agendar} />}
            </div>
          )}
          {step === 'achou' && ag && !digitando && (
            <div className="flex flex-wrap gap-2">
              {ativoFuturo(ag) && <Chip danger icon={<XCircle className="h-4 w-4" />} label="Cancelar agendamento" onClick={pedirCancelar} />}
              <Chip label="Voltar ao início" onClick={() => { user('Voltar ao início'); void menu('Claro! O que mais posso fazer por você?'); }} />
            </div>
          )}
          {step === 'confirma' && !digitando && (
            <div className="flex flex-wrap gap-2">
              <Chip danger label="Sim, cancelar" onClick={confirmarCancelar} />
              <Chip label="Não, manter" onClick={manter} />
            </div>
          )}
          {step === 'codigo' && (
            <div className="flex items-center gap-2">
              <input
                value={fmtCodigo(codigo)} onChange={e => setCodigo(normCodigo(e.target.value))}
                onKeyDown={e => { if (e.key === 'Enter') void enviarCodigo(); }}
                autoFocus autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={CODIGO_LEN + 1}
                aria-label="Código do agendamento" placeholder="AB3K-9XQ2"
                className="h-12 min-w-0 flex-1 px-4 text-base font-semibold uppercase tracking-widest outline-none placeholder:opacity-40 focus:ring-2"
                style={{ background: soft, borderRadius: 999, color: text, ['--tw-ring-color' as string]: accent }} />
              <button type="button" onClick={() => void enviarCodigo()} disabled={normCodigo(codigo).length < CODIGO_LEN} aria-label="Enviar código"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition active:scale-95 disabled:opacity-40"
                style={{ background: accent, color: accentText }}>
                <Send className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
