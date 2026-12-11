import { useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { useAlertPrefs } from '@/lib/useAlertPrefs';

const OFF_KEY = 'airnext:alert-pill-off';

/** Botãozinho "Ativar som e avisos": é o toque que o navegador exige para liberar o som e a notificação. */
export function AlertsPermissionPill({ className = '' }: { className?: string }) {
  const { unlocked, permission, enable } = useAlertPrefs();
  const [off, setOff] = useState(() => { try { return localStorage.getItem(OFF_KEY) === '1'; } catch { return false; } });
  const needs = !unlocked || permission === 'default';
  if (!needs || off) return null;
  return (
    <div className={`fixed bottom-4 right-4 z-[90] flex items-center gap-1 rounded-full border border-[#7dd3fc] bg-[#ffffff] py-1 pl-3 pr-1 text-[#0c4a6e] shadow-xl ${className}`}>
      <button onClick={() => void enable()} className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-bold"><BellRing className="h-4 w-4 text-[#0284c7]" />Ativar som e avisos</button>
      <button aria-label="Dispensar" onClick={() => { try { localStorage.setItem(OFF_KEY, '1'); } catch { /* ignora */ } setOff(true); }} className="rounded-full p-2 opacity-50 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
    </div>
  );
}
