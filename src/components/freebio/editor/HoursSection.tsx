import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';

import { computeOpenStatus, DAY_NAMES, resolveHours, TIMEZONES, type HoursDay, type HoursMode } from '../../../lib/bioExtras';
import type { BioDraft } from './useBioDraft';
import { Block, Field, Panel, Segmented, Toggle, inputCls } from './ui';

const timeCls = `${inputCls} !w-[7.5rem] !px-3 !py-2 text-center tabular-nums`;
/** Ordem de exibição: segunda a domingo. */
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function HoursSection({ d }: { d: BioDraft }) {
  const { data, setLayout, pro } = d;
  const raw = data.__layout?.hours;
  const h = useMemo(() => resolveHours(raw), [raw]);
  const status = computeOpenStatus({ ...h, enabled: true });

  if (!pro) {
    return (
      <Panel title="Horário de atendimento" description="Mostre se você está aberto agora e a tabela da semana.">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-[#4DB5FF]/30 bg-[#4DB5FF]/10 p-4">
          <Lock className="h-5 w-5 shrink-0 text-[#7CC8FF]" aria-hidden="true" />
          <p className="min-w-0 flex-1 basis-48 text-sm font-semibold text-[#D6EDFF]">O horário de atendimento é um recurso do Pro.</p>
          <Link to="/dashboard/pro" className="inline-flex min-h-[44px] items-center rounded-xl bg-[#4DB5FF] px-4 text-sm font-bold text-zinc-900 hover:bg-[#7CC8FF]">Assinar o Pro</Link>
        </div>
      </Panel>
    );
  }

  const save = (patch: Partial<typeof h>) => setLayout({ hours: { ...(raw || {}), ...patch } });
  const setDay = (day: number, p: Partial<HoursDay>) => save({ days: h.days.map(x => (x.day === day ? { ...x, ...p } : x)) });
  const copyMonToWeekdays = () => {
    const mon = h.days[1];
    save({ days: h.days.map(x => (x.day >= 1 && x.day <= 5 ? { ...x, open: mon.open, close: mon.close, closed: mon.closed } : x)) });
  };

  return (
    <Panel title="Horário de atendimento" description="Aparece abaixo da bio com o selo Aberto ou Fechado, calculado na hora certa do seu fuso.">
      <Block>
        <Toggle label="Mostrar horário na página" hint="Desligado, ele fica salvo mas não aparece." checked={h.enabled} onChange={v => save({ enabled: v })} />
      </Block>

      {h.enabled && (
        <>
          <Block title="Como mostrar">
            <Segmented<HoursMode>
              label="Tipo de horário"
              value={h.mode}
              options={[{ id: 'week', name: 'Por dia' }, { id: 'always', name: '24 horas' }, { id: 'text', name: 'Só texto' }]}
              onChange={v => save({ mode: v })}
            />
            {h.mode !== 'text' && (
              <Field label="Fuso horário" htmlFor="hr-tz">
                <select id="hr-tz" className={inputCls} value={h.tz} onChange={e => save({ tz: e.target.value })}>
                  {TIMEZONES.map(z => <option key={z.id} value={z.id} className="bg-zinc-900">{z.name}</option>)}
                </select>
              </Field>
            )}
          </Block>

          {h.mode === 'week' && (
            <Block title="Dias e horários" hint="Se fechar depois da meia-noite, use um horário de fechamento menor que o de abertura (ex.: 18:00 às 02:00).">
              <ul className="space-y-2.5">
                {ORDER.map(day => {
                  const x = h.days[day];
                  return (
                    <li key={day} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-white/10 bg-black/20 p-2.5">
                      <span className="w-20 shrink-0 text-sm font-bold text-white">{DAY_NAMES[day]}</span>
                      <div className={`flex flex-1 flex-wrap items-center gap-2 ${x.closed ? 'opacity-40' : ''}`}>
                        <input type="time" aria-label={`${DAY_NAMES[day]}: abre às`} disabled={x.closed} className={timeCls} value={x.open} onChange={e => e.target.value && setDay(day, { open: e.target.value })} />
                        <span className="text-xs text-zinc-500" aria-hidden="true">às</span>
                        <input type="time" aria-label={`${DAY_NAMES[day]}: fecha às`} disabled={x.closed} className={timeCls} value={x.close} onChange={e => e.target.value && setDay(day, { close: e.target.value })} />
                      </div>
                      <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-semibold text-zinc-300">
                        <input type="checkbox" className="h-4 w-4 accent-white" checked={x.closed} onChange={e => setDay(day, { closed: e.target.checked })} />
                        Fechado
                      </label>
                    </li>
                  );
                })}
              </ul>
              <button type="button" onClick={copyMonToWeekdays} className="min-h-[40px] rounded-xl border border-white/15 px-3 text-[13px] font-semibold text-zinc-200 hover:bg-white/5">
                Copiar horário de segunda para terça a sexta
              </button>
            </Block>
          )}

          {h.mode === 'text' && (
            <Block title="Texto do horário">
              <Field label="Mensagem" hint={`${h.text.length}/160`} htmlFor="hr-text">
                <textarea id="hr-text" rows={3} maxLength={160} className={inputCls} value={h.text} onChange={e => save({ text: e.target.value })} placeholder="Ex.: Atendimento com hora marcada, de segunda a sábado" />
              </Field>
            </Block>
          )}

          {status && (
            <p className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-300">
              <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${status.open ? 'bg-emerald-400' : 'bg-red-400'}`} />
              Agora, na sua página: <strong className="text-white">{status.label}</strong>
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
