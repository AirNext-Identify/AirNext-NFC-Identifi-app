import { FX_OPTIONS } from '../../lib/attention';
import { useMemo, useState } from 'react';
import { AlignCenter, AlignLeft, AlignRight, ChevronDown, ChevronUp, ImagePlus, Plus, Search, Star, Trash2, X } from 'lucide-react';

import AppPicker from '../freebio/AppPicker';
import { IconLookEditor, SocialRow } from '../profile/IconStudioPanel';
import { StudioTile } from '../profile/StudioTile';
import { APP_BY_ID, type AppDef } from '../../lib/appsCatalog';
import { resolveLook, type IconLook, type IconStudioConfig } from '../../lib/iconStudio';
import { MAX_FREE_LINKS, safeHex, type FreeLink } from '../../lib/freeLinks';

export type LinkItem = FreeLink & { look?: IconLook; app?: string };
export type NetDef = { id: string; label: string; placeholder?: string; /** campo de texto simples (sem ícone personalizável) */ plain?: boolean };

interface Props {
  form: Record<string, any>;
  setField: (k: string, v: any) => void;
  links: LinkItem[];
  networks: NetDef[];
  studio: IconStudioConfig;
  setNetLook: (id: string, patch: Partial<IconLook> | null) => void;
  primary: string; secondary: string; light: boolean;
  inputCls: string;
  onAddBlank: () => void;
  onAddApp: (app: AppDef) => void;
  onAddStudio: (icon: string, titulo: string) => void;
  onUpdate: (id: string, patch: Partial<LinkItem>) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onPickImage: (linkId: string) => void;
}

const fold = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/**
 * “Links e Apps”: UMA lista enxuta com tudo que o visitante pode tocar (redes, contatos, apps e links livres).
 * Nada de dezenas de campos vazios: a pessoa começa em “Adicionar” (pesquisa) e só vê o que já usa.
 * Cada item abre para personalizar (título, endereço, alinhamento, cores, imagem no ícone, destaque).
 */
export default function LinksAppsManager(p: Props) {
  const { form, setField, links, networks, studio, light, inputCls } = p;
  const [adding, setAdding] = useState<null | 'menu' | 'rede' | 'app'>(null);
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  // Redes/contatos já em uso (têm valor) + as que a pessoa acabou de adicionar e ainda não preencheu.
  const [pending, setPending] = useState<string[]>([]);
  const used = useMemo(() => networks.filter(n => !!form[n.id] || pending.includes(n.id)), [networks, form, pending]);
  const free = useMemo(() => {
    const t = fold(q);
    return networks.filter(n => !used.some(u => u.id === n.id) && (!t || fold(n.label).includes(t) || fold(n.id).includes(t))).slice(0, 12);
  }, [networks, used, q]);
  const total = links.length + used.length;

  const removeNet = (id: string) => { setField(id, ''); setPending(x => x.filter(i => i !== id)); };

  return (
    <div className="space-y-4">
      {/* Adicionar */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-white">Links e apps <span className="ml-1 text-xs font-semibold text-zinc-500">{total}</span></p>
            <p className="text-[11px] text-zinc-500">Tudo que o visitante pode tocar fica aqui, em uma lista só.</p>
          </div>
          <button type="button" onClick={() => { setAdding(a => (a ? null : 'menu')); setQ(''); }} aria-expanded={!!adding}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-black text-zinc-900 active:scale-95">
            {adding ? <X className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}{adding ? 'Fechar' : 'Adicionar'}
          </button>
        </div>

        {adding === 'menu' && (
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {[
              { id: 'rede', t: 'Rede ou contato', d: 'WhatsApp, Instagram, e-mail…' },
              { id: 'app', t: 'App ou ícone', d: 'Pesquise pelo nome' },
              { id: 'link', t: 'Link novo', d: 'Título + endereço' },
            ].map(o => (
              <button key={o.id} type="button" className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left hover:border-white/25"
                onClick={() => { if (o.id === 'link') { p.onAddBlank(); setAdding(null); } else setAdding(o.id as 'rede' | 'app'); }}>
                <span className="block text-sm font-bold text-white">{o.t}</span><span className="text-[11px] text-zinc-500">{o.d}</span>
              </button>
            ))}
          </div>
        )}

        {adding === 'rede' && (
          <div className="mt-3 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden />
              <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Pesquisar rede ou contato…" aria-label="Pesquisar rede ou contato" className={`${inputCls} pl-9`} />
            </div>
            <div className="flex flex-wrap gap-2">
              {free.length === 0 && <p className="text-xs text-zinc-500">Nenhuma rede encontrada. Tente “App ou ícone”.</p>}
              {free.map(n => (
                <button key={n.id} type="button" onClick={() => { setPending(x => [...x, n.id]); setAdding(null); setOpenId(`net:${n.id}`); }}
                  className="min-h-[40px] rounded-full border border-white/10 bg-white/[0.04] px-3.5 text-xs font-bold text-zinc-200 hover:border-white/30">{n.label}</button>
              ))}
            </div>
          </div>
        )}

        {adding === 'app' && (
          <div className="mt-3">
            <AppPicker used={links.length} max={MAX_FREE_LINKS}
              onAddApp={app => { p.onAddApp(app); setAdding(null); }}
              onAddStudio={(i, t) => { p.onAddStudio(i, t); setAdding(null); }} />
          </div>
        )}
      </div>

      {total === 0 && !adding && (
        <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center">
          <p className="text-sm font-semibold text-zinc-300">Nenhum link ainda</p>
          <p className="mt-1 text-xs text-zinc-500">Toque em “Adicionar” para começar.</p>
        </div>
      )}

      {/* Redes e contatos em uso */}
      {used.map(n => {
        const open = openId === `net:${n.id}`;
        return (
          <div key={n.id} className="rounded-2xl border border-white/10 bg-white/[0.03]">
            <button type="button" onClick={() => setOpenId(open ? null : `net:${n.id}`)} aria-expanded={open} className="flex min-h-[56px] w-full items-center gap-3 px-3.5 text-left">
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-white">{n.label}</span><span className="block truncate text-[11px] text-zinc-500">{form[n.id] || 'Toque para preencher'}</span></span>
              {open ? <ChevronUp className="h-4 w-4 text-zinc-500" aria-hidden /> : <ChevronDown className="h-4 w-4 text-zinc-500" aria-hidden />}
            </button>
            {open && (
              <div className="space-y-3 border-t border-white/10 p-3.5">
                {n.plain
                  ? <label className="block"><span className="mb-1 block text-[11px] font-bold text-zinc-400">{n.label}</span>
                      <input value={form[n.id] || ''} onChange={e => setField(n.id, e.target.value)} placeholder={n.placeholder} className={inputCls} /></label>
                  : <SocialRow id={n.id} label={n.label} placeholder={n.placeholder || `Link ou @ do ${n.label}`} value={form[n.id] || ''} onValue={v => setField(n.id, v)}
                      look={studio.redes[n.id]} onLook={patch => p.setNetLook(n.id, patch)} studio={studio} primary={p.primary} secondary={p.secondary} light={light} inputCls={inputCls} />}
                <button type="button" onClick={() => removeNet(n.id)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" aria-hidden /> Remover</button>
              </div>
            )}
          </div>
        );
      })}

      {/* Links livres e apps */}
      {links.map((l, i) => {
        const open = openId === l.id;
        const align = l.align || 'left';
        return (
          <div key={l.id} className="rounded-2xl border border-white/10 bg-white/[0.03]">
            <button type="button" onClick={() => setOpenId(open ? null : l.id)} aria-expanded={open} className="flex min-h-[60px] w-full items-center gap-3 px-3.5 text-left">
              {l.imagem
                ? <img src={l.imagem} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
                : <span className="shrink-0 rounded-xl border border-white/10 p-1" style={{ background: light ? '#f4f4f5' : '#0b0b0f' }}><StudioTile look={resolveLook(studio, l.look)} primary={p.primary} secondary={p.secondary} light={light} size="sm" boxPx={32} iconPx={17} legacyEmoji={l.icone} /></span>}
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-white">{l.titulo || 'Sem título'}</span><span className="block truncate text-[11px] text-zinc-500">{l.url || (l.app && APP_BY_ID[l.app]?.label) || 'Sem endereço'}</span></span>
              {l.destaque && <Star className="h-4 w-4 shrink-0 text-amber-400" aria-label="Em destaque" />}
              {open ? <ChevronUp className="h-4 w-4 text-zinc-500" aria-hidden /> : <ChevronDown className="h-4 w-4 text-zinc-500" aria-hidden />}
            </button>
            {open && (
              <div className="space-y-4 border-t border-white/10 p-3.5">
                <label className="block"><span className="mb-1 block text-[11px] font-bold text-zinc-400">Título</span>
                  <input value={l.titulo} maxLength={60} onChange={e => p.onUpdate(l.id, { titulo: e.target.value })} placeholder="Ex.: Agende uma conversa" className={inputCls} /></label>
                <label className="block"><span className="mb-1 block text-[11px] font-bold text-zinc-400">Endereço</span>
                  <input value={l.url} inputMode="url" onChange={e => p.onUpdate(l.id, { url: e.target.value })} placeholder={(l.app && APP_BY_ID[l.app]?.placeholder) || 'https://… ou e-mail ou telefone'} className={inputCls} /></label>

                <div>
                  <span className="mb-1.5 block text-[11px] font-bold text-zinc-400">Alinhamento do título</span>
                  <div className="inline-flex rounded-xl border border-white/10 p-0.5" role="group" aria-label="Alinhamento do título">
                    {([['left', AlignLeft, 'Esquerda'], ['center', AlignCenter, 'Centro'], ['right', AlignRight, 'Direita']] as const).map(([v, Icon, lab]) => (
                      <button key={v} type="button" aria-pressed={align === v} aria-label={lab} onClick={() => p.onUpdate(l.id, { align: v })}
                        className={`flex h-10 w-12 items-center justify-center rounded-lg ${align === v ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-white'}`}><Icon className="h-4 w-4" aria-hidden /></button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {([['corTitulo', 'Cor do título', '#ffffff'], ['corFundo', 'Cor do botão', '#1f2937']] as const).map(([k, lab, def]) => {
                    const val = safeHex(l[k]);
                    return (
                      <div key={k}>
                        <span className="mb-1.5 block text-[11px] font-bold text-zinc-400">{lab}</span>
                        <div className="flex items-center gap-2">
                          <input type="color" aria-label={lab} value={val || def} onChange={e => p.onUpdate(l.id, { [k]: e.target.value } as Partial<LinkItem>)} className="h-10 w-12 cursor-pointer rounded-lg border border-white/10 bg-transparent p-0.5" />
                          {val ? <button type="button" onClick={() => p.onUpdate(l.id, { [k]: '' } as Partial<LinkItem>)} className="text-[11px] font-bold text-zinc-400 underline">Padrão</button> : <span className="text-[11px] text-zinc-600">Padrão do tema</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] font-bold text-zinc-400">Imagem no ícone</span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => p.onPickImage(l.id)} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 px-3.5 text-xs font-bold text-zinc-200 hover:border-white/30"><ImagePlus className="h-4 w-4" aria-hidden />{l.imagem ? 'Trocar imagem' : 'Enviar imagem'}</button>
                    {l.imagem && <button type="button" onClick={() => p.onUpdate(l.id, { imagem: '' })} className="text-[11px] font-bold text-red-400">Remover</button>}
                  </div>
                </div>

                {!l.imagem && (
                  <details className="rounded-xl border border-white/10 p-3">
                    <summary className="cursor-pointer text-xs font-bold text-zinc-300">Estilo do ícone</summary>
                    <div className="mt-3">
                      <IconLookEditor look={l.look || {}} onChange={patch => p.onUpdate(l.id, { look: { ...(l.look || {}), ...patch } })}
                        onReset={() => p.onUpdate(l.id, { look: l.app ? { icone: `brand:${l.app}` } : undefined, icone: '' })}
                        studio={studio} primary={p.primary} secondary={p.secondary} light={light} showButton={!!l.destaque} legacyEmoji={l.icone} />
                    </div>
                  </details>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <button type="button" onClick={() => p.onUpdate(l.id, { destaque: !l.destaque })} aria-pressed={!!l.destaque}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${l.destaque ? 'border-sky-400/60 bg-sky-400/10 text-sky-200' : 'border-white/10 text-zinc-400 hover:text-white'}`}><Star className="h-4 w-4" aria-hidden />{l.destaque ? 'Em destaque' : 'Destacar'}</button>
                  <select value={l.efeito || ''} onChange={e => p.onUpdate(l.id, { efeito: e.target.value })} aria-label="Efeito de destaque" className="min-h-[40px] rounded-lg border border-white/10 bg-zinc-900 px-2 text-xs font-bold text-zinc-300">
                    {FX_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                  </select>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => p.onMove(l.id, -1)} disabled={i === 0} aria-label="Subir" className="rounded-lg p-2.5 text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                    <button type="button" onClick={() => p.onMove(l.id, 1)} disabled={i === links.length - 1} aria-label="Descer" className="rounded-lg p-2.5 text-zinc-400 hover:bg-white/5 hover:text-white disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                    <button type="button" onClick={() => p.onRemove(l.id)} aria-label="Remover link" className="rounded-lg p-2.5 text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
