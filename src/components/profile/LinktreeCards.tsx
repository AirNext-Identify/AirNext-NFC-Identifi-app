import { useState, type ReactNode } from 'react';
import { Check, Copy, Eye, EyeOff, Maximize2, Minimize2, QrCode, Wifi } from 'lucide-react';
import { BRAND_PATHS } from '../../lib/brandGlyphs';

/**
 * Pix e Wi-Fi como banners inteiros (estilo Linktree): um cartão grande, com cor própria, marca d'água,
 * o QR Code já visível e as ações principais na própria face. Nada de linha que precisa ser aberta primeiro.
 * As props são as mesmas da versão anterior, então o PublicProfile não muda.
 */

const CSS = `
.bn-qr>*{width:100%!important;height:100%!important;max-width:none!important;border-radius:0!important}
@keyframes bnSheen{from{transform:translateX(-130%) skewX(-18deg)}to{transform:translateX(330%) skewX(-18deg)}}
.bn-sheen::after{content:"";position:absolute;inset:0 auto 0 0;width:34%;pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.22),transparent);
  transform:translateX(-130%) skewX(-18deg);animation:bnSheen 1.4s .5s ease-out 1 both}
@media (hover:hover){.bn-sheen:hover::after{animation:bnSheen 1.1s ease-out 1 both}}
@media (prefers-reduced-motion:reduce){.bn-sheen::after{animation:none!important;display:none}}
`;

interface ShellProps {
  radius: string;
  background: string;
  fg: string;
  shadow: string;
  watermark: ReactNode;
  children: ReactNode;
}

function Banner({ radius, background, fg, shadow, watermark, children }: ShellProps) {
  return (
    <div className="bn-sheen relative isolate overflow-hidden p-5" style={{ borderRadius: radius, background, color: fg, boxShadow: shadow }}>
      <style>{CSS}</style>
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 -z-10 -rotate-12 opacity-[0.16]">{watermark}</div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.14), inset 0 1px 0 rgba(255,255,255,0.28)', borderRadius: radius }} />
      {children}
    </div>
  );
}

function PixGlyph({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d={BRAND_PATHS.pix} />
    </svg>
  );
}

/** Selo no rodapé: símbolo + nome, como assinatura do cartão. */
function Seal({ icon, name }: { icon: ReactNode; name: string }) {
  return (
    <div className="mt-4 flex items-center justify-center gap-2 border-t border-current/20 pt-3">
      {icon}
      <span className="text-[17px] font-extrabold tracking-[-0.02em]">{name}</span>
    </div>
  );
}

/** QR em moldura branca com cantos marcados; toca no botão ao lado para ampliar. */
function QrTile({ qr, big }: { qr: ReactNode; big: boolean }) {
  return (
    <div className="relative shrink-0 rounded-[20px] bg-white p-2.5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.45)] transition-all duration-300">
      <div className={`bn-qr transition-all duration-300 ${big ? 'h-56 w-56 max-w-[70vw]' : 'h-[112px] w-[112px] sm:h-[128px] sm:w-[128px]'}`}>{qr}</div>
    </div>
  );
}

const solidBtn = 'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-4 text-[15px] font-bold transition active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

/* ── Pix ── */
interface PixProps {
  light: boolean;
  radius: string;
  keyType: string;
  keyText: string;
  hasKey: boolean;
  qr: ReactNode;
  hasCopyPaste: boolean;
  onCopyKey: () => void;
  onCopyPaste: () => void;
  /** Título do cartão (vazio = "Pagar com Pix"). */
  title?: string;
}

export function PixLinkCard({ title, radius, keyType, keyText, hasKey, qr, hasCopyPaste, onCopyKey, onCopyPaste }: PixProps) {
  const [big, setBig] = useState(false);
  const [copied, setCopied] = useState<'key' | 'paste' | null>(null);
  const flash = (w: 'key' | 'paste') => { setCopied(w); window.setTimeout(() => setCopied(null), 1800); };
  const cols = hasKey && hasCopyPaste ? 'grid-cols-2' : 'grid-cols-1';

  return (
    <Banner
      radius={radius}
      fg="#ffffff"
      background="radial-gradient(120% 90% at 100% 0%, #32bcad 0%, transparent 55%), linear-gradient(145deg, #0b8f80 0%, #06665c 55%, #04463f 100%)"
      shadow="0 22px 40px -22px rgba(4,70,63,0.75), 0 2px 6px rgba(4,70,63,0.25)"
      watermark={<PixGlyph size={230} />}
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-white text-[#32bcad] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.5)]"><PixGlyph size={24} /></span>
        <div className="min-w-0">
          <p className="truncate text-[20px] font-extrabold leading-tight tracking-[-0.02em]">{title || 'Pagar com Pix'}</p>
          <p className="text-[13px] leading-tight text-white/75">Cai na hora, a qualquer horário</p>
        </div>
      </div>

      <div className={`mt-5 flex gap-4 ${big ? 'flex-col items-center' : 'items-center'}`}>
        <QrTile qr={qr} big={big} />
        <div className={`min-w-0 flex-1 ${big ? 'w-full text-center' : ''}`}>
          {hasKey ? (
            <>
              <p className="text-[12px] font-semibold text-white/70">Chave {keyType}</p>
              <p className="mt-1 break-all text-[17px] font-bold leading-snug tabular-nums sm:text-[19px]">{keyText}</p>
            </>
          ) : (
            <p className="text-[16px] font-bold leading-snug">Escaneie o QR Code com o app do seu banco</p>
          )}
          <button
            type="button"
            onClick={() => setBig(v => !v)}
            aria-pressed={big}
            className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-[13px] font-semibold text-white transition hover:bg-white/25 active:scale-95"
          >
            {big ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
            {big ? 'Reduzir QR Code' : 'Ampliar QR Code'}
          </button>
        </div>
      </div>

      {(hasKey || hasCopyPaste) && (
        <div className={`mt-5 grid gap-2.5 ${cols}`}>
          {hasKey && (
            <button type="button" onClick={() => { onCopyKey(); flash('key'); }} className={solidBtn} style={{ background: '#ffffff', color: '#06554d' }}>
              {copied === 'key' ? <Check className="h-[18px] w-[18px]" aria-hidden="true" /> : <Copy className="h-[18px] w-[18px]" aria-hidden="true" />}
              {copied === 'key' ? 'Chave copiada' : 'Copiar chave'}
            </button>
          )}
          {hasCopyPaste && (
            <button type="button" onClick={() => { onCopyPaste(); flash('paste'); }} className={solidBtn} style={{ background: 'rgba(255,255,255,0.16)', color: '#ffffff', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.3)' }}>
              {copied === 'paste' ? <Check className="h-[18px] w-[18px]" aria-hidden="true" /> : <Copy className="h-[18px] w-[18px]" aria-hidden="true" />}
              {copied === 'paste' ? 'Copiado' : 'Copia e cola'}
            </button>
          )}
        </div>
      )}
      <p className="mt-3 text-center text-[12px] text-white/65">Abra o app do seu banco, escolha Pix e escaneie ou cole.</p>
      <Seal icon={<PixGlyph size={20} />} name="pix" />
    </Banner>
  );
}

/* ── Wi-Fi ── */
interface WifiProps {
  light: boolean;
  radius: string;
  accent: string;
  accentText: string;
  ssid: string;
  password?: string;
  securityLabel: string;
  qr: ReactNode;
  onCopyPassword: () => void;
}

export function WifiLinkCard({ radius, accent, accentText, ssid, password, securityLabel, qr, onCopyPassword }: WifiProps) {
  const [showPass, setShowPass] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const hasPass = !!password;
  const darkText = accentText === '#000000';
  const glass = darkText ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.14)';
  const glassLine = darkText ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.26)';
  const muted = darkText ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.72)';
  const tile = darkText ? '#000000' : '#ffffff';
  const tileFg = darkText ? '#ffffff' : accent;

  return (
    <Banner
      radius={radius}
      fg={accentText}
      background={`radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, ${accent} 78%, #ffffff) 0%, transparent 55%), linear-gradient(145deg, ${accent} 0%, color-mix(in srgb, ${accent} 70%, #000000) 100%)`}
      shadow={`0 22px 40px -22px color-mix(in srgb, ${accent} 80%, #000000), 0 2px 6px rgba(0,0,0,0.2)`}
      watermark={<Wifi width={230} height={230} strokeWidth={2.4} />}
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.5)]" style={{ background: tile, color: tileFg }}><Wifi className="h-6 w-6" aria-hidden="true" /></span>
        <div className="min-w-0">
          <p className="truncate text-[20px] font-extrabold leading-tight tracking-[-0.02em]">{ssid || 'Wi-Fi do local'}</p>
          <p className="text-[13px] leading-tight" style={{ color: muted }}>Rede {securityLabel}</p>
        </div>
      </div>

      {hasPass && (
        <div className="mt-5 flex min-h-[56px] items-center gap-2 rounded-[18px] pl-4 pr-1.5" style={{ background: glass, boxShadow: `inset 0 0 0 1px ${glassLine}` }}>
          <span className="shrink-0 text-[13px] font-semibold" style={{ color: muted }}>Senha</span>
          <span className="min-w-0 flex-1 break-all text-right text-[17px] font-bold tabular-nums">{showPass ? password : '••••••••'}</span>
          <button type="button" onClick={() => setShowPass(v => !v)} aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-90">
            {showPass ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      )}

      <div className={`mt-3 grid gap-2.5 ${hasPass ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {hasPass && (
          <button type="button" onClick={() => { onCopyPassword(); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }} className={solidBtn} style={{ background: tile, color: tileFg }}>
            {copied ? <Check className="h-[18px] w-[18px]" aria-hidden="true" /> : <Copy className="h-[18px] w-[18px]" aria-hidden="true" />}
            {copied ? 'Senha copiada' : 'Copiar senha'}
          </button>
        )}
        <button type="button" onClick={() => setShowQr(v => !v)} aria-expanded={showQr} className={solidBtn} style={{ background: glass, color: accentText, boxShadow: `inset 0 0 0 1px ${glassLine}` }}>
          <QrCode className="h-[18px] w-[18px]" aria-hidden="true" />{showQr ? 'Fechar QR' : 'QR Code'}
        </button>
      </div>

      {showQr && (
        <div className="mt-4 flex flex-col items-center gap-2.5">
          <div className="rounded-[20px] bg-white p-2.5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.45)]"><div className="bn-qr h-52 w-52 max-w-[70vw]">{qr}</div></div>
          <p className="text-center text-[12px]" style={{ color: muted }}>Aponte a câmera do celular para conectar.</p>
        </div>
      )}
      <Seal icon={<Wifi className="h-5 w-5" strokeWidth={2.8} aria-hidden="true" />} name="Wi-Fi" />
    </Banner>
  );
}
