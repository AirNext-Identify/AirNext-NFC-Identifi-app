import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Bot, CheckCircle2, Info, Send, Trash2 } from 'lucide-react';
import { cn } from '@/lib/adminUtils';
import { SUGGESTED_QUESTIONS, answerQuestion, buildInsights, type AgentAnswer, type AgentContext, type AgentTab, type Level } from '@/lib/financeiroAgent';
import { Panel, btn, input } from './FinanceiroUi';

interface Props {
  ctx: AgentContext;
  onGoTo: (tab: AgentTab) => void;
}

const LEVEL_STYLE: Record<Level, { box: string; icon: React.ElementType; color: string; label: string }> = {
  alerta: { box: 'border-red-500/40 bg-red-500/[0.07]', icon: AlertTriangle, color: 'text-red-300', label: 'Alerta' },
  atencao: { box: 'border-orange-500/40 bg-orange-500/[0.07]', icon: AlertTriangle, color: 'text-orange-300', label: 'Atenção' },
  info: { box: 'border-zinc-800 bg-zinc-950/50', icon: Info, color: 'text-sky-300', label: 'Info' },
  ok: { box: 'border-emerald-500/40 bg-emerald-500/[0.07]', icon: CheckCircle2, color: 'text-emerald-300', label: 'Ok' },
};

interface Msg { id: number; q: string; a: AgentAnswer }

/** Agente de caixa: analisa os números sozinho e responde perguntas. Roda no navegador, só com os seus dados. */
export function FinanceiroAgente({ ctx, onGoTo }: Props) {
  const insights = useMemo(() => buildInsights(ctx), [ctx]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const idRef = useRef(0);

  const ask = (question: string) => {
    const q = question.trim();
    if (!q) return;
    idRef.current += 1;
    setMsgs((prev) => [...prev, { id: idRef.current, q, a: answerQuestion(q, ctx) }]);
    setText('');
  };

  return (
    <>
      <Panel title="O que o agente encontrou">
        <div className="space-y-3">
          {insights.map((i) => {
            const st = LEVEL_STYLE[i.level];
            const Icon = st.icon;
            return (
              <div key={i.id} className={cn('flex flex-wrap items-start gap-3 rounded-xl border p-3 sm:p-4', st.box)}>
                <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', st.color)} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-zinc-100"><span className={cn('mr-2 text-[11px] font-medium uppercase tracking-wider', st.color)}>{st.label}</span>{i.title}</p>
                  <p className="mt-0.5 text-sm text-zinc-400">{i.detail}</p>
                </div>
                {i.action && (
                  <button onClick={() => onGoTo(i.action!.tab)} className={cn(btn, 'text-xs')}>{i.action.label} <ArrowRight className="h-3.5 w-3.5" /></button>
                )}
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel
        title="Pergunte ao agente"
        action={msgs.length > 0 ? <button onClick={() => setMsgs([])} className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300"><Trash2 className="h-3.5 w-3.5" /> Limpar conversa</button> : undefined}
      >
        <div className="mb-3 flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button key={q} onClick={() => ask(q)} className="rounded-full border border-zinc-800 bg-zinc-950/50 px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-neon-500/50 hover:text-neon-300">{q}</button>
          ))}
        </div>

        {msgs.length > 0 && (
          <div className="mb-4 max-h-[26rem] space-y-4 overflow-y-auto pr-1">
            {msgs.map((m) => (
              <div key={m.id} className="space-y-2">
                <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-zinc-800 px-3.5 py-2 text-sm text-zinc-100">{m.q}</p>
                <div className="flex items-start gap-2">
                  <Bot className="mt-1 h-5 w-5 shrink-0 text-neon-300" />
                  <div className="max-w-[90%] rounded-2xl rounded-tl-md border border-zinc-800 bg-zinc-950/50 px-3.5 py-2.5 text-sm text-zinc-200">
                    <p>{m.a.text}</p>
                    {m.a.bullets && m.a.bullets.length > 0 && (
                      <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-zinc-400">{m.a.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <input
            className={input}
            value={text}
            maxLength={200}
            placeholder="Ex.: quanto dei de desconto?"
            aria-label="Pergunta para o agente de caixa"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') ask(text); }}
          />
          <button onClick={() => ask(text)} disabled={!text.trim()} aria-label="Enviar pergunta" className="inline-flex items-center justify-center rounded-xl bg-neon-500 px-4 text-white transition-opacity hover:opacity-90 disabled:opacity-40"><Send className="h-4 w-4" /></button>
        </div>
        <p className="mt-3 text-xs text-zinc-500">O agente roda no próprio painel e usa só os dados do seu financeiro: nada é enviado para fora.</p>
      </Panel>
    </>
  );
}
