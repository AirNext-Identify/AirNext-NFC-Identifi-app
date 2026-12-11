import { Check } from 'lucide-react';
import ProfileBanner from './ProfileBanner';
import { BANNER_FOCUS, BANNER_FORMATS, BANNER_MODELS, bannerRatio, hasBanner, parseBanner, type BannerConfig } from '../../lib/banner';
import { chipCls, labelCls } from './studioUi';

interface Props {
  value: unknown;
  capa?: string;
  primary: string;
  secondary: string;
  onChange: (next: BannerConfig) => void;
}

/** Modelos, formato, enquadramento e escurecimento do banner. */
export default function BannerStudio({ value, capa, primary, secondary, onChange }: Props) {
  const cfg = parseBanner(value);
  const set = (patch: Partial<BannerConfig>) => onChange({ ...cfg, ...patch });

  return (
    <section aria-label="Estúdio de banner" className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div>
        <h3 className="text-sm font-bold text-white">Banner</h3>
        <p className="mt-0.5 text-xs text-zinc-500">Use sua foto de capa ou um modelo pronto nas cores da marca.</p>
      </div>

      <div className="relative w-full overflow-hidden rounded-xl bg-white/[0.04]" style={{ aspectRatio: bannerRatio(cfg) }}>
        <ProfileBanner config={cfg} capa={capa} primary={primary} secondary={secondary} alt="Prévia do banner" />
        {!hasBanner(cfg, capa) && <p className="absolute inset-0 flex items-center justify-center text-xs text-zinc-500">Envie uma foto de capa ou escolha um modelo</p>}
      </div>

      <div role="group" aria-label="Modelo do banner" className="grid grid-cols-3 gap-2">
        {BANNER_MODELS.map(m => {
          const on = cfg.modelo === m.id;
          return (
            <button key={m.id} type="button" aria-pressed={on} onClick={() => set({ modelo: m.id })}
              className={`rounded-xl border p-1.5 transition-[border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-500 motion-safe:active:scale-95 ${on ? 'border-white' : 'border-white/10 hover:border-white/30'}`}>
              <span className="relative block aspect-[3/1] w-full overflow-hidden rounded-lg bg-white/10">
                <ProfileBanner config={{ ...cfg, modelo: m.id, escurecer: 0 }} capa={capa} primary={primary} secondary={secondary} alt="" />
              </span>
              <span className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-bold text-white">
                {on && <Check className="h-3 w-3" aria-hidden="true" />}{m.label}
              </span>
            </button>
          );
        })}
      </div>

      <div>
        <p className={labelCls}>Altura</p>
        <div role="group" aria-label="Altura do banner" className="flex flex-wrap gap-1.5">
          {BANNER_FORMATS.map(f => <button key={f.id} type="button" aria-pressed={cfg.formato === f.id} onClick={() => set({ formato: f.id })} className={chipCls(cfg.formato === f.id)}>{f.label} {f.id}</button>)}
        </div>
      </div>

      {cfg.modelo === 'foto' && capa && (
        <div>
          <p className={labelCls}>Enquadramento</p>
          <div role="group" aria-label="Enquadramento da imagem" className="flex gap-1.5">
            {BANNER_FOCUS.map(f => <button key={f.id} type="button" aria-pressed={cfg.foco === f.id} onClick={() => set({ foco: f.id })} className={chipCls(cfg.foco === f.id)}>{f.label}</button>)}
          </div>
        </div>
      )}

      <label className="block">
        <span className={`${labelCls} flex justify-between`}><span>Escurecimento</span><span className="tabular-nums">{cfg.escurecer}%</span></span>
        <input type="range" min={0} max={80} step={5} value={cfg.escurecer} onChange={e => set({ escurecer: Number(e.target.value) })} className="w-full accent-neon-500" />
      </label>
    </section>
  );
}
