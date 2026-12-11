import { ArrowRight, Check, CheckCircle, Copy, ExternalLink, Eye, Home, Loader2, Nfc, QrCode, Sparkles, AlertTriangle } from 'lucide-react';
import BrandLogo from '../BrandLogo';

export type ChipMsg = { type: 'ok' | 'warn' | 'err'; text: string } | null;

interface Common { onHome: () => void }

export interface ProfileSuccessProps extends Common {
  variant: 'profile';
  slug: string;
  chipLinked: boolean;
  chipBusy: boolean;
  chipMsg: ChipMsg;
  linkCopied: boolean;
  onLinkChip: () => void;
  onCustomize: () => void;
  onView: () => void;
  onCopy: () => void;
}

export interface GoogleSuccessProps extends Common {
  variant: 'google';
  url?: string;
  onManage: () => void;
}

const BLUE = '#0071e3';
const primary = 'flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] px-6 text-[16px] font-semibold text-white shadow-[0_12px_28px_-12px_rgba(0,113,227,0.7)] transition hover:bg-[#0077ed] active:scale-[0.98] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3]';
const secondary = 'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[#d2d8e2] bg-white px-6 text-[15px] font-semibold text-[#0b1220] transition hover:bg-[#f3f6fb] active:scale-[0.98]';

const CSS = `
@keyframes asRing{0%{transform:scale(.7);opacity:.55}100%{transform:scale(1.5);opacity:0}}
@keyframes asPop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}}
@keyframes asRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.as-ring{animation:asRing 1.6s ease-out .25s 2 both}
.as-pop{animation:asPop .55s cubic-bezier(.2,.9,.3,1.2) both}
.as-rise{animation:asRise .5s ease-out both}
@media (prefers-reduced-motion:reduce){.as-ring{display:none}.as-pop,.as-rise{animation:none}}
`;

function Shell({ children, onHome }: { children: React.ReactNode; onHome: () => void }) {
  return (
    <div className="relative min-h-[100dvh] bg-[#f5f8fd] px-4 pb-12 pt-6 text-[#0b1220] antialiased">
      <style>{CSS}</style>
      {/* Faixa nas cores da AirNext */}
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-10 h-[3px] bg-gradient-to-r from-[#2F6BFF] via-[#4F8BFF] to-[#E11D2E]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(0,113,227,0.14),transparent)]" />
      <div className="relative mx-auto flex w-full max-w-md flex-col">
        <button type="button" onClick={onHome} aria-label="Ir para o painel" className="mx-auto mb-6 mt-2"><BrandLogo size="md" /></button>
        {children}
      </div>
    </div>
  );
}

function Seal() {
  return (
    <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
      <span aria-hidden="true" className="as-ring absolute inset-0 rounded-full bg-[#0071e3]/25" />
      <span className="as-pop relative flex h-24 w-24 items-center justify-center rounded-full bg-[#0071e3] shadow-[0_18px_40px_-14px_rgba(0,113,227,0.8)]">
        <Check className="h-12 w-12 text-white" strokeWidth={3} aria-hidden="true" />
      </span>
    </div>
  );
}

const card = 'rounded-3xl border border-[#e1e7f0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]';

export default function ActivationSuccess(props: ProfileSuccessProps | GoogleSuccessProps) {
  if (props.variant === 'google') {
    return (
      <Shell onHome={props.onHome}>
        <div role="status" className="text-center">
          <Seal />
          <h1 className="as-rise mt-7 text-[34px] font-bold leading-[1.05] tracking-tight">Parabéns! Placa ativada.</h1>
          <p className="as-rise mx-auto mt-3 max-w-[32ch] text-[16px] leading-snug text-[#5b6472]">Quem escanear o QR Code vai direto para as suas avaliações no Google.</p>
        </div>
        <div className={`${card} as-rise mt-8`}>
          <p className="text-[13px] font-semibold text-[#5b6472]">Destino do QR Code</p>
          <p className="mt-1 break-all text-[14px] font-medium">{props.url}</p>
        </div>
        <p className="mt-4 text-center text-[13px] text-[#76808f]">Você pode trocar o link quando quiser, sem imprimir outra placa.</p>
        <div className="mt-8 space-y-3">
          {props.url && (
            <a href={props.url} target="_blank" rel="noopener noreferrer" className={secondary}>
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> Testar o link
            </a>
          )}
          <button type="button" onClick={props.onManage} className={primary}>Gerenciar minhas placas <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
        </div>
      </Shell>
    );
  }

  const { slug, chipLinked, chipBusy, chipMsg, linkCopied } = props;
  return (
    <Shell onHome={props.onHome}>
      <div role="status" className="text-center">
        <Seal />
        <h1 className="as-rise mt-7 text-[34px] font-bold leading-[1.05] tracking-tight">Parabéns! Sua página está no ar.</h1>
        <p className="as-rise mx-auto mt-3 max-w-[32ch] text-[16px] leading-snug text-[#5b6472]">Seu produto AirNext foi ativado. Agora é só personalizar com a sua identidade.</p>
      </div>

      <div className={`${card} as-rise mt-8 flex items-center gap-3 !p-2 !pl-5`}>
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">airnext.com.br/u/{slug}</span>
        <button type="button" onClick={props.onCopy} aria-live="polite" className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#eef4ff] px-4 text-[14px] font-semibold text-[#0058b8] transition hover:bg-[#e0ecff]">
          {linkCopied ? <><Check className="h-4 w-4" aria-hidden="true" />Copiado</> : <><Copy className="h-4 w-4" aria-hidden="true" />Copiar</>}
        </button>
      </div>

      {/* Prévia em moldura de celular */}
      <div className="mx-auto mt-8 w-[220px] rounded-[34px] border-[6px] border-[#0b1220] bg-white shadow-[0_24px_50px_-24px_rgba(11,18,32,0.55)]">
        <div className="mx-auto mt-1.5 h-4 w-16 rounded-full bg-[#0b1220]" aria-hidden="true" />
        <iframe src={`/u/${slug}`} className="-mt-3 block h-[300px] w-full rounded-b-[26px] border-none" title="Pré-visualização do seu perfil" loading="lazy" />
      </div>

      <div className={`${card} mt-8`}>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eef4ff] text-[#0071e3]"><Nfc className="h-5 w-5" aria-hidden="true" /></span>
          <div>
            <p className="text-[16px] font-semibold">Agora, teste</p>
            <p className="text-[14px] text-[#5b6472]">Aproxime o celular do chip. O perfil deve abrir na hora.</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-[12px] font-semibold">
          <span className="flex items-center gap-1.5 rounded-full bg-[#e8f7ee] px-3 py-1.5 text-[#127a3e]"><QrCode className="h-3.5 w-3.5" aria-hidden="true" />QR Code ativo</span>
          <span className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${chipLinked ? 'bg-[#e8f7ee] text-[#127a3e]' : 'bg-[#f0f2f6] text-[#5b6472]'}`}><Nfc className="h-3.5 w-3.5" aria-hidden="true" />{chipLinked ? 'Chip vinculado' : 'Chip pendente'}</span>
        </div>
        {chipMsg && (
          <div role="status" className={`mt-3 flex items-start gap-2 rounded-2xl p-3 text-[14px] ${chipMsg.type === 'ok' ? 'bg-[#e8f7ee] text-[#127a3e]' : chipMsg.type === 'warn' ? 'bg-[#fff4e5] text-[#9a5200]' : 'bg-[#fdecec] text-[#b42318]'}`}>
            {chipMsg.type === 'ok' ? <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
            <span>{chipMsg.text}</span>
          </div>
        )}
        {!chipLinked && (
          <button type="button" onClick={props.onLinkChip} disabled={chipBusy} className={`${secondary} mt-4`}>
            {chipBusy ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />Encoste a placa e aguarde…</> : <><Nfc className="h-5 w-5" aria-hidden="true" />Vincular chip NFC desta placa</>}
          </button>
        )}
      </div>

      <div className="mt-8 space-y-3">
        <button type="button" onClick={props.onCustomize} className={primary}><Sparkles className="h-4 w-4" aria-hidden="true" /> Personalizar minha página</button>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={props.onView} className={secondary}><Eye className="h-4 w-4" aria-hidden="true" />Ver perfil</button>
          <button type="button" onClick={props.onHome} className={secondary}><Home className="h-4 w-4" aria-hidden="true" />Início</button>
        </div>
      </div>
    </Shell>
  );
}
