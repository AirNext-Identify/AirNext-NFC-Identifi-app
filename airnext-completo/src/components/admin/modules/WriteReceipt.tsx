import { useState } from 'react';
import { Copy, Check, Download, ClipboardList } from 'lucide-react';
import { cn, formatDateTime } from '@/lib/adminUtils';

/** Como a gravação aconteceu (vem de `writeNFCUrl`). */
export type WriteStrategy = 'direct' | 'retry' | 'formatted';

/** Tudo o que foi gravado no chip, guardado no momento da gravação. */
export interface WriteReceiptData {
  activationCode: string;
  internalCode: string;
  uuid: string;
  lotCode?: string;
  /** URL exata enviada ao chip (registro NDEF do tipo "url"). */
  url: string;
  /** Serial (UID) do chip; 'desconhecido' quando o navegador não informou. */
  serialNumber?: string;
  /** ISO da hora em que o Chrome confirmou o write(). */
  writtenAt: string;
  strategy?: WriteStrategy;
}

const STRATEGY_LABEL: Record<WriteStrategy, string> = {
  direct: 'Gravação direta (1ª tentativa)',
  retry: 'Gravou na 2ª tentativa',
  formatted: 'Chip foi formatado antes de gravar',
};

function buildRows(d: WriteReceiptData) {
  const serialKnown = !!d.serialNumber && d.serialNumber !== 'desconhecido';
  const bytes = new TextEncoder().encode(d.url).length;
  return [
    { key: 'activation', label: 'Código de ativação', value: d.activationCode, mono: true, strong: true },
    { key: 'internal', label: 'Código interno', value: d.internalCode, mono: true },
    { key: 'lot', label: 'Lote', value: d.lotCode || 'Sem lote' },
    { key: 'url', label: 'URL gravada no chip', value: d.url, mono: true },
    { key: 'uuid', label: 'UUID do produto', value: d.uuid, mono: true },
    {
      key: 'serial',
      label: 'Serial (UID) do chip',
      value: serialKnown ? d.serialNumber! : 'Não informado pelo navegador',
      mono: serialKnown,
      copy: serialKnown,
    },
    { key: 'date', label: 'Gravado em', value: formatDateTime(d.writtenAt) },
    { key: 'format', label: 'Formato', value: `NDEF • registro URL • ${bytes} bytes de URL` },
    ...(d.strategy ? [{ key: 'how', label: 'Como gravou', value: STRATEGY_LABEL[d.strategy] }] : []),
  ];
}

export function receiptToText(d: WriteReceiptData): string {
  const lines = buildRows(d).map((r) => `${r.label}: ${r.value}`);
  return ['GRAVAÇÃO NFC — AirNext', '', ...lines].join('\n');
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback para contextos sem Clipboard API (HTTP, WebView).
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Resumo completo da gravação do chip: o que o operador precisa anotar
 * (código de ativação, URL, serial, lote, data) com botão de copiar em cada
 * campo, "Copiar tudo" e "Baixar .txt".
 *
 * Importante: os dados são os que o Chrome confirmou ter gravado (write()).
 * Não há releitura aqui — reler o chip fazia o Android abrir o link no
 * navegador. Para conferir o conteúdo físico depois, use "Ler chip".
 */
export function WriteReceipt({ data, className }: { data: WriteReceiptData; className?: string }) {
  const [copied, setCopied] = useState('');
  const rows = buildRows(data);

  const flash = (key: string) => {
    setCopied(key);
    window.setTimeout(() => setCopied((c) => (c === key ? '' : c)), 1600);
  };

  const copy = async (key: string, text: string) => {
    if (await copyToClipboard(text)) flash(key);
  };

  const download = () => {
    const blob = new Blob([receiptToText(data)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gravacao-${data.activationCode || data.internalCode}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={cn('rounded-xl border border-zinc-800 bg-zinc-950/70 p-3', className)}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-zinc-500">
          <ClipboardList className="h-3.5 w-3.5" aria-hidden /> Dados da gravação
        </p>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => copy('all', receiptToText(data))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
          >
            {copied === 'all' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied === 'all' ? 'Copiado!' : 'Copiar tudo'}
          </button>
          <button
            type="button"
            onClick={download}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" /> Baixar .txt
          </button>
        </div>
      </div>

      <dl className="divide-y divide-zinc-800/80">
        {rows.map((r) => (
          <div key={r.key} className="flex items-start justify-between gap-3 py-2">
            <div className="min-w-0">
              <dt className="text-[10px] uppercase tracking-widest text-zinc-600">{r.label}</dt>
              <dd
                className={cn(
                  'break-all text-zinc-200',
                  r.mono ? 'font-mono text-xs' : 'text-sm',
                  r.strong && 'text-base font-bold text-emerald-300'
                )}
              >
                {r.value}
              </dd>
            </div>
            {('copy' in r ? r.copy : r.mono) && (
              <button
                type="button"
                onClick={() => copy(r.key, r.value)}
                aria-label={`Copiar ${r.label}`}
                className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              >
                {copied === r.key ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        ))}
      </dl>

      <p className="mt-2 text-[11px] leading-snug text-zinc-600">
        Dados confirmados pelo Chrome no momento da gravação. O chip não é relido aqui para o Android não abrir o link.
      </p>
    </div>
  );
}
