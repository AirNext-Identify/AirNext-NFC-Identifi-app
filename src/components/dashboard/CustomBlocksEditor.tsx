import { useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import {
  AlignCenter, AlignLeft, AlignRight, Check, ChevronDown, ChevronUp, Copy, Eye, EyeOff, GripVertical, Link2, Plus, Trash2, Upload, X,
} from 'lucide-react';

import ImageUploadEditor from '../upload/ImageUploadEditor';
import { IconView } from '../profile/CustomBlockView';
import {
  BLOCK_TEMPLATES, ICON_LIBRARY, ICON_NAMES, LAYOUTS, cloneBlock, fromBlockId, isCustomBlockId, newBlock, newItem, parseIcon, safeHref, safeImg, toBlockId,
  type CBAlign, type CBItem, type CBLayout, type CBShadow, type CBSize, type CustomBlock,
} from '../../lib/customBlocks';

/**
 * Construtor de blocos: o cliente cria quantos blocos quiser, com quantos itens quiser.
 * Tudo é salvo junto do perfil (profileData.__customBlocks) e a prévia ao vivo é a própria página pública.
 */

interface Props {
  blocks: CustomBlock[];
  setBlocks: Dispatch<SetStateAction<CustomBlock[]>>;
  blockOrder: string[];
  setBlockOrder: Dispatch<SetStateAction<string[]>>;
  hiddenBlocks: string[];
  setHiddenBlocks: Dispatch<SetStateAction<string[]>>;
}

type Upload = { blockId: string; itemId?: string; target: 'blockIcon' | 'itemImage' | 'itemIcon' };
type Tab = 'itens' | 'titulo' | 'estilo';

const inputCls = 'min-h-[44px] w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#4DB5FF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4DB5FF]/40';
const btnGhost = 'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3 text-xs font-bold text-zinc-300 transition hover:bg-white/10 active:scale-95 disabled:opacity-30';

/* ───────── peças pequenas ───────── */

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-zinc-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-zinc-500">{hint}</span>}
    </label>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CC8FF] ${on ? 'bg-emerald-500' : 'bg-zinc-700'}`}
    >
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  );
}

function Seg<T extends string | number>({ value, options, onChange, label }: { value: T; options: { id: T; label: ReactNode; aria?: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map(o => (
        <button
          key={String(o.id)} type="button" role="radio" aria-checked={value === o.id} aria-label={o.aria} onClick={() => onChange(o.id)}
          className={`flex min-h-[40px] items-center justify-center rounded-lg text-xs font-bold transition ${value === o.id ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-white'}`}
        >{o.label}</button>
      ))}
    </div>
  );
}

function Range({ label, value, min, max, onChange, unit = 'px' }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void; unit?: string }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between text-xs font-bold text-zinc-300">{label}<span className="font-mono text-[11px] text-zinc-500">{value}{unit}</span></span>
      <input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} className="h-11 w-full accent-[#4DB5FF]" />
    </label>
  );
}

function ColorField({ label, value, onChange, fallback }: { label: string; value?: string; onChange: (v: string | undefined) => void; fallback: string }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs font-bold text-zinc-300">{label}</span>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={label} value={value || fallback} onChange={e => onChange(e.target.value)} className="h-11 w-14 cursor-pointer rounded-xl border border-white/10 bg-transparent p-1" />
        <span className="flex-1 text-[11px] text-zinc-500">{value ? value.toUpperCase() : 'Automática'}</span>
        {value && <button type="button" onClick={() => onChange(undefined)} className="min-h-[44px] rounded-xl px-3 text-[11px] font-bold text-zinc-400 hover:bg-white/10 hover:text-white">Voltar ao padrão</button>}
      </div>
    </div>
  );
}

/** Ícone ou imagem: biblioteca, emoji ou arquivo próprio. */
function IconPicker({ value, onChange, onUpload, label }: { value?: string; onChange: (v: string | undefined) => void; onUpload: () => void; label: string }) {
  const [open, setOpen] = useState(false);
  const has = !!parseIcon(value);
  return (
    <div>
      <span className="mb-1.5 block text-xs font-bold text-zinc-300">{label}</span>
      <div className="flex items-center gap-2">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white">
          {has ? <IconView icone={value} size={22} /> : <Link2 className="h-5 w-5 text-zinc-600" aria-hidden="true" />}
        </span>
        <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className={`${btnGhost} flex-1`}>{open ? 'Fechar' : has ? 'Trocar' : 'Escolher'}</button>
        <button type="button" onClick={onUpload} className={btnGhost}><Upload className="h-4 w-4" aria-hidden="true" /> Enviar imagem</button>
        {has && <button type="button" onClick={() => onChange(undefined)} aria-label="Remover ícone" className={btnGhost}><X className="h-4 w-4" /></button>}
      </div>
      {open && (
        <div className="mt-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8" role="listbox" aria-label="Biblioteca de ícones">
            {ICON_NAMES.map(n => {
              const I = ICON_LIBRARY[n];
              const sel = value === `lucide:${n}`;
              return (
                <button key={n} type="button" role="option" aria-selected={sel} aria-label={n} title={n} onClick={() => { onChange(`lucide:${n}`); setOpen(false); }}
                  className={`flex h-11 items-center justify-center rounded-xl transition ${sel ? 'bg-white text-zinc-900' : 'text-zinc-300 hover:bg-white/10'}`}>
                  <I className="h-5 w-5" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <div className="mt-3">
            <Field label="Ou use um emoji ou figurinha" hint="Cole ou digite um emoji, por exemplo 🎧 ou ⭐">
              <input className={inputCls} maxLength={8} placeholder="🎧" value={value && !value.startsWith('lucide:') && !safeImg(value) ? value : ''} onChange={e => onChange(e.target.value || undefined)} />
            </Field>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── item ───────── */

function ItemRow({ item, open, onToggleOpen, onChange, onRemove, onMove, canUp, canDown, onUpload }: {
  item: CBItem; open: boolean; onToggleOpen: () => void; onChange: (p: Partial<CBItem>) => void; onRemove: () => void;
  onMove: (d: -1 | 1) => void; canUp: boolean; canDown: boolean; onUpload: (t: 'itemImage' | 'itemIcon') => void;
}) {
  const controls = useDragControls();
  const [confirm, setConfirm] = useState(false);
  const active = item.ativo !== false;
  const badUrl = !!item.url?.trim() && !safeHref(item.url);
  const thumb = safeImg(item.imagem);
  return (
    <Reorder.Item as="div" value={item.id} dragListener={false} dragControls={controls} className={`rounded-2xl border bg-zinc-900/80 ${active ? 'border-white/10' : 'border-white/5'}`}>
      <div className="flex items-center gap-1 p-1.5">
        <button type="button" aria-label="Arrastar para reordenar" onPointerDown={e => controls.start(e)} style={{ touchAction: 'none' }} className="flex h-11 w-9 shrink-0 cursor-grab items-center justify-center rounded-lg text-zinc-600 hover:text-zinc-300 active:cursor-grabbing">
          <GripVertical className="h-4 w-4" />
        </button>
        <button type="button" onClick={onToggleOpen} aria-expanded={open} className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/[0.06] text-zinc-300">
            {thumb ? <img src={thumb} alt="" className="h-full w-full object-cover" /> : parseIcon(item.icone) ? <IconView icone={item.icone} size={18} /> : <Link2 className="h-4 w-4 text-zinc-600" aria-hidden="true" />}
          </span>
          <span className={`min-w-0 flex-1 ${active ? '' : 'opacity-50'}`}>
            <span className="block truncate text-sm font-semibold text-white">{item.titulo || 'Item sem título'}</span>
            <span className="block truncate text-[11px] text-zinc-500">{!item.titulo.trim() ? 'Dê um título para aparecer' : !active ? 'Desativado · não aparece na página' : item.url || 'Sem link'}</span>
          </span>
          {open ? <ChevronUp className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" /> : <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />}
        </button>
        <Switch on={active} onChange={v => onChange({ ativo: v })} label={`Mostrar ${item.titulo || 'item'} na página`} />
      </div>
      {open && (
        <div className="space-y-3 border-t border-white/5 p-3">
          <Field label="Título"><input className={inputCls} maxLength={120} value={item.titulo} onChange={e => onChange({ titulo: e.target.value })} placeholder="Ex.: Ferramenta de edição" /></Field>
          <Field label="Link (URL)" hint={badUrl ? undefined : 'Pode deixar vazio para um item sem link'}>
            <input
              className={`${inputCls} ${badUrl ? 'border-red-500/60' : ''}`} inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={2000}
              value={item.url || ''} placeholder="https://..." aria-invalid={badUrl}
              onChange={e => onChange({ url: e.target.value })}
              onBlur={() => { const h = safeHref(item.url); if (h && h !== item.url?.trim()) onChange({ url: h }); }}
            />
            {badUrl && <span role="alert" className="mt-1 block text-[11px] font-semibold text-red-400">Endereço inválido. Use http://, https://, mailto: ou tel:.</span>}
          </Field>
          <Field label="Descrição (opcional)"><input className={inputCls} maxLength={300} value={item.descricao || ''} onChange={e => onChange({ descricao: e.target.value })} placeholder="Uma frase curta" /></Field>
          <IconPicker label="Ícone do item" value={item.icone} onChange={v => onChange({ icone: v })} onUpload={() => onUpload('itemIcon')} />
          <div>
            <span className="mb-1.5 block text-xs font-bold text-zinc-300">Imagem ou miniatura</span>
            <div className="flex items-center gap-2">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.04]">{thumb ? <img src={thumb} alt="" className="h-full w-full object-cover" /> : <Upload className="h-4 w-4 text-zinc-600" aria-hidden="true" />}</span>
              <button type="button" onClick={() => onUpload('itemImage')} className={`${btnGhost} flex-1`}>{thumb ? 'Trocar imagem' : 'Enviar imagem'}</button>
              {thumb && <button type="button" onClick={() => onChange({ imagem: undefined })} aria-label="Remover imagem" className={btnGhost}><X className="h-4 w-4" /></button>}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <span className="text-xs font-bold text-zinc-300">Abrir em nova aba</span>
            <Switch on={item.novaAba !== false} onChange={v => onChange({ novaAba: v })} label="Abrir em nova aba" />
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button type="button" onClick={() => onMove(-1)} disabled={!canUp} aria-label="Mover item para cima" className={btnGhost}><ChevronUp className="h-4 w-4" /></button>
            <button type="button" onClick={() => onMove(1)} disabled={!canDown} aria-label="Mover item para baixo" className={btnGhost}><ChevronDown className="h-4 w-4" /></button>
            <span className="flex-1" />
            {confirm ? (
              <>
                <button type="button" onClick={() => setConfirm(false)} className={btnGhost}>Cancelar</button>
                <button type="button" onClick={onRemove} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-500 px-3 text-xs font-bold text-[#ffffff] active:scale-95"><Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir mesmo</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirm(true)} className={`${btnGhost} text-red-300`}><Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir</button>
            )}
          </div>
        </div>
      )}
    </Reorder.Item>
  );
}

/* ───────── bloco ───────── */

function BlockCard({ block, hidden, open, onToggleOpen, onToggleHidden, onPatch, onDuplicate, onDelete, onMove, canUp, canDown, onUpload }: {
  block: CustomBlock; hidden: boolean; open: boolean; onToggleOpen: () => void; onToggleHidden: () => void;
  onPatch: (fn: (b: CustomBlock) => CustomBlock) => void; onDuplicate: () => void; onDelete: () => void;
  onMove: (d: -1 | 1) => void; canUp: boolean; canDown: boolean; onUpload: (u: Upload) => void;
}) {
  const controls = useDragControls();
  const [tab, setTab] = useState<Tab>('itens');
  const [openItem, setOpenItem] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const active = block.itens.filter(i => i.ativo !== false && i.titulo.trim()).length;
  const t = block.titulo;
  const e = block.estilo;

  const setTitulo = (p: Partial<CustomBlock['titulo']>) => onPatch(b => ({ ...b, titulo: { ...b.titulo, ...p } }));
  const setEstilo = (p: Partial<CustomBlock['estilo']>) => onPatch(b => ({ ...b, estilo: { ...b.estilo, ...p } }));
  const patchItem = (id: string, p: Partial<CBItem>) => onPatch(b => ({ ...b, itens: b.itens.map(i => (i.id === id ? { ...i, ...p } : i)) }));
  const moveItem = (id: string, d: -1 | 1) => onPatch(b => {
    const i = b.itens.findIndex(x => x.id === id); const j = i + d;
    if (i < 0 || j < 0 || j >= b.itens.length) return b;
    const n = [...b.itens]; [n[i], n[j]] = [n[j], n[i]]; return { ...b, itens: n };
  });
  const addItem = () => { const it = newItem(); onPatch(b => ({ ...b, itens: [...b.itens, it] })); setOpenItem(it.id); };
  const reorderItems = (ids: string[]) => onPatch(b => { const m = new Map(b.itens.map(i => [i.id, i])); return { ...b, itens: ids.map(id => m.get(id)).filter(Boolean) as CBItem[] }; });

  const align = (label: string): { id: CBAlign; label: ReactNode; aria: string }[] => [
    { id: 'left', label: <AlignLeft className="h-4 w-4" />, aria: `${label}: à esquerda` },
    { id: 'center', label: <AlignCenter className="h-4 w-4" />, aria: `${label}: centralizado` },
    { id: 'right', label: <AlignRight className="h-4 w-4" />, aria: `${label}: à direita` },
  ];

  return (
    <Reorder.Item as="div" value={block.id} dragListener={false} dragControls={controls} className={`rounded-3xl border bg-white/[0.03] ${hidden ? 'border-white/5' : 'border-white/10'}`}>
      <div className="flex items-center gap-1 p-2">
        <button type="button" aria-label={`Arrastar o bloco ${block.nome || 'sem nome'} para reordenar`} onPointerDown={e => controls.start(e)} style={{ touchAction: 'none' }} className="flex h-12 w-9 shrink-0 cursor-grab items-center justify-center rounded-xl text-zinc-600 hover:text-zinc-300 active:cursor-grabbing">
          <GripVertical className="h-5 w-5" />
        </button>
        <button type="button" onClick={onToggleOpen} aria-expanded={open} className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 rounded-xl text-left">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-white">
            {parseIcon(block.icone) ? <IconView icone={block.icone} size={20} /> : <Link2 className="h-5 w-5 text-zinc-500" aria-hidden="true" />}
          </span>
          <span className={`min-w-0 flex-1 ${hidden ? 'opacity-50' : ''}`}>
            <span className="block truncate text-sm font-bold text-white">{block.nome || 'Bloco sem nome'}</span>
            <span className="block truncate text-[11px] text-zinc-500">
              {block.itens.length} {block.itens.length === 1 ? 'item' : 'itens'}{block.itens.length > 0 && ` · ${active} na página`}{hidden && ' · oculto'}
            </span>
          </span>
          {open ? <ChevronUp className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" /> : <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />}
        </button>
        <button type="button" onClick={onToggleHidden} aria-pressed={hidden} aria-label={hidden ? `Mostrar ${block.nome} na página` : `Ocultar ${block.nome} da página`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white">
          {hidden ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/5 p-3 sm:p-4">
          <Seg<Tab> label="Seção do bloco" value={tab} onChange={setTab} options={[{ id: 'itens', label: `Itens (${block.itens.length})` }, { id: 'titulo', label: 'Título' }, { id: 'estilo', label: 'Estilo' }]} />

          <div className="mt-4 space-y-4">
            {tab === 'itens' && (
              <>
                {block.itens.length === 0 && <p className="rounded-2xl border border-dashed border-white/10 p-4 text-center text-xs text-zinc-500">Nenhum item ainda. Adicione links, produtos ou o que quiser, sem limite.</p>}
                <Reorder.Group as="div" axis="y" values={block.itens.map(i => i.id)} onReorder={reorderItems} className="space-y-2">
                  {block.itens.map((it, idx) => (
                    <ItemRow
                      key={it.id} item={it} open={openItem === it.id} canUp={idx > 0} canDown={idx < block.itens.length - 1}
                      onToggleOpen={() => setOpenItem(o => (o === it.id ? null : it.id))}
                      onChange={p => patchItem(it.id, p)}
                      onRemove={() => onPatch(b => ({ ...b, itens: b.itens.filter(x => x.id !== it.id) }))}
                      onMove={d => moveItem(it.id, d)}
                      onUpload={target => onUpload({ blockId: block.id, itemId: it.id, target })}
                    />
                  ))}
                </Reorder.Group>
                <button type="button" onClick={addItem} className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 text-sm font-bold text-white transition hover:bg-white/5 active:scale-[0.99]">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Adicionar item
                </button>
              </>
            )}

            {tab === 'titulo' && (
              <>
                <Field label="Nome do bloco"><input className={inputCls} maxLength={80} value={block.nome} onChange={e2 => onPatch(b => ({ ...b, nome: e2.target.value }))} placeholder="Ex.: Meus equipamentos" /></Field>
                <Field label="Descrição (opcional)" hint="Aparece abaixo do título"><input className={inputCls} maxLength={300} value={block.descricao || ''} onChange={e2 => onPatch(b => ({ ...b, descricao: e2.target.value || undefined }))} /></Field>
                <IconPicker label="Ícone, figurinha ou imagem do bloco" value={block.icone} onChange={v => onPatch(b => ({ ...b, icone: v }))} onUpload={() => onUpload({ blockId: block.id, target: 'blockIcon' })} />
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                  <span className="text-xs font-bold text-zinc-300">Mostrar o título na página</span>
                  <Switch on={t.mostrar} onChange={v => setTitulo({ mostrar: v })} label="Mostrar o título na página" />
                </div>
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-zinc-300">Posição do título</span>
                  <Seg<CBAlign> label="Posição do título" value={t.alinhamento} onChange={v => setTitulo({ alinhamento: v })} options={align('Título')} />
                </div>
                <Range label="Tamanho do título" value={t.tamanho} min={12} max={36} onChange={n => setTitulo({ tamanho: n })} />
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-zinc-300">Peso da fonte</span>
                  <Seg<number> label="Peso da fonte" value={t.peso} onChange={v => setTitulo({ peso: v as any })} options={[{ id: 400, label: 'Normal' }, { id: 600, label: 'Médio' }, { id: 700, label: 'Negrito' }, { id: 800, label: 'Forte' }]} />
                </div>
                <ColorField label="Cor do título" value={t.cor} onChange={v => setTitulo({ cor: v })} fallback="#ffffff" />
                <Range label="Espaço entre título e conteúdo" value={t.espaco} min={0} max={48} onChange={n => setTitulo({ espaco: n })} />
              </>
            )}

            {tab === 'estilo' && (
              <>
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-zinc-300">Como mostrar os itens</span>
                  <div className="grid grid-cols-2 gap-2">
                    {LAYOUTS.map(l => (
                      <button key={l.id} type="button" aria-pressed={block.layout === l.id} onClick={() => onPatch(b => ({ ...b, layout: l.id as CBLayout }))}
                        className={`min-h-[56px] rounded-2xl border-2 p-2.5 text-left transition ${block.layout === l.id ? 'border-[#4DB5FF] bg-white/[0.07]' : 'border-white/10 bg-white/[0.02] hover:border-white/25'}`}>
                        <span className="block text-xs font-bold text-white">{l.label}</span>
                        <span className="block text-[10px] leading-snug text-zinc-500">{l.hint}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-zinc-300">Alinhamento dos itens</span>
                  <Seg<CBAlign> label="Alinhamento dos itens" value={e.alinhamento} onChange={v => setEstilo({ alinhamento: v })} options={align('Itens')} />
                </div>
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-zinc-300">Tamanho dos elementos</span>
                  <Seg<CBSize> label="Tamanho dos elementos" value={e.tamanho} onChange={v => setEstilo({ tamanho: v })} options={[{ id: 'sm', label: 'Pequeno' }, { id: 'md', label: 'Médio' }, { id: 'lg', label: 'Grande' }]} />
                </div>
                <Range label="Arredondamento das bordas" value={e.raio} min={0} max={40} onChange={n => setEstilo({ raio: n })} />
                <Range label="Espaço entre itens" value={e.gap} min={0} max={32} onChange={n => setEstilo({ gap: n })} />
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-zinc-300">Sombra</span>
                  <Seg<CBShadow> label="Sombra" value={e.sombra} onChange={v => setEstilo({ sombra: v })} options={[{ id: 'none', label: 'Nenhuma' }, { id: 'sm', label: 'Leve' }, { id: 'md', label: 'Média' }, { id: 'lg', label: 'Forte' }]} />
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                  <span className="text-xs font-bold text-zinc-300">Borda nos itens</span>
                  <Switch on={e.borda} onChange={v => setEstilo({ borda: v })} label="Borda nos itens" />
                </div>
                <ColorField label="Cor dos botões ou cards" value={e.corItem} onChange={v => setEstilo({ corItem: v })} fallback="#4DB5FF" />
                <ColorField label="Cor dos textos" value={e.corTexto} onChange={v => setEstilo({ corTexto: v })} fallback="#ffffff" />
                <ColorField label="Cor de fundo do bloco" value={e.fundo} onChange={v => setEstilo({ fundo: v })} fallback="#111111" />
              </>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/5 pt-4">
            <button type="button" onClick={() => onMove(-1)} disabled={!canUp} aria-label="Mover bloco para cima" className={btnGhost}><ChevronUp className="h-4 w-4" /></button>
            <button type="button" onClick={() => onMove(1)} disabled={!canDown} aria-label="Mover bloco para baixo" className={btnGhost}><ChevronDown className="h-4 w-4" /></button>
            <button type="button" onClick={onDuplicate} className={btnGhost}><Copy className="h-4 w-4" aria-hidden="true" /> Duplicar</button>
            <span className="flex-1" />
            {confirm ? (
              <>
                <button type="button" onClick={() => setConfirm(false)} className={btnGhost}>Cancelar</button>
                <button type="button" onClick={onDelete} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-500 px-3 text-xs font-bold text-[#ffffff] active:scale-95"><Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir bloco</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirm(true)} className={`${btnGhost} text-red-300`}><Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir</button>
            )}
          </div>
        </div>
      )}
    </Reorder.Item>
  );
}

/* ───────── escolha de modelo ───────── */

function TemplateSheet({ onPick, onClose }: { onPick: (b: CustomBlock) => void; onClose: () => void }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Adicionar bloco">
      <button type="button" aria-label="Fechar" onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="relative flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-3xl border border-white/10 bg-zinc-950 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <div>
            <p className="text-base font-extrabold text-white">Adicionar bloco</p>
            <p className="text-xs text-zinc-500">Escolha um modelo ou comece do zero. Tudo pode ser editado depois.</p>
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label="Fechar" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"><X className="h-5 w-5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] pt-2">
          <button type="button" onClick={() => onPick(newBlock({ nome: '' }))} className="mb-3 flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-white p-3 text-left text-zinc-900 active:scale-[0.99]">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-white"><Plus className="h-5 w-5" aria-hidden="true" /></span>
            <span><span className="block text-sm font-extrabold">Começar do zero</span><span className="block text-xs text-zinc-600">Bloco vazio com o nome que você quiser</span></span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            {BLOCK_TEMPLATES.map(tp => (
              <button key={tp.id} type="button" onClick={() => onPick(tp.build())} className="flex min-h-[72px] flex-col items-start gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:bg-white/[0.07] active:scale-[0.98]">
                <span className="flex items-center gap-2 text-white"><IconView icone={tp.icone} size={18} /><span className="text-sm font-bold">{tp.label}</span></span>
                <span className="text-[11px] leading-snug text-zinc-500">{tp.hint}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────── editor ───────── */

export default function CustomBlocksEditor({ blocks, setBlocks, blockOrder, setBlockOrder, hiddenBlocks, setHiddenBlocks }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const [upload, setUpload] = useState<Upload | null>(null);

  // Ordem do editor = ordem da página pública (blockOrder). Blocos que ainda não estão na ordem vão ao fim.
  const ordered = useMemo(() => {
    const byId = new Map(blocks.map(b => [b.id, b]));
    const ids = blockOrder.filter(isCustomBlockId).map(fromBlockId).filter(id => byId.has(id));
    const rest = blocks.map(b => b.id).filter(id => !ids.includes(id));
    return [...ids, ...rest].map(id => byId.get(id)!) as CustomBlock[];
  }, [blocks, blockOrder]);

  /** Reescreve só as posições dos blocos personalizados em blockOrder, sem mexer nos blocos padrão. */
  const applyOrder = (ids: string[]) => setBlockOrder(prev => {
    const idSet = new Set(ids);
    const seen = new Set<string>();
    // tira ids personalizados antigos/duplicados e acrescenta os que ainda não estavam na ordem
    const base = prev.filter(id => {
      if (!isCustomBlockId(id)) return true;
      const raw = fromBlockId(id);
      if (!idSet.has(raw) || seen.has(raw)) return false;
      seen.add(raw); return true;
    });
    const withAll = [...base, ...ids.filter(id => !seen.has(id)).map(toBlockId)];
    let k = 0;
    return withAll.map(id => (isCustomBlockId(id) ? toBlockId(ids[k++]) : id));
  });

  const patch = (id: string, fn: (b: CustomBlock) => CustomBlock) => setBlocks(p => p.map(b => (b.id === id ? fn(b) : b)));

  const insertAfterLast = (prev: string[], newId: string) => {
    const lastCustom = prev.map(isCustomBlockId).lastIndexOf(true);
    const anchor = lastCustom >= 0 ? lastCustom : prev.indexOf('linksLivres');
    if (anchor < 0) return [...prev, newId];
    const n = [...prev]; n.splice(anchor + 1, 0, newId); return n;
  };

  const add = (b: CustomBlock) => {
    setBlocks(p => [...p, b]);
    setBlockOrder(p => insertAfterLast(p, toBlockId(b.id)));
    setOpen(b.id);
    setPicker(false);
  };
  const duplicate = (b: CustomBlock) => {
    const c = cloneBlock(b);
    setBlocks(p => [...p, c]);
    setBlockOrder(p => { const n = [...p]; const i = n.indexOf(toBlockId(b.id)); n.splice(i >= 0 ? i + 1 : n.length, 0, toBlockId(c.id)); return n; });
    setOpen(c.id);
  };
  const remove = (id: string) => {
    setBlocks(p => p.filter(b => b.id !== id));
    setBlockOrder(p => p.filter(x => x !== toBlockId(id)));
    setHiddenBlocks(p => p.filter(x => x !== toBlockId(id)));
    setOpen(o => (o === id ? null : o));
  };
  const move = (id: string, d: -1 | 1) => {
    const ids = ordered.map(b => b.id); const i = ids.indexOf(id); const j = i + d;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]]; applyOrder(ids);
  };
  const toggleHidden = (id: string) => setHiddenBlocks(p => (p.includes(toBlockId(id)) ? p.filter(x => x !== toBlockId(id)) : [...p, toBlockId(id)]));

  const onUploaded = (url: string) => {
    if (!upload) return;
    const { blockId, itemId, target } = upload;
    if (target === 'blockIcon') patch(blockId, b => ({ ...b, icone: url }));
    else if (itemId) patch(blockId, b => ({ ...b, itens: b.itens.map(i => (i.id === itemId ? { ...i, [target === 'itemImage' ? 'imagem' : 'icone']: url } : i)) }));
    setUpload(null);
  };

  return (
    <div className="space-y-4">
      {upload && (
        <ImageUploadEditor
          onUploaded={onUploaded} onCancel={() => setUpload(null)}
          aspect={upload.target === 'itemImage' ? 16 / 9 : 1}
          title={upload.target === 'itemImage' ? 'Imagem do item' : 'Ícone ou figurinha'}
          helperText={upload.target === 'itemImage' ? 'Aparece como miniatura ou no card do item.' : 'Use uma imagem quadrada para ficar melhor.'}
        />
      )}
      {picker && <TemplateSheet onPick={add} onClose={() => setPicker(false)} />}

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-sm font-bold text-white">🧱 Seus blocos</p>
        <p className="text-[11px] leading-relaxed text-zinc-500">Crie quantos blocos quiser (equipamentos, indicações, projetos…) e coloque quantos itens precisar. A ordem aqui é a ordem na sua página. Os itens de modelos começam desativados: preencha e ative para publicar.</p>
      </div>

      <button type="button" onClick={() => setPicker(true)} className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-white text-sm font-extrabold text-zinc-900 shadow-lg shadow-white/10 transition active:scale-[0.99]">
        <Plus className="h-5 w-5" aria-hidden="true" /> Adicionar bloco
      </button>

      {ordered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-zinc-500">Você ainda não criou blocos. Toque em “Adicionar bloco” para começar.</p>
      ) : (
        <Reorder.Group as="div" axis="y" values={ordered.map(b => b.id)} onReorder={applyOrder} className="space-y-3">
          {ordered.map((b, i) => (
            <BlockCard
              key={b.id} block={b} hidden={hiddenBlocks.includes(toBlockId(b.id))} open={open === b.id}
              onToggleOpen={() => setOpen(o => (o === b.id ? null : b.id))}
              onToggleHidden={() => toggleHidden(b.id)}
              onPatch={fn => patch(b.id, fn)}
              onDuplicate={() => duplicate(b)} onDelete={() => remove(b.id)}
              onMove={d => move(b.id, d)} canUp={i > 0} canDown={i < ordered.length - 1}
              onUpload={setUpload}
            />
          ))}
        </Reorder.Group>
      )}
    </div>
  );
}
