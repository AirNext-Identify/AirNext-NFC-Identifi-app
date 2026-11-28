import { useState } from 'react';
import { Copy, Check, ShieldCheck, AlertCircle } from 'lucide-react';
import { cn, formatDateTime } from '@/lib/adminUtils';
import { Badge } from '@/components/admin/ui/Badge';
import type { Product, Customer } from '@/types/admin';

/** Dados lidos de um chip encostado no celular (serial + registros NDEF). */
export interface ChipReadInfo {
  serialNumber: string;
  records: { recordType: string; data: string }[];
}

interface Row {
  key: string;
  label: string;
  value: string;
  mono?: boolean;
  strong?: boolean;
  copy?: boolean;
}

function buildRows(opts: {
  product: Product;
  lotCode?: string;
  customer?: Customer;
  serial?: string;
  chipUrl?: string;
  lastProgrammedSerial?: string;
}): Row[] {
  const { product: p, lotCode, customer, serial, chipUrl, lastProgrammedSerial } = opts;
  const serialKnown = !!serial && serial !== 'desconhecido';
  const rows: Row[] = [
    { key: 'activation', label: 'Código de ativação', value: p.activationCode || '—', mono: true, strong: true, copy: true },
    { key: 'internal', label: 'Código interno', value: p.internalCode || '—', mono: true, copy: true },
    { key: 'lot', label: 'Lote', value: lotCode || 'Sem lote' },
    { key: 'status', label: 'Status do produto', value: p.status },
    { key: 'line', label: 'Linha', value: p.productLine === 'GOOGLE' ? 'Google (plaquinha de avaliações)' : 'Padrão (perfil AirNext)' },
  ];
  if (p.type) rows.push({ key: 'type', label: 'Tipo', value: String(p.type) });
  rows.push(
    { key: 'url', label: 'URL gravada no chip', value: chipUrl || p.nfcUrl || '—', mono: true, copy: true },
    { key: 'uuid', label: 'UUID do produto', value: p.uuid || '—', mono: true, copy: true },
    {
      key: 'serial',
      label: 'Serial (UID) do chip',
      value: serialKnown ? serial! : lastProgrammedSerial || 'Não informado pelo navegador',
      mono: serialKnown || !!lastProgrammedSerial,
      copy: serialKnown || !!lastProgrammedSerial,
    },
    { key: 'prog', label: 'Gravado em', value: formatDateTime(p.programmedAt) },
    { key: 'by', label: 'Gravado por', value: p.programmedBy || '—' },
    { key: 'created', label: 'Produto criado em', value: formatDateTime(p.createdAt) },
  );
  if (p.activatedAt) rows.push({ key: 'act', label: 'Ativado em', value: formatDateTime(p.activatedAt) });
  if (p.expiresAt) rows.push({ key: 'exp', label: 'Validade até', value: formatDateTime(p.expiresAt) });
  if (customer) {
    rows.push({ key: 'cust', label: 'Cliente', value: customer.name || '—' });
    if (customer.email) rows.push({ key: 'email', label: 'E-mail do cliente', value: customer.email, copy: true });
    if (customer.phone) rows.push({ key: 'phone', label: 'Telefone do cliente', value: customer.phone, copy: true });
  } else if (p.customerId) {
    rows.push({ key: 'cust', label: 'Cliente', value: 'Vinculado (dados não carregados)' });
  } else {
    rows.push({ key: 'cust', label: 'Cliente', value: 'Ainda não ativado por nenhum cliente' });
  }
  return rows;
}

export function chipInfoToText(rows: Row[]): string {
  return ['DADOS DO CHIP — AirNext', '', ...rows.map((r) => `${r.label}: ${r.value}`)].join('\n');
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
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
 * Resultado do "Ler chip": se o chip pertence a um produto cadastrado, mostra
 * todos os detalhes (código, lote, status, URL, serial, cliente...). Se o chip
 * não está cadastrado, avisa e mostra só o que foi lido fisicamente.
 */
export function ChipInfoCard({
  info,
  product,
  lotCode,
  customer,
  chipUuid,
  lastProgrammedSerial,
}: {
  info: ChipReadInfo;
  product?: Product;
  lotCode?: string;
  customer?: Customer;
  /** UUID extraído do link lido no chip (mesmo quando não existe produto com ele). */
  chipUuid?: string | null;
  lastProgrammedSerial?: string;
}) {
  const [copied, setCopied] = useState('');
  const flash = (key: string) => {
    setCopied(key);
    window.setTimeout(() => setCopied((c) => (c === key ? '' : c)), 1600);
  };
  const copy = async (key: string, text: string) => {
    if (await copyToClipboard(text)) flash(key);
  };

  const chipUrl = info.records.find((r) => r.recordType === 'url' || /\/n\//.test(r.data))?.data;

  if (!product) {
    return (
      <div className="mt-3 space-y-2 rounded-xl bg-zinc-950 p-3 text-xs text-zinc-300">
        <div className="flex items-start gap-2 rounded-lg border border-orange-500/30 bg-orange-500/10 p-2.5 text-orange-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {chipUuid
              ? 'Este chip tem um link AirNext, mas nenhum produto cadastrado no painel tem esse UUID.'
              : info.records.length === 0
              ? 'Chip vazio — ainda não gravado nem cadastrado.'
              : 'Chip não cadastrado: o conteúdo gravado não é um link de produto AirNext.'}
          </p>
        </div>
        <p>Serial: <span className="font-mono text-emerald-300">{info.serialNumber}</span></p>
        {chipUuid && <p className="break-all">UUID lido: <span className="font-mono text-zinc-200">{chipUuid}</span></p>}
        {info.records.map((r, i) => (
          <p key={i} className="break-all">
            <span className="text-zinc-500">{r.recordType}:</span> {r.data || '(vazio)'}
          </p>
        ))}
      </div>
    );
  }

  const rows = buildRows({ product, lotCode, customer, serial: info.serialNumber, chipUrl, lastProgrammedSerial });

  return (
    <div className="mt-3 rounded-xl border border-emerald-500/30 bg-zinc-950 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <p className="text-sm font-semibold text-emerald-300">Chip cadastrado</p>
          <Badge colorClass="bg-zinc-500/10 text-zinc-400">{product.status}</Badge>
        </div>
        <button
          type="button"
          onClick={() => copy('all', chipInfoToText(rows))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
        >
          {copied === 'all' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied === 'all' ? 'Copiado!' : 'Copiar tudo'}
        </button>
      </div>
      <dl className="divide-y divide-zinc-800/80">
        {rows.map((r) => (
          <div key={r.key} className="flex items-start justify-between gap-3 py-2">
            <div className="min-w-0">
              <dt className="text-[10px] uppercase tracking-widest text-zinc-600">{r.label}</dt>
              <dd className={cn('break-all text-zinc-200', r.mono ? 'font-mono text-xs' : 'text-sm', r.strong && 'text-base font-bold text-emerald-300')}>
                {r.value}
              </dd>
            </div>
            {r.copy && (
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
    </div>
  );
}
