import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Reorder, useDragControls } from 'framer-motion';
import { AlertCircle, ChevronDown, GripVertical, LayoutGrid, Link2, Lock, MonitorPlay, Plus, Trash2, X } from 'lucide-react';

import AppPicker from '../AppPicker';
import { LinkIcon } from '../FreeBioView';
import { APP_BY_ID, newAppLink, newStudioLink, visibleBioLinks, type AppDef, type BioLink } from '../../../lib/appsCatalog';
import { newBioLink, resolveLayout, type FreeBioData } from '../../../lib/freeBio';
import { getEmbed, spotifyHint } from '../../../lib/mediaEmbed';
import type { BioDraft } from './useBioDraft';
import { Block, Field, ImageField, Panel, Segmented, Toggle, inputCls } from './ui';

const LEGACY_KEYS = ['instagram', 'whatsapp', 'tiktok', 'youtube', 'facebook', 'linkedin', 'twitter', 'site'] as const;

const hostOf = (u: string) => { try { return new URL(/^https?:/i.test(u) ? u : `https://${u}`).hostname.replace(/^www\./, ''); } catch { return u; } };

/* ───────── Uma linha da lista ───────── */

type Placement = 'player' | 'list' | 'featured' | 'icon' | 'secondary' | 'shop';
const PLACEMENT_HINT: Record<Placement, string> = {
  player: 'Banner grande: o vídeo, álbum ou playlist toca na própria página, junto aos outros links.',
  list: 'Aparece na lista principal, como um botão, na ordem em que você organizou.',
  featured: 'Cartão largo com a imagem em destaque, na lista principal.',
  icon: 'Só o ícone, na fileira junto ao perfil (início da página).',
  shop: 'Sai da página inicial e vai para a aba Shop (botão Links | Shop no topo). Ideal para produtos, loja, catálogo e ofertas.',
  secondary: 'Ícone pequeno com nome, na área de apps secundários. Em Layout você escolhe se fica no início ou perto do rodapé.',
};

function LinkRow({ l, open, onToggleOpen, update, remove, d, fillSolid }: {
  l: BioLink; open: boolean; onToggleOpen: () => void; update: (patch: Partial<BioLink>) => void; remove: () => void; d: BioDraft; fillSolid: boolean;
}) {
  const controls = useDragControls();
  const app = l.app ? APP_BY_ID[l.app] : undefined;
  const valid = visibleBioLinks([l]).length === 1;
  const problem = !l.titulo.trim() ? 'Falta o título' : !valid ? 'Falta o endereço' : '';
  const off = !!l.hidden;
  const href = visibleBioLinks([l])[0]?.href || '';
  const embed = getEmbed(href);
  const asPlayer = !!embed && !l.asIcon;
  const placement: Placement = l.secondary ? 'secondary' : l.shop ? 'shop' : l.asIcon ? 'icon' : embed ? 'player' : l.featured && l.imagem ? 'featured' : 'list';
  const placements: { id: Placement; name: string }[] = embed
    ? [{ id: 'player', name: 'Banner com player' }, { id: 'shop', name: 'Aba Shop' }, { id: 'icon', name: 'Ícone no topo' }, { id: 'secondary', name: 'App secundário' }]
    : [{ id: 'list', name: 'Botão na lista' }, ...(l.imagem ? [{ id: 'featured' as Placement, name: 'Cartão grande' }] : []), { id: 'shop', name: 'Aba Shop' }, { id: 'icon', name: 'Ícone no topo' }, { id: 'secondary', name: 'App secundário' }];

  return (
    <Reorder.Item value={l} as="li" dragListener={false} dragControls={controls} className="list-none" whileDrag={{ scale: 1.01, boxShadow: '0 12px 30px rgba(0,0,0,0.45)' }}>
      <div className={`overflow-hidden rounded-2xl border bg-zinc-900/60 transition-colors ${open ? 'border-white/25' : 'border-white/10'}`}>
        <div className="flex items-center gap-1.5 p-2">
          <button
            type="button"
            aria-label={`Arrastar ${l.titulo || 'link'} para reordenar`}
            onPointerDown={e => controls.start(e)}
            className="flex h-11 w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-zinc-600 hover:text-zinc-300 active:cursor-grabbing"
          >
            <GripVertical className="h-5 w-5" />
          </button>
          <button type="button" onClick={onToggleOpen} aria-expanded={open} className={`flex min-h-[48px] min-w-0 flex-1 items-center gap-3 rounded-xl px-1 text-left ${off ? 'opacity-50' : ''}`}>
            <LinkIcon link={l} size={40} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-white">{l.titulo || 'Sem título'}</span>
              <span className={`block truncate text-xs ${problem ? 'text-rose-400' : 'text-zinc-500'}`}>
                {problem ? <span className="inline-flex items-center gap-1"><AlertCircle className="h-3 w-3" />{problem}</span> : (
                  <span className="inline-flex items-center gap-1.5">
                    {asPlayer && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-px text-[10px] font-bold text-emerald-300"><MonitorPlay className="h-3 w-3" aria-hidden="true" />Player</span>}
                    {l.shop && <span className="rounded-full bg-emerald-500/15 px-1.5 py-px text-[10px] font-bold text-emerald-300">Shop</span>}
                    {l.secondary && <span className="rounded-full bg-sky-500/15 px-1.5 py-px text-[10px] font-bold text-sky-300">Secundário</span>}
                    <span className="truncate">{hostOf(l.url) || app?.label}</span>
                  </span>
                )}
              </span>
            </span>
            <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={!off}
            aria-label={off ? `Mostrar ${l.titulo || 'link'} na página` : `Esconder ${l.titulo || 'link'} da página`}
            onClick={() => update({ hidden: !off })}
            className={`relative mr-1 h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${off ? 'bg-zinc-700' : 'bg-emerald-500'}`}
          >
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${off ? 'left-0.5' : 'left-[22px]'}`} />
          </button>
        </div>

        {open && (
          <div className="space-y-4 border-t border-white/10 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Título do botão" htmlFor={`t-${l.id}`}>
                <input id={`t-${l.id}`} className={inputCls} maxLength={40} value={l.titulo} onChange={e => update({ titulo: e.target.value })} />
              </Field>
              <Field label={app ? `Endereço do ${app.label}` : 'Endereço (link)'} htmlFor={`u-${l.id}`}>
                <input
                  id={`u-${l.id}`}
                  className={inputCls}
                  placeholder={app?.placeholder || 'https://...'}
                  inputMode={app?.kind === 'phone' ? 'tel' : 'url'}
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={l.url}
                  onChange={e => update({ url: e.target.value })}
                />
                {spotifyHint(l.url) && <p role="alert" className="mt-1.5 text-xs font-semibold text-amber-300">{spotifyHint(l.url)}</p>}
              </Field>
            </div>
            {!l.app && !(l.icone || '').startsWith('lucide:') && (
              <Field label="Emoji no botão" hint="(opcional)" htmlFor={`e-${l.id}`}>
                <input id={`e-${l.id}`} className={`${inputCls} !w-20 text-center`} maxLength={2} placeholder="😀" value={l.icone || ''} onChange={e => update({ icone: e.target.value })} />
              </Field>
            )}
            <ImageField
              label={asPlayer ? 'Capa do banner (opcional)' : 'Imagem do botão (opcional)'}
              hint={asPlayer ? 'Aparece antes do play. Sem imagem usamos a capa do vídeo ou a cor da marca.' : 'Vira a miniatura do botão ou a imagem do cartão grande.'}
              value={l.imagem}
              aspect="h-24"
              busy={d.busy === `link-${l.id}`}
              onPick={async f => { const u = await d.upload(f, `link-${l.id}`); if (u) update({ imagem: u }); }}
              onRemove={() => update({ imagem: undefined, featured: undefined })}
            />
            <div className="space-y-3.5 border-t border-white/10 pt-4">
              <Segmented<Placement>
                label="Onde este link aparece"
                value={placement}
                cols={2}
                options={placements}
                onChange={v => update({
                  secondary: v === 'secondary' ? true : undefined,
                  shop: v === 'shop' ? true : undefined,
                  asIcon: v === 'icon' ? true : undefined,
                  featured: v === 'featured' ? true : undefined,
                  embed: v === 'list' && embed ? false : undefined,
                })}
              />
              <p className="text-xs leading-relaxed text-zinc-500">{PLACEMENT_HINT[placement]}</p>
              {(placement === 'list' || placement === 'featured') && !embed && fillSolid && (
                <Toggle label="Botão preenchido" hint="Desligado, o botão fica suave. Em Botões você muda o estilo de todos." checked={l.destaque !== false} onChange={v => update({ destaque: v })} />
              )}
            </div>
            <button type="button" onClick={remove} className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3 text-sm font-semibold text-red-400 hover:bg-red-500/10">
              <Trash2 className="h-4 w-4" /> Remover
            </button>
          </div>
        )}
      </div>
    </Reorder.Item>
  );
}

/* ───────── Painel "Adicionar" ───────── */

function AddPanel({ used, max, onApp, onStudio, onLink, onClose, secondary, onSecondary }: {
  used: number; max: number; onApp: (a: AppDef) => void; onStudio: (icon: string, title: string) => void; onLink: (title: string, url: string) => void; onClose: () => void;
  secondary: boolean; onSecondary: (v: boolean) => void;
}) {
  const [tab, setTab] = useState<'app' | 'link'>('app');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const tabCls = (on: boolean) => `flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition ${on ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-zinc-200'}`;
  return (
    <div className="space-y-4 rounded-2xl border border-white/15 bg-zinc-900/80 p-4">
      <div className="flex items-center gap-2">
        <div role="tablist" aria-label="O que adicionar" className="flex flex-1 gap-1 rounded-xl border border-white/10 bg-black/20 p-1">
          <button role="tab" aria-selected={tab === 'app'} type="button" onClick={() => setTab('app')} className={tabCls(tab === 'app')}><LayoutGrid className="h-4 w-4" /> App</button>
          <button role="tab" aria-selected={tab === 'link'} type="button" onClick={() => setTab('link')} className={tabCls(tab === 'link')}><Link2 className="h-4 w-4" /> Link</button>
        </div>
        <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/10"><X className="h-5 w-5" /></button>
      </div>
      <Toggle label="Adicionar como app secundário" hint="Vai para a área compacta de apps, não para a lista principal." checked={secondary} onChange={onSecondary} />
      {tab === 'app' ? (
        <AppPicker used={used} max={max} onAddApp={onApp} onAddStudio={onStudio} />
      ) : (
        <div className="space-y-3">
          <Field label="Título" htmlFor="add-title"><input id="add-title" className={inputCls} maxLength={40} value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex.: Meu portfólio" /></Field>
          <Field label="Endereço" htmlFor="add-url"><input id="add-url" className={inputCls} inputMode="url" autoCapitalize="none" autoCorrect="off" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..." /></Field>
          <button
            type="button"
            disabled={!title.trim() || used >= max}
            onClick={() => onLink(title.trim(), url.trim())}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-white font-bold text-zinc-900 transition hover:bg-zinc-200 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" /> Adicionar link
          </button>
        </div>
      )}
    </div>
  );
}

/* ───────── Seção ───────── */

export default function LinksSection({ d }: { d: BioDraft }) {
  const { data, set, pro, maxLinks } = d;
  const links = (data.linksLivres || []) as BioLink[];
  const [adding, setAdding] = useState(links.length === 0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [asSecondary, setAsSecondary] = useState(false);
  const full = links.length >= maxLinks;
  const fillSolid = resolveLayout(data).design.btnFill === 'solid';
  const hasLegacy = pro && LEGACY_KEYS.some(k => ((data as any)[k] || '').trim());

  const put = (nl: BioLink) => { set({ linksLivres: [...links, asSecondary ? { ...nl, secondary: true } : nl].slice(0, maxLinks) }); setOpenId(nl.id); setAdding(false); };
  const update = (id: string, patch: Partial<BioLink>) => set({ linksLivres: links.map(l => (l.id === id ? { ...l, ...patch } : l)) });
  const remove = (id: string) => { set({ linksLivres: links.filter(l => l.id !== id) }); setOpenId(o => (o === id ? null : o)); };

  return (
    <Panel
      title="Links e apps"
      description="Adicione, arraste para reordenar e use o interruptor para esconder um link sem apagar."
      aside={<span className="rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-zinc-400">{pro ? `${links.length} · ilimitado` : `${links.length} de ${maxLinks}`}</span>}
    >
      {!adding && (
        <button
          type="button"
          onClick={() => setAdding(true)}
          disabled={full}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-white font-bold text-zinc-900 transition hover:bg-zinc-200 disabled:opacity-40"
        >
          <Plus className="h-5 w-5" /> Adicionar
        </button>
      )}
      {full && !pro && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[#4DB5FF]/30 bg-[#4DB5FF]/10 p-3">
          <Lock className="h-4 w-4 shrink-0 text-[#7CC8FF]" aria-hidden="true" />
          <p className="min-w-0 flex-1 basis-40 text-xs font-semibold text-[#D6EDFF]">Limite de {maxLinks} links do plano grátis. Links ilimitados são do Pro.</p>
          <Link to="/dashboard/pro" className="text-xs font-bold text-[#7CC8FF] hover:underline">Assinar o Pro</Link>
        </div>
      )}

      {adding && (
        <AddPanel
          used={links.length}
          max={maxLinks}
          onClose={() => setAdding(false)}
          secondary={asSecondary}
          onSecondary={setAsSecondary}
          onApp={a => put(newAppLink(a))}
          onStudio={(icon, title) => put(newStudioLink(icon, title))}
          onLink={(title, url) => put({ ...newBioLink(), titulo: title, url })}
        />
      )}

      {links.length === 0 ? (
        !adding && <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-zinc-500">Nenhum link ainda. Toque em Adicionar para começar.</p>
      ) : (
        <Reorder.Group axis="y" values={links} onReorder={next => set({ linksLivres: next })} as="ul" className="space-y-2.5">
          {links.map(l => (
            <LinkRow
              key={l.id}
              l={l}
              d={d}
              open={openId === l.id}
              fillSolid={fillSolid}
              onToggleOpen={() => setOpenId(o => (o === l.id ? null : l.id))}
              update={patch => update(l.id, patch)}
              remove={() => remove(l.id)}
            />
          ))}
        </Reorder.Group>
      )}

      {/* Redes sociais antigas do Pro: só aparecem para quem já preencheu */}
      {hasLegacy && (
        <Block title="Redes sociais (antigas)" hint="Continuam aparecendo no topo. Para novas redes, use Adicionar → App.">
          <div className="grid gap-3 sm:grid-cols-2">
            {([['instagram', 'Instagram', '@usuario'], ['whatsapp', 'WhatsApp', '5547999999999'], ['tiktok', 'TikTok', '@usuario'], ['youtube', 'YouTube', '@canal'], ['facebook', 'Facebook', 'link da página'], ['linkedin', 'LinkedIn', 'link do perfil'], ['twitter', 'X (Twitter)', '@usuario'], ['site', 'Site', 'https://...']] as const).map(([k, name, ph]) => (
              <Field key={k} label={name} htmlFor={`fb-${k}`}>
                <input id={`fb-${k}`} className={inputCls} placeholder={ph} value={(data as any)[k] || ''} onChange={e => set({ [k]: e.target.value } as Partial<FreeBioData>)} />
              </Field>
            ))}
          </div>
        </Block>
      )}

      {/* Plano grátis: recursos do editor completo ficam visíveis, mas bloqueados (liberam no Pro) */}
      {!pro && (
        <Block title="Recursos do Pro" hint="Bloqueados no plano grátis. Com o Pro você libera o editor completo.">
          <ul className="grid gap-2 sm:grid-cols-2">
            {['Catálogo e cardápio', 'Agendamento inteligente', 'Horário de funcionamento', 'Pix e Wi-Fi com QR Code', 'Galeria de fotos e vídeos', 'Avaliações e depoimentos', 'Redes e contatos completos', 'Links e apps sem limite'].map(t => (
              <li key={t} className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-zinc-500">
                <Lock className="h-4 w-4 shrink-0 text-[#7CC8FF]" aria-hidden="true" />{t}
              </li>
            ))}
          </ul>
          <Link to="/dashboard/pro" className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#4DB5FF] text-sm font-bold text-zinc-900 transition hover:bg-[#7CC8FF]">
            Liberar com o Pro
          </Link>
        </Block>
      )}
    </Panel>
  );
}
