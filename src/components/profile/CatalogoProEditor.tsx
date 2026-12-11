import { useState } from 'react';
import { ChevronUp, ChevronDown, Trash2, Plus, Star, Eye, EyeOff, SlidersHorizontal, ImagePlus, X, Truck } from 'lucide-react';
import {
  CatalogItem, CatalogConfig, CatalogOption, DEFAULT_CATALOG_CONFIG, PAGAMENTOS, PagamentoId,
  newCatalogItem, newCatalogOption, parsePrecoInput, PRESETS,
} from '../../lib/catalogoPro';

type Props = {
  items: CatalogItem[];
  onChange: (items: CatalogItem[]) => void;
  /** Configuração do pedido (entrega, retirada, pagamentos…). */
  config?: CatalogConfig;
  onConfigChange?: (c: CatalogConfig) => void;
  /** Opcional: plugue seu ImageUploadEditor aqui (retorna a URL final). */
  onUploadImage?: (file: File) => Promise<string>;
  /** Abre o ImageUploadEditor do Perfil para o produto (recorte + upload). Tem prioridade sobre onUploadImage. */
  onPickImage?: (id: string) => void;
  /** Abre o ImageUploadEditor para ADICIONAR uma foto extra ao produto. */
  onPickExtraImage?: (id: string) => void;
};

const input = 'w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40';
const lbl = 'text-[10.5px] font-bold text-zinc-500 uppercase tracking-wider mb-1.5 block';
const chip = (on: boolean) =>
  `min-h-[44px] px-4 rounded-xl text-xs font-bold border transition-all ${on ? 'border-neon-500 bg-neon-600 text-white shadow-sm shadow-neon-600/25' : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/30 hover:text-white'}`;

function Switch({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${value ? 'bg-neon-600' : 'bg-zinc-700/70'}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full shadow transition-transform ${value ? 'translate-x-6 bg-white' : 'translate-x-1 bg-white'}`} />
    </button>
  );
}

/** Lista editável de variações / adicionais. */
function OptionList({
  title, hint, options, onChange, namePlaceholder, pricePlaceholder,
}: {
  title: string; hint: string; options: CatalogOption[]; onChange: (o: CatalogOption[]) => void;
  namePlaceholder: string; pricePlaceholder: string;
}) {
  const patch = (id: string, p: Partial<CatalogOption>) => onChange(options.map(o => (o.id === id ? { ...o, ...p } : o)));
  return (
    <div className="space-y-2">
      <div>
        <span className={lbl}>{title}</span>
        <p className="text-[11px] text-zinc-500 -mt-1">{hint}</p>
      </div>
      {options.map(o => (
        <div key={o.id} className="flex items-center gap-2">
          <input className={input} placeholder={namePlaceholder} value={o.nome} maxLength={40} onChange={e => patch(o.id, { nome: e.target.value })} />
          <input className={`${input} !w-28 shrink-0`} inputMode="decimal" placeholder={pricePlaceholder}
            key={`${o.id}-${o.preco}`} defaultValue={o.preco || ''} onBlur={e => patch(o.id, { preco: parsePrecoInput(e.target.value) ?? 0 })} />
          <button type="button" aria-label="Remover" onClick={() => onChange(options.filter(x => x.id !== o.id))}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...options, newCatalogOption()])}
        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-dashed border-white/15 text-xs font-semibold text-zinc-300 hover:bg-white/5">
        <Plus className="h-4 w-4" /> Adicionar
      </button>
    </div>
  );
}

export default function CatalogoProEditor({ items, onChange, config, onConfigChange, onUploadImage, onPickImage, onPickExtraImage }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const categorias = [...new Set(items.map(i => i.categoria).filter(Boolean))];
  const cfg = config ?? DEFAULT_CATALOG_CONFIG;
  const setCfg = (p: Partial<CatalogConfig>) => onConfigChange?.({ ...cfg, ...p });

  const patch = (id: string, p: Partial<CatalogItem>) =>
    onChange(items.map(i => (i.id === id ? { ...i, ...p } : i)));
  const move = (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[idx], next[j]] = [next[j], next[idx]];
    onChange(next);
  };
  const upload = async (id: string, file?: File) => {
    if (!file || !onUploadImage) return;
    setBusy(id);
    try { patch(id, { imagem: await onUploadImage(file) }); } finally { setBusy(null); }
  };
  const togglePag = (id: PagamentoId) =>
    setCfg({ pagamentos: cfg.pagamentos.includes(id) ? cfg.pagamentos.filter(p => p !== id) : [...cfg.pagamentos, id] });

  return (
    <div className="space-y-4">
      {onConfigChange && (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-zinc-300"><Truck className="h-4 w-4" /></div>
            <div>
              <p className="text-xs font-bold text-white">Pedido pelo WhatsApp</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">O cliente abre o produto, monta o pedido, informa endereço e pagamento e finaliza direto no seu WhatsApp.</p>
            </div>
          </div>

          <div>
            <span className={lbl}>Como o cliente recebe</span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setCfg({ entrega: !cfg.entrega, ...(!cfg.entrega ? {} : !cfg.retirada ? { retirada: true } : {}) })} className={chip(cfg.entrega)}>Entrega</button>
              <button type="button" onClick={() => setCfg({ retirada: !cfg.retirada, ...(!cfg.retirada ? {} : !cfg.entrega ? { entrega: true } : {}) })} className={chip(cfg.retirada)}>Retirada no local</button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={lbl} htmlFor="cfg-taxa">Taxa de entrega (R$)</label>
              <input id="cfg-taxa" className={input} inputMode="decimal" placeholder="Ex.: 6,00"
                key={`taxa-${cfg.taxaEntrega ?? ''}`} defaultValue={cfg.taxaEntrega ?? ''} onBlur={e => setCfg({ taxaEntrega: parsePrecoInput(e.target.value) })} />
            </div>
            <div>
              <label className={lbl} htmlFor="cfg-min">Pedido mínimo (R$)</label>
              <input id="cfg-min" className={input} inputMode="decimal" placeholder="Ex.: 25,00"
                key={`min-${cfg.pedidoMinimo ?? ''}`} defaultValue={cfg.pedidoMinimo ?? ''} onBlur={e => setCfg({ pedidoMinimo: parsePrecoInput(e.target.value) })} />
            </div>
          </div>

          <div>
            <span className={lbl}>Formas de pagamento aceitas</span>
            <div className="flex flex-wrap gap-2">
              {PAGAMENTOS.map(p => (
                <button key={p.id} type="button" onClick={() => togglePag(p.id)} aria-pressed={cfg.pagamentos.includes(p.id)} className={chip(cfg.pagamentos.includes(p.id))}>{p.label}</button>
              ))}
            </div>
          </div>

          {cfg.pagamentos.includes('dinheiro') && (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-white">Perguntar o troco</p>
                <p className="text-[11px] text-zinc-500">Quando o pagamento for em dinheiro.</p>
              </div>
              <Switch value={cfg.troco} onChange={v => setCfg({ troco: v })} label="Perguntar o troco" />
            </div>
          )}

          {cfg.pagamentos.includes('pix') && (
            <div>
              <label className={lbl} htmlFor="cfg-pix">Chave Pix (aparece para o cliente copiar)</label>
              <input id="cfg-pix" className={input} placeholder="CPF, CNPJ, e-mail, celular ou chave aleatória" maxLength={140} value={cfg.chavePix} onChange={e => setCfg({ chavePix: e.target.value })} />
            </div>
          )}

          <div>
            <label className={lbl} htmlFor="cfg-aviso">Aviso no pedido (opcional)</label>
            <input id="cfg-aviso" className={input} placeholder="Ex.: Entrega em até 50 min · Taxa varia por bairro" maxLength={160} value={cfg.aviso} onChange={e => setCfg({ aviso: e.target.value })} />
          </div>

          <div>
            <label className={lbl} htmlFor="cfg-wpp">WhatsApp que recebe os pedidos (opcional)</label>
            <input id="cfg-wpp" className={input} inputMode="tel" placeholder="Vazio = usa o WhatsApp do perfil" maxLength={30} value={cfg.whatsapp} onChange={e => setCfg({ whatsapp: e.target.value })} />
          </div>
        </div>
      )}

      {items.length === 0 && (
        <div className="rounded-xl border border-dashed border-white/15 p-4 text-center">
          <p className="text-sm text-zinc-300 mb-3">Comece com um modelo de categorias:</p>
          <div className="flex flex-wrap justify-center gap-2">
            {Object.entries(PRESETS).map(([nome, cats]) => (
              <button key={nome} type="button"
                onClick={() => onChange(cats.slice(0, 2).map(c => newCatalogItem(c)))}
                className="min-h-[44px] px-4 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white">
                {nome}
              </button>
            ))}
          </div>
        </div>
      )}

      <datalist id="catalogo-cats">
        {[...new Set([...categorias, ...Object.values(PRESETS).flat()])].map(c => <option key={c} value={c} />)}
      </datalist>

      {items.map((it, idx) => {
        const open = openId === it.id;
        const extras = it.opcoes.length + it.adicionais.length + it.fotos.length + (it.detalhes.trim() ? 1 : 0);
        return (
          <div key={it.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-2">
            <div className="flex gap-3">
              {onPickImage ? (
                <button type="button" onClick={() => onPickImage(it.id)}
                  className="shrink-0 w-20 h-20 rounded-lg bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center text-[10px] text-zinc-500 cursor-pointer">
                  {it.imagem ? <img src={it.imagem} alt="" className="w-full h-full object-cover" /> : 'Foto'}
                </button>
              ) : (
                <label className="shrink-0 w-20 h-20 rounded-lg bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center text-[10px] text-zinc-500 cursor-pointer">
                  {it.imagem ? <img src={it.imagem} alt="" className="w-full h-full object-cover" /> : (busy === it.id ? '...' : 'Foto')}
                  {onUploadImage && <input type="file" accept="image/*" hidden onChange={e => upload(it.id, e.target.files?.[0])} />}
                </label>
              )}
              <div className="flex-1 space-y-2 min-w-0">
                <input className={input} placeholder="Nome (ex.: X-Bacon Artesanal)" value={it.nome} onChange={e => patch(it.id, { nome: e.target.value })} />
                <input className={input} list="catalogo-cats" placeholder="Categoria (ex.: Hambúrgueres)" value={it.categoria} onChange={e => patch(it.id, { categoria: e.target.value })} />
              </div>
            </div>

            {!onUploadImage && !onPickImage && (
              <input className={input} placeholder="URL da foto (https://...)" value={it.imagem} onChange={e => patch(it.id, { imagem: e.target.value })} />
            )}

            <textarea className={input} rows={2} placeholder="Descrição curta (aparece na lista)" value={it.descricao} onChange={e => patch(it.id, { descricao: e.target.value })} />

            <div className="grid grid-cols-3 gap-2">
              <input className={input} inputMode="decimal" placeholder="Preço" key={`p-${it.id}-${it.preco ?? ''}`} defaultValue={it.preco ?? ''} onBlur={e => patch(it.id, { preco: parsePrecoInput(e.target.value) })} />
              <input className={input} inputMode="decimal" placeholder="Promo" key={`pp-${it.id}-${it.precoPromo ?? ''}`} defaultValue={it.precoPromo ?? ''} onBlur={e => patch(it.id, { precoPromo: parsePrecoInput(e.target.value) })} />
              <input className={input} placeholder="Selo" value={it.tag} onChange={e => patch(it.id, { tag: e.target.value })} />
            </div>

            <button type="button" onClick={() => setOpenId(open ? null : it.id)} aria-expanded={open}
              className={`flex min-h-[48px] w-full items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-all ${open ? 'border-neon-500/50 bg-white/[0.07] text-white' : 'border-white/10 text-zinc-300 hover:border-white/25'}`}>
              <SlidersHorizontal className="h-4 w-4" />
              Detalhes, fotos, variações e adicionais
              {extras > 0 && <span className="rounded-full bg-neon-600 px-2 py-0.5 text-[10px] font-bold text-white">{extras}</span>}
              <ChevronDown className={`ml-auto h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
              <div className="space-y-5 rounded-xl border border-white/8 bg-black/20 p-3.5">
                <div>
                  <label className={lbl} htmlFor={`det-${it.id}`}>Detalhes do produto</label>
                  <textarea id={`det-${it.id}`} className={input} rows={4} maxLength={900}
                    placeholder="Ingredientes, tamanho, tempo de preparo, composição, garantia… (aparece na aba do produto)"
                    value={it.detalhes} onChange={e => patch(it.id, { detalhes: e.target.value })} />
                </div>

                <div className="space-y-2">
                  <span className={lbl}>Fotos extras ({it.fotos.length}/8)</span>
                  <div className="flex flex-wrap gap-2">
                    {it.fotos.map((src, i) => (
                      <div key={src + i} className="relative h-16 w-16 overflow-hidden rounded-lg border border-white/10">
                        <img src={src} alt="" className="h-full w-full object-cover" />
                        <button type="button" aria-label="Remover foto" onClick={() => patch(it.id, { fotos: it.fotos.filter((_, k) => k !== i) })}
                          className="absolute right-0.5 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-[#ffffff]"><X className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                    {it.fotos.length < 8 && onPickExtraImage && (
                      <button type="button" onClick={() => onPickExtraImage(it.id)} aria-label="Adicionar foto extra"
                        className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-white/20 text-zinc-400 hover:text-white hover:bg-white/5"><ImagePlus className="h-5 w-5" /></button>
                    )}
                  </div>
                  {!onPickExtraImage && it.fotos.length < 8 && (
                    <input className={input} placeholder="Cole a URL de uma foto extra e tecle Enter"
                      onKeyDown={e => {
                        if (e.key !== 'Enter') return;
                        e.preventDefault();
                        const v = e.currentTarget.value.trim();
                        if (/^https?:\/\//i.test(v)) { patch(it.id, { fotos: [...it.fotos, v] }); e.currentTarget.value = ''; }
                      }} />
                  )}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className={lbl} htmlFor={`ot-${it.id}`}>Título das variações</label>
                    <input id={`ot-${it.id}`} className={input} placeholder="Ex.: Tamanho, Sabor, Cor" maxLength={30} value={it.opcoesTitulo} onChange={e => patch(it.id, { opcoesTitulo: e.target.value })} />
                  </div>
                  <OptionList
                    title="Variações (o cliente escolhe uma)"
                    hint="Cada variação tem o preço final. Ex.: P R$ 30 · M R$ 40 · G R$ 50. Preço vazio usa o preço do produto."
                    options={it.opcoes}
                    onChange={opcoes => patch(it.id, { opcoes })}
                    namePlaceholder="Ex.: Grande"
                    pricePlaceholder="Preço"
                  />
                </div>

                <OptionList
                  title="Adicionais (o cliente marca quantos quiser)"
                  hint="O valor é somado ao preço. Ex.: Bacon extra + R$ 6."
                  options={it.adicionais}
                  onChange={adicionais => patch(it.id, { adicionais })}
                  namePlaceholder="Ex.: Bacon extra"
                  pricePlaceholder="+ R$"
                />
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                <button type="button" title="Destaque" aria-label="Destaque" onClick={() => patch(it.id, { destaque: !it.destaque })}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg ${it.destaque ? 'text-orange-400 bg-orange-400/10' : 'text-zinc-400 hover:bg-white/5'}`}><Star className="h-4 w-4" /></button>
                <button type="button" title={it.disponivel ? 'Disponível' : 'Esgotado'} aria-label={it.disponivel ? 'Marcar como esgotado' : 'Marcar como disponível'} onClick={() => patch(it.id, { disponivel: !it.disponivel })}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg ${it.disponivel ? 'text-emerald-400 hover:bg-white/5' : 'text-zinc-500 bg-white/5'}`}>
                  {it.disponivel ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
              </div>
              <div className="flex gap-1">
                <button type="button" aria-label="Subir" disabled={idx === 0} onClick={() => move(idx, -1)} className="flex h-11 w-11 items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Descer" disabled={idx === items.length - 1} onClick={() => move(idx, 1)} className="flex h-11 w-11 items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                <button type="button" aria-label="Remover" onClick={() => onChange(items.filter(i => i.id !== it.id))} className="flex h-11 w-11 items-center justify-center rounded-lg text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
        );
      })}

      <button type="button" onClick={() => onChange([...items, newCatalogItem(items[items.length - 1]?.categoria || '')])}
        className="w-full flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-neon-600 hover:bg-neon-500 text-sm font-semibold text-white shadow-sm shadow-neon-600/25">
        <Plus className="h-4 w-4" /> Adicionar produto
      </button>
    </div>
  );
}
