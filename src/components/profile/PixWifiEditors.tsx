import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Wallet, Wifi, ClipboardPaste, Check, AlertTriangle, Eye, EyeOff, Copy, Image as ImageIcon, Sparkles, Lock, Unlock, EyeOff as Hidden } from 'lucide-react';
import { detectPixKey, buildPixPayload, parsePixPayload } from '../../lib/pix';
import { buildWifiPayload, parseWifiPayload, WIFI_COLORS, normalizeWifiColor, readableOn, type WifiSecurity } from '../../lib/wifi';

/** Campo grande (altura ≥ 56px, fonte 16px para o iPhone não dar zoom). */
const big =
  'w-full h-14 bg-white/[0.05] border border-white/10 rounded-2xl px-4 text-white text-base placeholder:text-zinc-600 hover:border-white/20 focus:outline-none focus:ring-4 focus:ring-white/10 focus:border-white/40 transition-all';
const pill =
  'h-14 min-w-0 px-2 rounded-2xl border text-[13px] font-bold flex items-center justify-center gap-1.5 transition-all active:scale-[0.97]';
const ghostBtn =
  'h-14 min-w-0 px-4 rounded-2xl border border-white/20 bg-white/[0.04] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-white/10 active:scale-[0.97] transition-all';

async function readClipboard(): Promise<string> {
  try { return (await navigator.clipboard.readText()) || ''; } catch { return ''; }
}

/* ═════════════════════════ PIX ═════════════════════════ */
interface PixEditorProps {
  value: string;
  onChange: (v: string) => void;
  city: string;
  onCityChange: (v: string) => void;
  receiverName: string;
  qrImage: string;
  onUploadQr: () => void;
  onRemoveQr: () => void;
}

export function PixEditor({ value, onChange, city, onCityChange, receiverName, qrImage, onUploadQr, onRemoveQr }: PixEditorProps) {
  const [note, setNote] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);
  const [copied, setCopied] = useState<'key' | 'payload' | null>(null);
  const info = detectPixKey(value);
  const payload = info.valid ? buildPixPayload(value, receiverName, city) : null;

  /** Tudo que entra (digitado, colado, botão Colar) passa por aqui. */
  const handleIncoming = (raw: string, fromPaste = false) => {
    const parsed = parsePixPayload(raw);
    if (parsed) {
      if (parsed.key) {
        onChange(detectPixKey(parsed.key).formatted);
        if (parsed.city && !city) onCityChange(parsed.city);
        setNote({ type: 'ok', text: 'Pix copia e cola reconhecido! Pegamos a sua chave automaticamente.' });
      } else {
        setNote({ type: 'warn', text: 'Esse copia e cola é de cobrança única (dinâmico). Cole a sua chave Pix (CPF, celular, e-mail…) para um QR que sirva sempre.' });
      }
      return;
    }
    setNote(null);
    const d = detectPixKey(raw);
    onChange(fromPaste && d.valid ? d.formatted : raw);
    if (fromPaste && d.valid) setNote({ type: 'ok', text: `${d.label} reconhecido e formatado.` });
  };

  const copy = async (what: 'key' | 'payload') => {
    try { await navigator.clipboard.writeText(what === 'key' ? info.normalized : payload || ''); } catch { /* ignore */ }
    setCopied(what);
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <section className="rounded-[28px] border border-emerald-400/25 bg-gradient-to-br from-emerald-500/[0.14] to-emerald-500/[0.02] p-5 sm:p-7 space-y-6 shadow-[0_20px_50px_-24px_rgba(16,185,129,0.45)]">
      <header className="flex items-start gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-400 text-black shadow-lg shadow-emerald-500/30"><Wallet className="h-7 w-7" /></div>
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-tight text-white">Receber via Pix</h3>
          <p className="mt-1 text-sm leading-snug text-zinc-300">Cole sua chave ou o “Pix copia e cola” do banco. A gente descobre o resto.</p>
        </div>
      </header>

      <div className="space-y-3">
        <label className="block text-sm font-semibold text-zinc-200">Sua chave Pix</label>
        <div className="flex gap-2.5">
          <input
            value={value}
            onChange={e => handleIncoming(e.target.value)}
            onPaste={e => { e.preventDefault(); handleIncoming(e.clipboardData.getData('text'), true); }}
            onBlur={() => { if (info.valid) onChange(info.formatted); }}
            placeholder="CPF, CNPJ, celular, e-mail ou chave aleatória"
            autoComplete="off" autoCapitalize="off" spellCheck={false}
            className={big}
            aria-label="Chave Pix"
          />
          <button type="button" onClick={async () => { const t = await readClipboard(); if (t) handleIncoming(t, true); else setNote({ type: 'warn', text: 'Não consegui ler a área de transferência. Toque no campo e cole.' }); }}
            className="h-14 w-14 shrink-0 rounded-2xl bg-emerald-400 text-black flex items-center justify-center shadow-lg shadow-emerald-500/25 active:scale-95 transition-all" aria-label="Colar da área de transferência">
            <ClipboardPaste className="h-6 w-6" />
          </button>
        </div>

        {value.trim() && (
          <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold ${info.valid ? 'text-emerald-300' : 'text-orange-300'}`}>
            {info.valid ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            <span>{info.valid ? `${info.label} válido` : info.label || 'Confira a chave'}</span>
            {info.valid && info.type === 'phone' && <span className="text-xs font-normal text-zinc-400">· enviado como {info.normalized}</span>}
          </div>
        )}
        {note && <p className={`text-sm leading-snug rounded-2xl px-4 py-3 ${note.type === 'ok' ? 'bg-emerald-500/15 text-emerald-200' : 'bg-orange-500/15 text-orange-200'}`}>{note.text}</p>}
      </div>

      {(info.valid || qrImage) && (
        <div className="rounded-3xl bg-black/25 p-5 flex flex-col items-center gap-5 min-w-0">
          <div className="rounded-2xl bg-white p-3 shadow-lg">
            {qrImage
              ? <img src={qrImage} alt="QR Code do Pix" className="h-44 w-44 object-contain" />
              : <QRCodeSVG value={payload || value} size={176} fgColor="#0a0a0a" />}
          </div>
          <p className="text-sm text-zinc-300 text-center leading-snug flex items-start justify-center gap-2"><Sparkles className="mt-0.5 h-4 w-4 shrink-0" /><span>É assim que seus clientes vão ver. O app do banco lê direto.</span></p>
          {info.valid && (
            <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => copy('key')} className={ghostBtn}>{copied === 'key' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied === 'key' ? 'Chave copiada' : 'Copiar chave'}</button>
              {payload && <button type="button" onClick={() => copy('payload')} className={ghostBtn}>{copied === 'payload' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied === 'payload' ? 'Copiado' : 'Copia e cola'}</button>}
            </div>
          )}
        </div>
      )}

      <details className="group rounded-2xl border border-white/10 bg-white/[0.03]">
        <summary className="cursor-pointer list-none px-5 py-4 text-sm font-bold text-zinc-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 min-h-[60px]">
          <span>Opções avançadas</span> <span className="text-xs font-normal text-zinc-400 group-open:hidden">cidade e QR do banco</span>
        </summary>
        <div className="px-5 pb-5 space-y-4">
          <label className="block">
            <span className="block text-sm font-semibold text-zinc-200">Cidade do recebedor <span className="font-normal text-zinc-400">(aparece no app do banco)</span></span>
            <input value={city} maxLength={15} onChange={e => onCityChange(e.target.value)} placeholder="Ex: Balneário Camboriú" className={big + ' mt-2'} />
          </label>
          {qrImage ? (
            <div className="flex items-center gap-3">
              <img src={qrImage} alt="" className="h-16 w-16 rounded-xl object-contain bg-white p-1" />
              <button type="button" onClick={onRemoveQr} className="min-h-[48px] px-2 text-sm font-semibold text-red-400">Remover e usar QR automático</button>
            </div>
          ) : (
            <button type="button" onClick={onUploadQr} className="w-full h-14 rounded-2xl border-2 border-dashed border-white/15 hover:border-emerald-400/40 flex items-center justify-center gap-2 text-sm font-semibold text-zinc-300 active:scale-[0.98] transition-all">
              <ImageIcon className="h-5 w-5" />Prefiro enviar o print do QR do banco
            </button>
          )}
        </div>
      </details>
    </section>
  );
}

/* ═════════════════════════ WI-FI ═════════════════════════ */
interface WifiEditorProps {
  ssid: string; onSsid: (v: string) => void;
  password: string; onPassword: (v: string) => void;
  security: WifiSecurity; onSecurity: (v: WifiSecurity) => void;
  hidden: boolean; onHidden: (v: boolean) => void;
  color: string; onColor: (v: string) => void;
  qrImage: string; onUploadQr: () => void; onRemoveQr: () => void;
}

const IOS_BLUE = '#4DB5FF';
const iosGroup = 'rounded-2xl bg-white/[0.05] border border-white/[0.08] divide-y divide-white/[0.08] overflow-hidden';
const iosInput = 'w-full bg-transparent text-right text-[17px] text-white placeholder:text-zinc-600 focus:outline-none';

export function WifiEditor(p: WifiEditorProps) {
  const [show, setShow] = useState(false);
  const [note, setNote] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);
  const ready = !!p.ssid.trim() && (p.security === 'nopass' || !!p.password);
  const color = normalizeWifiColor(p.color);
  const fg = readableOn(color);
  const isPreset = WIFI_COLORS.some(c => c.value.toLowerCase() === color.toLowerCase());

  const applyText = (raw: string): boolean => {
    const w = parseWifiPayload(raw);
    if (!w) return false;
    p.onSsid(w.ssid); p.onPassword(w.password); p.onSecurity(w.security); p.onHidden(w.hidden);
    setNote({ type: 'ok', text: 'QR do Wi-Fi reconhecido. Nome, senha e segurança preenchidos.' });
    return true;
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 space-y-6">
      <header className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-ap-btn"><Wifi className="h-[22px] w-[22px] text-ap-btn-fg" /></span>
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold leading-tight text-white">Wi-Fi</h3>
          <p className="text-[13px] leading-snug text-zinc-400">Clientes conectam pelo QR Code, sem digitar a senha.</p>
        </div>
      </header>

      <button type="button" onClick={async () => { const t = await readClipboard(); if (!t || !applyText(t)) setNote({ type: 'warn', text: 'Não encontrei dados de Wi-Fi na área de transferência.' }); }}
        className="w-full min-h-[50px] rounded-[14px] px-4 text-[17px] font-semibold text-white flex items-center justify-center gap-2 active:opacity-70 transition-opacity"
        style={{ backgroundColor: IOS_BLUE }}>
        <ClipboardPaste className="h-5 w-5 shrink-0" /><span className="truncate">Colar dados do QR do roteador</span>
      </button>
      {note && <p className={`text-[13px] leading-snug rounded-xl px-4 py-3 ${note.type === 'ok' ? 'bg-emerald-500/15 text-emerald-200' : 'bg-orange-500/15 text-orange-200'}`}>{note.text}</p>}

      {/* Lista agrupada, como em Ajustes do iOS */}
      <div className={iosGroup}>
        <label className="flex items-center gap-4 px-4 min-h-[52px]">
          <span className="shrink-0 text-[17px] text-white">Rede</span>
          <input value={p.ssid} onChange={e => p.onSsid(e.target.value)}
            onPaste={e => { const t = e.clipboardData.getData('text'); if (applyText(t)) e.preventDefault(); }}
            placeholder="Nome da rede" autoCapitalize="off" autoCorrect="off" spellCheck={false} className={iosInput} />
        </label>
        {p.security !== 'nopass' && (
          <div className="flex items-center gap-3 px-4 min-h-[52px]">
            <span className="shrink-0 text-[17px] text-white">Senha</span>
            <input type={show ? 'text' : 'password'} value={p.password} onChange={e => p.onPassword(e.target.value)}
              placeholder="Obrigatória" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} className={iosInput} />
            <button type="button" onClick={() => setShow(s => !s)} className="flex h-11 w-9 shrink-0 items-center justify-center text-zinc-400 active:opacity-60" aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
              {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 px-4 min-h-[52px]">
          <span className="text-[17px] text-white">Rede oculta</span>
          <IosSwitch checked={p.hidden} onChange={p.onHidden} label="Rede oculta" />
        </div>
      </div>

      {/* Controle segmentado */}
      <div>
        <p className="mb-2 px-1 text-[13px] text-zinc-400">Segurança</p>
        <div role="radiogroup" aria-label="Segurança" className="grid grid-cols-3 rounded-[10px] bg-white/[0.08] p-0.5">
          {([['WPA', 'WPA/WPA2'], ['WEP', 'WEP'], ['nopass', 'Sem senha']] as const).map(([id, label]) => (
            <button key={id} type="button" role="radio" aria-checked={p.security === id} onClick={() => p.onSecurity(id)}
              className={`min-h-[36px] rounded-[8px] text-[13px] font-semibold transition-all ${p.security === id ? 'bg-white text-black shadow-sm' : 'text-zinc-300'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Cor do bloco */}
      <div>
        <p className="mb-3 px-1 text-[13px] text-zinc-400">Cor do bloco</p>
        <div className="flex flex-wrap items-center gap-3">
          {WIFI_COLORS.map(c => {
            const on = c.value.toLowerCase() === color.toLowerCase();
            return (
              <button key={c.id} type="button" onClick={() => p.onColor(c.value)} aria-label={c.label} aria-pressed={on}
                className="relative h-11 w-11 rounded-full border border-white/15 active:scale-95 transition-transform"
                style={{ backgroundColor: c.value, boxShadow: on ? `0 0 0 2px #09090b, 0 0 0 4px ${IOS_BLUE}` : undefined }}>
                {on && <Check className="absolute inset-0 m-auto h-5 w-5" style={{ color: readableOn(c.value) }} strokeWidth={3} />}
              </button>
            );
          })}
          <label className="relative h-11 w-11 cursor-pointer overflow-hidden rounded-full border border-white/15 active:scale-95 transition-transform"
            style={{ background: isPreset ? 'conic-gradient(#ff3b30,#FF8A1F,#FF8A1F,#34c759,#00c7be,#4DB5FF,#bf5af2,#FF5A4D,#ff3b30)' : color, boxShadow: !isPreset ? `0 0 0 2px #09090b, 0 0 0 4px ${IOS_BLUE}` : undefined }}>
            <span className="sr-only">Cor personalizada</span>
            <input type="color" value={color} onChange={e => p.onColor(e.target.value.toUpperCase())} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          </label>
        </div>

        {/* Prévia fiel do bloco */}
        <div className="mt-4 rounded-[20px] p-4" style={{ backgroundColor: color, color: fg }}>
          <div className="flex items-center gap-2 text-[13px] font-semibold" style={{ opacity: 0.7 }}><Wifi className="h-4 w-4" />Wi-Fi</div>
          <p className="mt-1 text-[22px] font-bold leading-tight tracking-tight break-words">{p.ssid || 'Nome da rede'}</p>
        </div>
      </div>

      {(ready || p.qrImage) && (
        <div className="rounded-2xl bg-white/[0.04] p-5 flex flex-col items-center gap-4 min-w-0">
          <div className="rounded-[18px] bg-white p-3">
            {p.qrImage
              ? <img src={p.qrImage} alt="QR Code do Wi-Fi" className="h-44 w-44 object-contain" />
              : <QRCodeSVG value={buildWifiPayload(p.ssid, p.password, p.security, p.hidden)} size={176} fgColor="#000000" />}
          </div>
          <p className="text-[13px] text-zinc-400 text-center leading-snug">Aponte a câmera do celular para conectar.</p>
        </div>
      )}

      <div>
        {p.qrImage ? (
          <button type="button" onClick={p.onRemoveQr} className="min-h-[44px] text-[15px] font-medium text-[#FF453A] active:opacity-60">Remover meu QR e usar o automático</button>
        ) : (
          <button type="button" onClick={p.onUploadQr} className="min-h-[44px] flex items-center gap-2 text-[15px] font-medium active:opacity-60" style={{ color: IOS_BLUE }}>
            <ImageIcon className="h-5 w-5" />Enviar o QR do roteador
          </button>
        )}
      </div>
    </section>
  );
}

/** Interruptor no padrão iOS (51×31). */
function IosSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className="relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200"
      style={{ backgroundColor: checked ? '#34C759' : 'rgba(120,120,128,0.36)' }}>
      <span className="absolute top-[2px] left-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.3)] transition-transform duration-200"
        style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }} />
    </button>
  );
}
