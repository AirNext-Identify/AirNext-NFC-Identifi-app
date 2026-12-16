import { useEffect, useState } from 'react';
import { IosSegmented } from '../../ui/IosSegmented';
import { Check } from 'lucide-react';

import { ColorPicker } from '../../profile/ColorPicker';
import { BackgroundStudio } from '../../profile/BackgroundStudio';
import { PaletteStudio } from '../../profile/PaletteStudio';
import { Thumb } from '../LayoutPicker';
import { backgroundSamples } from '../../../lib/background';
import { FILLS, PHOTO_SIZES, SHADOWS, SPACINGS, TEXT_SIZES, TITLE_ALIGNS, TITLE_WEIGHTS, TYPE_PAIRINGS } from '../../../lib/bioDesign';
import { VerifiedBadge } from '../../VerifiedBadge';
import { FONT_OPTIONS, getFontOption, loadGoogleFont } from '../../../lib/fonts';
import { LINKS_LAYOUTS, PHOTO_SHAPES, PHOTO_RADIUS, resolveLayout, type FreeBioButtonStyle, type LinksLayout, type PhotoShape } from '../../../lib/freeBio';
import { isThemeMode } from '../../../lib/profileTheme';
import { resolveSecondary, type SecondaryPos } from '../../../lib/bioExtras';
import { VISUAL_PRESETS } from '../../../lib/visualPresets';
import type { BioDraft } from './useBioDraft';
import type { Studio } from './useStudio';
import CoverMatch from '../../profile/CoverMatch';
import CoverControls from '../../profile/CoverControls';
import { Block, ImageField, Panel, Segmented, Slider, Toggle } from './ui';

interface Props { d: BioDraft; studio: Studio }

const sub = (on: boolean) => `min-h-[40px] flex-1 rounded-lg px-3 text-[13px] font-semibold transition ${on ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-zinc-200'}`;
const optCard = (on: boolean) => `relative flex flex-col items-center justify-center gap-2 rounded-xl border p-3 text-center transition ${on ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`;

/* ════════════════ Aparência ════════════════ */

export function AppearanceSection({ d, studio }: Props) {
  const { data, setDesign, set, upload, busy } = d;
  const design = resolveLayout(data).design;
  const [tab, setTab] = useState<'temas' | 'cores' | 'fundo'>('temas');
  const [bgKind, setBgKind] = useState<'cor' | 'imagem'>(design.bgImage ? 'imagem' : 'cor');
  const { palette, resolved, light, logoColors, brandColors } = studio;
  const activePreset = VISUAL_PRESETS.find(p => p.wallpaper === data.__wallpaper && p.primary === data.__primaryColor)?.id;

  return (
    <Panel title="Aparência" description="Temas prontos, cores da sua marca e o fundo da página.">
      <div role="tablist" aria-label="Aparência" className="flex gap-1 rounded-xl border border-white/10 bg-black/20 p-1">
        {([['temas', 'Temas'], ['cores', 'Cores da marca'], ['fundo', 'Fundo']] as const).map(([id, name]) => (
          <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)} className={sub(tab === id)}>{name}</button>
        ))}
      </div>

      {tab === 'temas' && (
        <Block title="Temas claros e escuros" hint="Um toque aplica cores, fundo, fonte e formato dos botões juntos.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {VISUAL_PRESETS.map(p => {
              const on = activePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => studio.applyPreset(p)}
                  className={`relative overflow-hidden rounded-xl border text-left transition ${on ? 'border-white ring-2 ring-white/60' : 'border-white/10 hover:border-white/30'}`}
                >
                  <div className="flex h-24 flex-col items-center justify-center gap-1.5 px-3" style={{ background: p.wallpaper }}>
                    <span className="h-3 w-3/4" style={{ background: p.primary, borderRadius: p.buttonStyle === 'rounded-full' ? 999 : p.buttonStyle === 'rounded-none' ? 0 : 6 }} />
                    <span className="h-3 w-3/4 opacity-50" style={{ background: p.secondary, borderRadius: p.buttonStyle === 'rounded-full' ? 999 : p.buttonStyle === 'rounded-none' ? 0 : 6 }} />
                  </div>
                  <div className="bg-zinc-900 px-3 py-2">
                    <p className="flex items-center justify-between text-[13px] font-bold text-white">{p.nome}{on && <Check className="h-3.5 w-3.5" aria-hidden="true" />}</p>
                    <p className="truncate text-[11px] text-zinc-500">{p.mode === 'light' ? 'Claro' : p.mode === 'dark' ? 'Escuro' : 'Cor da marca'} · {p.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Block>
      )}

      {tab === 'cores' && (
        <Block title="Cores da marca" hint="Tire as cores do seu logo ou escolha uma paleta. Escolha também o modo: escuro, claro ou na cor da marca.">
          <PaletteStudio
            logoUrl={data.foto || design.nameImage || ''}
            primary={resolved.primary}
            secondary={resolved.secondary}
            mode={palette.auto && isThemeMode(palette.mode) ? palette.mode : null}
            fallbackMode={light ? 'light' : 'dark'}
            brand={brandColors}
            onChange={studio.applyIdentity}
          />
        </Block>
      )}

      {tab === 'fundo' && (
        <>
          <Segmented
            label="Tipo de fundo"
            value={bgKind}
            options={[{ id: 'cor', name: 'Cor ou degradê' }, { id: 'imagem', name: 'Imagem' }]}
            onChange={k => { setBgKind(k); if (k === 'cor' && design.bgImage) setDesign({ bgImage: undefined }); }}
          />
          {bgKind === 'cor' && <CoverMatch cover={data.capa} current={data.__wallpaper} onApply={studio.changeWallpaper} />}
          {bgKind === 'cor' ? (
            <Block title="Cor sólida e degradês" hint="Crie um degradê com as cores da marca ou escolha qualquer cor.">
              <BackgroundStudio value={data.__wallpaper || ''} onChange={studio.changeWallpaper} suggestions={[...brandColors, ...logoColors]} />
              {data.__wallpaper && (
                <button type="button" onClick={() => set({ __wallpaper: undefined })} className="text-xs font-semibold text-brand-400 hover:underline">Voltar ao fundo automático do tema</button>
              )}
            </Block>
          ) : (
            <Block title="Imagem de fundo" hint="Fotos verticais funcionam melhor no celular.">
              <ImageField
                label="Imagem"
                value={design.bgImage}
                aspect="h-40"
                busy={busy === 'fundo'}
                onPick={async f => { const u = await upload(f, 'fundo'); if (u) setDesign({ bgImage: u }); }}
                onRemove={() => { setDesign({ bgImage: undefined }); setBgKind('cor'); }}
              />
              {design.bgImage && (
                <div className="space-y-4">
                  <Segmented
                    label="Cor do texto sobre a imagem"
                    value={design.bgTone}
                    options={[{ id: 'dark', name: 'Escurecer (texto claro)' }, { id: 'light', name: 'Clarear (texto escuro)' }]}
                    onChange={v => setDesign({ bgTone: v })}
                  />
                  <Slider label="Transparência da película" value={design.bgDim} min={0} max={85} unit="%" onChange={v => setDesign({ bgDim: v })} />
                  <Slider label="Desfoque" value={design.bgBlur} min={0} max={20} unit=" px" onChange={v => setDesign({ bgBlur: v })} />
                </div>
              )}
            </Block>
          )}
        </>
      )}
    </Panel>
  );
}

/* ════════════════ Botões ════════════════ */

const SHAPES: { id: FreeBioButtonStyle; name: string; r: string }[] = [
  { id: 'pill', name: 'Redondo', r: '999px' },
  { id: 'round', name: 'Arredondado', r: '14px' },
  { id: 'square', name: 'Quadrado', r: '3px' },
];

export function ButtonsSection({ d, studio }: Props) {
  const { data, set, setDesign } = d;
  const design = resolveLayout(data).design;
  const { resolved, bg } = studio;
  const against = { hexes: backgroundSamples(resolved.theme?.wallpaper || bg), label: 'fundo' };
  const current = data.__buttonStyle || 'pill';

  return (
    <Panel title="Botões" description="Estilo, formato, cores e sombra dos botões e apps.">
      <Block title="Preenchimento">
        <Segmented label="Estilo" value={design.btnFill} options={FILLS} cols={2} onChange={v => setDesign({ btnFill: v })} />
        {design.btnFill !== 'solid' && (
          <Slider label="Opacidade do botão" value={design.surfaceOpacity} min={10} max={100} unit="%" onChange={v => setDesign({ surfaceOpacity: v })} />
        )}
      </Block>

      <Block title="Formato dos cantos">
        <div role="radiogroup" aria-label="Formato dos cantos" className="grid grid-cols-3 gap-2">
          {SHAPES.map(s => (
            <button key={s.id} type="button" role="radio" aria-checked={current === s.id} onClick={() => set({ __buttonStyle: s.id })} className={`${optCard(current === s.id)} min-h-[84px]`}>
              <span aria-hidden="true" className="block h-6 w-full bg-current opacity-70" style={{ borderRadius: s.r }} />
              <span className="text-xs font-bold">{s.name}</span>
            </button>
          ))}
        </div>
      </Block>

      <Block title="Cores">
        <div className="grid gap-4 sm:grid-cols-2">
          <ColorPicker
            label="Cor do botão"
            value={data.__buttonColor || ''}
            autoPreview={resolved.buttonColor}
            against={against}
            minContrast={3}
            suggestions={studio.brandColors}
            onChange={v => set({ __buttonColor: v || undefined })}
          />
          <ColorPicker
            label="Cor do texto do botão"
            value={design.btnText}
            autoLabel="Automática"
            suggestions={studio.brandColors}
            onChange={v => setDesign({ btnText: v || undefined })}
          />
        </div>
      </Block>

      <Block title="Sombra e efeitos">
        <Segmented label="Sombra" value={design.btnShadow} options={SHADOWS} onChange={v => setDesign({ btnShadow: v })} />
        {design.btnShadow !== 'none' && (
          <ColorPicker label={design.btnShadow === 'hard' ? 'Cor da sombra e da borda' : 'Cor da sombra'} autoLabel="Automática"
            hint={design.btnShadow === 'hard' ? 'Sombra deslocada com borda, estilo adesivo.' : 'Brilho suave da cor escolhida atrás do botão.'} value={design.btnShadowColor} suggestions={studio.brandColors} onChange={v => setDesign({ btnShadowColor: v || undefined })} />
        )}
      </Block>
    </Panel>
  );
}

/* ════════════════ Layout ════════════════ */

export function LayoutSection({ d }: Pick<Props, 'd'>) {
  const { data, setLayout, setDesign } = d;
  const layout = resolveLayout(data);
  const design = layout.design;
  const secondary = resolveSecondary(data.__layout?.secondary);
  const setSecondary = (p: Partial<typeof secondary>) => setLayout({ secondary: { ...(data.__layout?.secondary || {}), ...p } });

  return (
    <Panel title="Layout" description="Como seus links se organizam na página.">
      <Block title="Organização dos links">
        <div role="radiogroup" aria-label="Organização dos links" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {LINKS_LAYOUTS.map(l => {
            const on = layout.links === l.id;
            return (
              <button key={l.id} type="button" role="radio" aria-checked={on} onClick={() => setLayout({ links: l.id as LinksLayout })} className={`${optCard(on)} min-h-[110px]`}>
                {on && <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5" aria-hidden="true" />}
                <span className="flex h-12 w-full items-center px-1"><Thumb id={l.id} /></span>
                <span className="text-[13px] font-bold">{l.name}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-zinc-500">{LINKS_LAYOUTS.find(l => l.id === layout.links)?.hint}</p>
      </Block>

      <Block title="Espaço e posição">
        <Segmented label="Espaço entre os links" value={design.spacing} options={SPACINGS} onChange={v => setDesign({ spacing: v })} />
        <Segmented label="Fileira de ícones" value={design.socials} options={[{ id: 'top', name: 'Junto ao perfil' }, { id: 'bottom', name: 'No fim da página' }]} onChange={v => setDesign({ socials: v })} />
        <Segmented label="Capa" value={design.cover} options={[{ id: 'auto', name: 'Com capa' }, { id: 'none', name: 'Sem capa (limpo)' }]} onChange={v => setDesign({ cover: v })} />
      </Block>

      {design.cover === 'auto' && (
        <Block title="Capa" hint="Tamanho livre, posição na página e mistura em degradê com o fundo (sem linha de divisão).">
          <CoverControls value={design} set={setDesign} hasImage={!!data.capa} />
        </Block>
      )}

      <Block title="Aba Shop" hint="Em Links e apps, escolha “Aba Shop” em “Onde este link aparece” para levar produtos, loja ou catálogo para uma aba separada. No topo da página aparece o seletor Links | Shop.">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="tab-home" className="mb-1.5 block text-xs font-semibold text-zinc-400">Nome da 1ª aba</label>
            <input id="tab-home" maxLength={14} value={data.__layout?.tabs?.home || ''} onChange={e => setLayout({ tabs: { ...(data.__layout?.tabs || {}), home: e.target.value } })} placeholder="Links" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-neon-400" />
          </div>
          <div>
            <label htmlFor="tab-shop" className="mb-1.5 block text-xs font-semibold text-zinc-400">Nome da aba da loja</label>
            <input id="tab-shop" maxLength={14} value={data.__layout?.tabs?.shop || ''} onChange={e => setLayout({ tabs: { ...(data.__layout?.tabs || {}), shop: e.target.value } })} placeholder="Shop" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-neon-400" />
          </div>
        </div>
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-semibold text-zinc-400">Qual aba abre primeiro?</p>
          <IosSegmented
            label="Aba inicial"
            value={data.__layout?.tabs?.first === 'shop' ? 'shop' : 'home'}
            onChange={id => setLayout({ tabs: { ...(data.__layout?.tabs || {}), first: id as 'home' | 'shop' } })}
            options={[{ id: 'home', label: `Aba ${data.__layout?.tabs?.home || 'Links'}` }, { id: 'shop', label: `Aba ${data.__layout?.tabs?.shop || 'Shop'}` }]}
          />
        </div>
      </Block>

      <Block title="Apps secundários" hint="Em Links e apps, escolha “App secundário” em “Onde este link aparece”. Esses links saem da lista e ficam numa área compacta, em ícones com nome. Aqui você decide se essa área fica no início ou perto do rodapé.">
        <Segmented
          label="Posição do título da área"
          value={data.__layout?.design?.titleAlign ? design.titleAlign : 'center'}
          options={TITLE_ALIGNS}
          onChange={v => setDesign({ titleAlign: v })}
        />
        <Segmented<SecondaryPos> label="Onde ficam" value={secondary.pos} options={[{ id: 'top', name: 'Acima dos links' }, { id: 'bottom', name: 'Perto do rodapé' }]} onChange={v => setSecondary({ pos: v })} />
        <div>
          <label htmlFor="sec-title" className="mb-1.5 block text-xs font-semibold text-zinc-400">Título da área <span className="font-normal text-zinc-600">(opcional)</span></label>
          <input id="sec-title" maxLength={40} value={secondary.title} onChange={e => setSecondary({ title: e.target.value })} placeholder="Ex.: Me encontre também" className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/30" />
        </div>
      </Block>
    </Panel>
  );
}

/* ════════════════ Foto do perfil ════════════════ */

export function PhotoSection({ d }: Pick<Props, 'd'>) {
  const { data, setLayout, setDesign, upload, busy, set } = d;
  const layout = resolveLayout(data);
  const design = layout.design;

  return (
    <Panel title="Foto do perfil" description="Forma, tamanho e se ela aparece. Dá para trocar a foto pelo seu logo.">
      <Block>
        <ImageField label="Foto" value={data.foto} aspect="h-28" busy={busy === 'foto'} onPick={async f => { const u = await upload(f, 'foto'); if (u) set({ foto: u }); }} onRemove={() => set({ foto: undefined })} />
        <Toggle label="Mostrar foto na página" hint="Desligue se o seu logo já ocupa o lugar dela (veja Perfil → Logo no lugar do nome)." checked={design.showPhoto} onChange={v => setDesign({ showPhoto: v })} />
      </Block>

      {design.showPhoto && (
        <>
          <Block title="Forma">
            <div role="radiogroup" aria-label="Forma da foto" className="grid grid-cols-3 gap-2">
              {PHOTO_SHAPES.map(s => {
                const on = layout.photo === s.id;
                return (
                  <button key={s.id} type="button" role="radio" aria-checked={on} onClick={() => setLayout({ photo: s.id as PhotoShape })} className={`${optCard(on)} min-h-[88px]`}>
                    <span aria-hidden="true" className="block h-10 w-10 bg-current opacity-70" style={{ borderRadius: PHOTO_RADIUS[s.id as PhotoShape] }} />
                    <span className="text-xs font-bold">{s.name}</span>
                  </button>
                );
              })}
            </div>
          </Block>
          <Block title="Tamanho e borda">
            <Segmented label="Tamanho" value={design.photoSize} options={PHOTO_SIZES} onChange={v => setDesign({ photoSize: v })} />
            <Toggle label="Borda ao redor da foto" checked={design.photoBorder} onChange={v => setDesign({ photoBorder: v })} />
          </Block>
        </>
      )}

      <Block title="Selo de verificado" hint="Só aparece em contas verificadas pela AirNext. As escolhas ficam salvas e passam a valer assim que o selo for concedido.">
        <Segmented
          label="Como mostrar"
          value={design.verifiedStyle}
          options={[{ id: 'pill', name: 'Selo e texto' }, { id: 'icon', name: 'Só o ícone', icon: <VerifiedBadge size={16} /> }]}
          onChange={v => setDesign({ verifiedStyle: v })}
        />
        {design.verifiedStyle === 'icon' && (
          <Segmented
            label="Onde fica o ícone"
            value={design.verifiedPos}
            options={[{ id: 'photo', name: 'Na foto' }, { id: 'name', name: 'Ao lado do nome ou logo' }]}
            onChange={v => setDesign({ verifiedPos: v })}
          />
        )}
        <Toggle label="Mostrar também no rodapé" hint="Adiciona “Perfil verificado” com o selo no fim da página." checked={design.verifiedFooter} onChange={v => setDesign({ verifiedFooter: v })} />
      </Block>
    </Panel>
  );
}

/* ════════════════ Tipografia ════════════════ */

function FontList({ label, value, onPick, fallbackLabel }: { label: string; value: string; onPick: (id: string) => void; fallbackLabel: string }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-zinc-400">{label}</p>
      <div role="radiogroup" aria-label={label} className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-white/10 bg-black/20 p-1.5 min-[480px]:grid-cols-2">
        <button type="button" role="radio" aria-checked={!value} onClick={() => onPick('')} className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 text-sm font-semibold ${!value ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:bg-white/5'}`}>
          {fallbackLabel}{!value && <Check className="h-4 w-4" />}
        </button>
        {FONT_OPTIONS.map(f => {
          const on = value === f.id;
          return (
            <button key={f.id} type="button" role="radio" aria-checked={on} onClick={() => onPick(f.id)} className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 text-[15px] ${on ? 'bg-white text-zinc-900' : 'text-zinc-300 hover:bg-white/5'}`} style={{ fontFamily: f.family }}>
              <span className="truncate">{f.label}</span>{on && <Check className="h-4 w-4 shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TypographySection({ d }: Pick<Props, 'd'>) {
  const { data, setDesign } = d;
  const design = resolveLayout(data).design;
  const [tab, setTab] = useState<'combos' | 'custom'>('combos');

  // As fontes só são baixadas quando esta seção abre.
  useEffect(() => { FONT_OPTIONS.forEach(f => { void loadGoogleFont(f.id); }); }, []);

  const titleFam = design.fontTitle ? getFontOption(design.fontTitle).family : design.fontBody ? getFontOption(design.fontBody).family : 'inherit';
  const bodyFam = design.fontBody ? getFontOption(design.fontBody).family : 'inherit';
  const scale = TEXT_SIZES.find(s => s.id === design.textSize)?.scale ?? 1;
  const weight = TITLE_WEIGHTS.find(w => w.id === design.titleWeight)?.css ?? 700;

  return (
    <Panel title="Tipografia" description="Fontes modernas e premium, combinadas para cada tipo de página.">
      {/* Hierarquia: nome → cargo → bio → botão */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-5 text-center" style={{ ['--ts' as string]: scale } as React.CSSProperties}>
        <p className="leading-tight text-white" style={{ fontFamily: titleFam, fontWeight: weight, fontSize: `calc(26px * ${scale})` }}>Seu nome aqui</p>
        <p className={`mt-1 font-semibold text-zinc-400 ${design.upperCargo ? 'uppercase tracking-wide' : ''}`} style={{ fontFamily: titleFam, fontSize: `calc(14px * ${scale})` }}>Seu cargo ou profissão</p>
        <p className="mx-auto mt-2 max-w-xs text-zinc-400" style={{ fontFamily: bodyFam, fontSize: `calc(15px * ${scale})` }}>Uma bio curta que conta quem você é e o que faz.</p>
        <span className="mt-4 inline-block rounded-full bg-white px-6 py-2.5 font-semibold text-zinc-900" style={{ fontFamily: bodyFam, fontSize: `calc(16px * ${scale})` }}>Texto do botão</span>
      </div>

      <div role="tablist" aria-label="Tipografia" className="flex gap-1 rounded-xl border border-white/10 bg-black/20 p-1">
        <button role="tab" aria-selected={tab === 'combos'} type="button" onClick={() => setTab('combos')} className={sub(tab === 'combos')}>Combinações</button>
        <button role="tab" aria-selected={tab === 'custom'} type="button" onClick={() => setTab('custom')} className={sub(tab === 'custom')}>Escolher fontes</button>
      </div>

      {tab === 'combos' ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {TYPE_PAIRINGS.map(p => {
            const on = design.fontTitle === p.title && design.fontBody === p.body;
            return (
              <button key={p.id} type="button" aria-pressed={on} onClick={() => setDesign({ fontTitle: p.title, fontBody: p.body })} className={`rounded-xl border p-4 text-left transition ${on ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-300 hover:bg-white/5'}`}>
                <span className="block text-xl leading-tight" style={{ fontFamily: getFontOption(p.title).family, fontWeight: 700 }}>{p.name}</span>
                <span className="mt-0.5 block text-[13px] opacity-80" style={{ fontFamily: getFontOption(p.body).family }}>{getFontOption(p.title).label} + {getFontOption(p.body).label}</span>
                <span className="mt-2 block text-[11.5px] font-semibold opacity-60">Ideal para {p.fit.toLowerCase()}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <Block>
          <FontList label="Fonte do nome e títulos" value={design.fontTitle} fallbackLabel="Igual ao texto" onPick={id => setDesign({ fontTitle: id || undefined })} />
          <FontList label="Fonte do texto e botões" value={design.fontBody} fallbackLabel="Padrão AirNext" onPick={id => setDesign({ fontBody: id || undefined })} />
        </Block>
      )}

      <Block title="Tamanho e peso">
        <Segmented label="Tamanho do texto" value={design.textSize} options={TEXT_SIZES} onChange={v => setDesign({ textSize: v })} />
        <Segmented label="Peso do nome" value={design.titleWeight} options={TITLE_WEIGHTS} onChange={v => setDesign({ titleWeight: v })} />
        <Toggle label="Cargo em letras maiúsculas" checked={design.upperCargo} onChange={v => setDesign({ upperCargo: v })} />
      </Block>
    </Panel>
  );
}
