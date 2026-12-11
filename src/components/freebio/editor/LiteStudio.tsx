import { createContext, useContext, type ReactNode } from 'react';

import FreeBioView from '../FreeBioView';
import { useBioDraft, type BioDraft } from './useBioDraft';
import { useStudio } from './useStudio';
import { sectionDone } from './sections';
import ProfileSection from './ProfileSection';
import LinksSection from './LinksSection';
import PublishSection from './PublishSection';
import { AlertCircle, Check, Loader2, Save } from 'lucide-react';
import ResetDesignButton from '../../ResetDesignButton';
import { AppearanceSection, ButtonsSection, LayoutSection, PhotoSection, TypographySection } from './CustomizeSections';

/**
 * Link na bio GRÁTIS dentro do Estúdio de Perfil (Perfil.tsx).
 * O Estúdio fornece a moldura (cabeçalho, passos, prévia no celular); o conteúdo de cada passo vem das
 * seções do link na bio e os dados continuam no mesmo rascunho (useBioDraft: só campos do plano grátis,
 * salvamento automático). Assim o perfil grátis já salvo não muda em nada.
 */
interface LiteCtx { d: BioDraft; studio: ReturnType<typeof useStudio>; product: any }
const Ctx = createContext<LiteCtx | null>(null);

export function LiteDraftProvider({ product, children }: { product: any; children: ReactNode }) {
  const d = useBioDraft(product);
  const studio = useStudio(d);
  return <Ctx.Provider value={{ d, studio, product }}>{children}</Ctx.Provider>;
}

/* ───────── Indicador de salvamento ───────── */

function SaveIndicator({ d }: { d: BioDraft }) {
  const { status, lastSavedAt, saveNow } = d;
  const time = lastSavedAt ? lastSavedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  const base = 'inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold';
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-2">
      {status === 'saved' && <span className={`${base} hidden bg-emerald-500/10 text-emerald-400 sm:inline-flex`}><Check className="h-3.5 w-3.5" aria-hidden="true" />{time ? `Salvo às ${time}` : 'Tudo salvo'}</span>}
      {status === 'dirty' && <span className={`${base} hidden bg-amber-500/10 text-amber-400 sm:inline-flex`}><span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />Alterações não salvas</span>}
      {status === 'error' && <span className={`${base} hidden bg-red-500/10 text-red-400 sm:inline-flex`}><AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />Não foi possível salvar</span>}
      {/* Botão Salvar: sempre visível. Salva na hora; o salvamento automático continua ligado. */}
      <button
        type="button"
        onClick={() => void saveNow()}
        disabled={status === 'saving'}
        aria-label={status === 'error' ? 'Tentar salvar de novo' : 'Salvar alterações'}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-sm font-bold transition active:scale-95 disabled:opacity-60 ${
          status === 'saved' ? 'border border-white/15 text-zinc-300 hover:bg-white/10' : 'bg-white text-zinc-900 shadow-lg shadow-white/10 hover:bg-zinc-200'
        }`}
      >
        {status === 'saving' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : status === 'saved' ? <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
        {status === 'error' ? 'Tentar de novo' : status === 'saving' ? 'Salvando' : status === 'saved' ? 'Salvo' : 'Salvar'}
      </button>
    </div>
  );
}

/** null fora do link na bio grátis. */
export const useLite = () => useContext(Ctx);

/** Passos do Estúdio que o plano grátis usa, na ordem em que aparecem. */
export const LITE_STEP_IDS = ['info', 'social', 'visual', 'publicar'] as const;
export const LITE_STEP_LABELS: Record<string, string> = { info: 'Perfil', social: 'Links', visual: 'Visual', publicar: 'Publicar' };

/** Passo preenchido? (true/false) ou null quando não há critério. */
export function liteStepDone(id: string, d: BioDraft): boolean | null {
  switch (id) {
    case 'info': return sectionDone('perfil', d.data);
    case 'social': return sectionDone('links', d.data);
    case 'visual': return sectionDone('aparencia', d.data);
    default: return null;
  }
}

export function LiteStepBody({ sid }: { sid?: string }) {
  const c = useLite();
  if (!c) return null;
  const { d, studio, product } = c;
  switch (sid) {
    case 'info': return <ProfileSection d={d} />;
    case 'social': return <LinksSection d={d} />;
    case 'visual': return (
      <div className="space-y-8">
        <AppearanceSection d={d} studio={studio} />
        <ButtonsSection d={d} studio={studio} />
        <LayoutSection d={d} />
        <PhotoSection d={d} />
        <TypographySection d={d} />
      </div>
    );
    case 'publicar': return <PublishSection d={d} product={product} />;
    default: return null;
  }
}

export function LiteSaveIndicator() {
  const c = useLite();
  return c ? (
    <div className="flex items-center gap-2">
      <ResetDesignButton onConfirm={c.d.resetAppearance} />
      <SaveIndicator d={c.d} />
    </div>
  ) : null;
}

export function LitePreview() {
  const c = useLite();
  if (!c) return null;
  return <FreeBioView data={c.d.data} preview showBrand={!c.d.pro} showSocial={c.d.pro} />;
}
