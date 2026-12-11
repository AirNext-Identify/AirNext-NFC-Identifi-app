import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, MapPin, Minus, Plus, ShoppingBag, Store, Trash2, X, MessageCircle } from 'lucide-react';
import {
  CatalogItem, CatalogConfig, CartLine, OrderForm, OrderErrors, EMPTY_ORDER_FORM, PAGAMENTOS,
  groupByCategoria, formatBRL, basePrice, fromPrice, unitPrice, parseCatalogConfig, orderTotals,
  validateOrder, buildOrderMessage, buildWhatsappUrl, normalizeWhatsappNumber, pickWhatsapp,
} from '../../lib/catalogoPro';
import { contrastOn, normHex } from '../../lib/iconStudio';

type Props = {
  items: CatalogItem[];
  phone?: string;          // WhatsApp/telefone do negócio (habilita o pedido)
  storeName?: string;
  accent?: string;         // cor principal do perfil
  light?: boolean;         // fundo claro?
  radius?: number;
  titulo?: string;
  /** Alinhamento do título da seção (Estúdio → Seções). Sem valor, mantém o padrão. */
  titleAlign?: 'left' | 'center' | 'right';
  config?: Partial<CatalogConfig> | null;
  /** 'grid' = vitrine de loja (2 por linha, foto grande em cima), como a aba Shop do Linktree. */
  layout?: 'list' | 'grid';
};

const CLIENTE_KEY = 'airnext:cliente';

/* ─── helpers ───────────────────────────────────────────────── */

const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

function loadCliente(): Partial<OrderForm> {
  try {
    const raw = localStorage.getItem(CLIENTE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}
function saveCliente(f: OrderForm) {
  try {
    const { nome, telefone, rua, numero, bairro, complemento, referencia } = f;
    localStorage.setItem(CLIENTE_KEY, JSON.stringify({ nome, telefone, rua, numero, bairro, complemento, referencia }));
  } catch { /* navegação privada: ignora */ }
}

/* ─── folha (bottom sheet no celular, janela no desktop) ────── */

function Sheet({ onClose, label, light, children }: { onClose: () => void; label: string; light: boolean; children: ReactNode }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, []);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] shadow-2xl sm:rounded-[28px]"
        style={{ background: light ? '#ffffff' : '#111113', color: light ? '#18181b' : '#ffffff' }}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

const CloseBtn = ({ onClose, light }: { onClose: () => void; light: boolean }) => (
  <button
    type="button"
    onClick={onClose}
    aria-label="Fechar"
    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95"
    style={{ background: light ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.12)' }}
  >
    <X className="h-5 w-5" />
  </button>
);

/* ─── detalhes do produto ───────────────────────────────────── */

function ProductSheet({
  item, canOrder, accent, onAcc, light, radius, onAdd, onClose,
}: {
  item: CatalogItem; canOrder: boolean; accent: string; onAcc: string; light: boolean; radius: number;
  onAdd: (line: CartLine, buyNow: boolean) => void; onClose: () => void;
}) {
  const opts = item.opcoes.filter(o => o.nome.trim());
  const ads = item.adicionais.filter(a => a.nome.trim());
  const photos = [item.imagem, ...item.fotos].filter(Boolean);
  const [opcaoId, setOpcaoId] = useState<string | null>(opts[0]?.id ?? null);
  const [adIds, setAdIds] = useState<string[]>([]);
  const [obs, setObs] = useState('');
  const [qtd, setQtd] = useState(1);
  const [idx, setIdx] = useState(0);

  const sub = light ? 'text-zinc-500' : 'text-zinc-400';
  const soft = light ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)';
  const unit = unitPrice(item, opcaoId, adIds);
  const orderable = canOrder && item.disponivel && unit > 0;

  const toggleAd = (id: string) => setAdIds(a => (a.includes(id) ? a.filter(x => x !== id) : [...a, id]));

  const add = (buyNow: boolean) => {
    const opt = opts.find(o => o.id === opcaoId);
    const adNames = ads.filter(a => adIds.includes(a.id)).map(a => a.nome);
    onAdd({
      key: [item.id, opcaoId || '', [...adIds].sort().join(','), obs.trim()].join('|'),
      itemId: item.id, nome: item.nome, opcao: opt?.nome || '', adicionais: adNames, obs: obs.trim(), qtd, unit,
    }, buyNow);
  };

  return (
    <Sheet onClose={onClose} label={`Detalhes de ${item.nome}`} light={light}>
      <div className="overflow-y-auto overscroll-contain">
        <div className="relative">
          {photos.length > 0 ? (
            <>
              <div
                className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onScroll={e => setIdx(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
              >
                {photos.map((src, i) => (
                  <img key={src + i} src={src} alt={i === 0 ? item.nome : `${item.nome} — foto ${i + 1}`} className="aspect-[4/3] w-full shrink-0 snap-center object-cover" loading={i === 0 ? 'eager' : 'lazy'} />
                ))}
              </div>
              {photos.length > 1 && (
                <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5" aria-hidden>
                  {photos.map((_, i) => (
                    <span key={i} className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-5 bg-white' : 'w-1.5 bg-white/55'}`} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex aspect-[16/7] w-full items-center justify-center" style={{ background: soft }}>
              <ShoppingBag className={`h-10 w-10 ${sub}`} aria-hidden />
            </div>
          )}
          <div className="absolute right-3 top-3"><CloseBtn onClose={onClose} light={false} /></div>
        </div>

        <div className="space-y-5 p-5">
          <div>
            <div className="flex items-start gap-2">
              <h3 className="flex-1 text-xl font-bold leading-tight">{item.nome}</h3>
              {item.tag && <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: accent, color: onAcc }}>{item.tag}</span>}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              {opts.length > 0 && !(item.precoPromo != null) ? (
                <span className="text-lg font-bold">a partir de {formatBRL(fromPrice(item))}</span>
              ) : item.precoPromo != null && item.preco != null ? (
                <>
                  <span className="text-lg font-bold" style={{ color: accent }}>{formatBRL(item.precoPromo)}</span>
                  <span className={`text-sm line-through ${sub}`}>{formatBRL(item.preco)}</span>
                </>
              ) : item.preco != null ? <span className="text-lg font-bold">{formatBRL(item.preco)}</span>
                : <span className={`text-sm ${sub}`}>Preço sob consulta</span>}
            </div>
            {item.descricao && <p className={`mt-3 text-[15px] leading-relaxed ${light ? 'text-zinc-700' : 'text-zinc-300'}`}>{item.descricao}</p>}
          </div>

          {item.detalhes.trim() && (
            <div className="p-4" style={{ background: soft, borderRadius: radius }}>
              <p className={`mb-1.5 text-[11px] font-bold uppercase tracking-wider ${sub}`}>Mais detalhes</p>
              <p className="whitespace-pre-line text-sm leading-relaxed">{item.detalhes}</p>
            </div>
          )}

          {opts.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm font-bold">{item.opcoesTitulo.trim() || 'Escolha uma opção'}</legend>
              <div className="space-y-2" role="radiogroup">
                {opts.map(o => {
                  const on = opcaoId === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setOpcaoId(o.id)}
                      className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left transition active:scale-[0.99]"
                      style={{ background: soft, borderRadius: radius, boxShadow: on ? `inset 0 0 0 2px ${accent}` : undefined }}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2" style={{ borderColor: on ? accent : 'currentColor', opacity: on ? 1 : 0.35 }}>
                        {on && <span className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />}
                      </span>
                      <span className="flex-1 text-[15px] font-medium">{o.nome}</span>
                      <span className="text-sm font-semibold">{formatBRL(o.preco > 0 ? o.preco : basePrice(item))}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {ads.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm font-bold">Adicionais <span className={`font-normal ${sub}`}>(opcional)</span></legend>
              <div className="space-y-2">
                {ads.map(a => {
                  const on = adIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggleAd(a.id)}
                      className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left transition active:scale-[0.99]"
                      style={{ background: soft, borderRadius: radius, boxShadow: on ? `inset 0 0 0 2px ${accent}` : undefined }}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2" style={{ borderColor: on ? accent : 'currentColor', background: on ? accent : 'transparent', opacity: on ? 1 : 0.35 }}>
                        {on && <Check className="h-3.5 w-3.5" style={{ color: onAcc }} strokeWidth={3} />}
                      </span>
                      <span className="flex-1 text-[15px] font-medium">{a.nome}</span>
                      <span className="text-sm font-semibold">+ {formatBRL(a.preco)}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {orderable && (
            <div>
              <label htmlFor="cat-obs" className="mb-2 block text-sm font-bold">Observação <span className={`font-normal ${sub}`}>(opcional)</span></label>
              <textarea
                id="cat-obs"
                rows={2}
                maxLength={200}
                value={obs}
                onChange={e => setObs(e.target.value)}
                placeholder="Ex.: sem cebola, ponto da carne, embrulhar para presente…"
                className="w-full resize-none px-4 py-3 text-[15px] outline-none placeholder:opacity-50"
                style={{ background: soft, borderRadius: radius }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3 border-t p-4" style={{ borderColor: light ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)' }}>
        {orderable ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="flex h-14 shrink-0 items-center gap-1 rounded-full px-1.5" style={{ background: soft }}>
                <button type="button" aria-label="Menos" disabled={qtd <= 1} onClick={() => setQtd(q => Math.max(1, q - 1))} className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30 active:scale-95"><Minus className="h-5 w-5" /></button>
                <span className="w-7 text-center text-base font-bold" aria-live="polite">{qtd}</span>
                <button type="button" aria-label="Mais" onClick={() => setQtd(q => Math.min(99, q + 1))} className="flex h-11 w-11 items-center justify-center rounded-full active:scale-95"><Plus className="h-5 w-5" /></button>
              </div>
              <span className="text-lg font-bold">{formatBRL(unit * qtd)}</span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => add(false)} aria-label="Adicionar à sacola" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-90" style={{ boxShadow: `inset 0 0 0 1.5px ${accent}`, color: 'inherit' }}>
                <ShoppingBag className="h-5 w-5" aria-hidden />
              </button>
              <button type="button" onClick={() => add(true)} className="flex h-11 flex-1 items-center justify-center rounded-full px-5 text-[15px] font-semibold transition active:scale-[0.98]" style={{ background: accent, color: onAcc }}>
                Comprar
              </button>
            </div>
          </>
        ) : (
          <p className={`text-center text-sm ${sub}`}>{!item.disponivel ? 'Produto esgotado no momento.' : 'Pedidos online indisponíveis. Fale com a loja.'}</p>
        )}
      </div>
    </Sheet>
  );
}

/* ─── finalizar pedido ──────────────────────────────────────── */

function Field({ label, error, children, id }: { label: string; error?: string; children: ReactNode; id: string }) {
  return (
    <div data-err={error ? '1' : undefined}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold">{label}</label>
      {children}
      {error && <p className="mt-1.5 text-[13px] font-medium text-red-500" role="alert">{error}</p>}
    </div>
  );
}

function CheckoutSheet({
  lines, cfg, storeName, phone, accent, onAcc, light, radius, setQty, remove, onClose, onSent,
}: {
  lines: CartLine[]; cfg: CatalogConfig; storeName: string; phone: string; accent: string; onAcc: string; light: boolean; radius: number;
  setQty: (key: string, d: number) => void; remove: (key: string) => void; onClose: () => void; onSent: () => void;
}) {
  const [form, setForm] = useState<OrderForm>(() => ({
    ...EMPTY_ORDER_FORM, ...loadCliente(),
    tipo: cfg.entrega ? 'entrega' : 'retirada', pagamento: '', troco: '', obs: '',
  }));
  const [errors, setErrors] = useState<OrderErrors>({});
  const [sentUrl, setSentUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  const sub = light ? 'text-zinc-500' : 'text-zinc-400';
  const soft = light ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)';
  const line = light ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)';
  const set = <K extends keyof OrderForm>(k: K, v: OrderForm[K]) => {
    setForm(f => ({ ...f, [k]: v }));
    if (k in errors) setErrors(e => { const n = { ...e }; delete (n as any)[k]; return n; });
  };
  const { subtotal, taxa, total } = orderTotals(lines, cfg, form.tipo);
  const inputCls = 'h-12 w-full px-4 text-[15px] outline-none placeholder:opacity-50 focus:ring-2';
  const inputStyle = { background: soft, borderRadius: Math.min(radius, 16), ['--tw-ring-color' as any]: accent };
  const pagamentos = PAGAMENTOS.filter(p => cfg.pagamentos.includes(p.id));

  const submit = () => {
    const errs = validateOrder(form, cfg, subtotal);
    setErrors(errs);
    if (Object.keys(errs).length) {
      requestAnimationFrame(() => bodyRef.current?.querySelector('[data-err="1"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    saveCliente(form);
    const url = buildWhatsappUrl(phone, buildOrderMessage(storeName, lines, cfg, form));
    setSentUrl(url);
    onSent();
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const copyPix = async () => {
    try { await navigator.clipboard.writeText(cfg.chavePix); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* sem permissão */ }
  };

  if (sentUrl) {
    return (
      <Sheet onClose={onClose} label="Pedido enviado" light={light}>
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: accent, color: onAcc }}><Check className="h-8 w-8" strokeWidth={3} /></div>
          <h3 className="text-xl font-bold">Pedido pronto para enviar</h3>
          <p className={`text-[15px] leading-relaxed ${sub}`}>Abrimos o WhatsApp com o seu pedido. Toque em <strong>enviar</strong> na conversa para a loja receber e confirmar.</p>
          <a href={sentUrl} target="_blank" rel="noopener noreferrer" className="flex h-14 w-full items-center justify-center gap-2 rounded-full text-[15px] font-bold" style={{ background: accent, color: onAcc }}>
            <MessageCircle className="h-5 w-5" /> Abrir WhatsApp novamente
          </a>
          <button type="button" onClick={onClose} className="h-12 w-full rounded-full text-[15px] font-semibold" style={{ background: soft }}>Voltar ao cardápio</button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet onClose={onClose} label="Finalizar pedido" light={light}>
      <div className="flex items-center justify-between gap-3 border-b p-4" style={{ borderColor: line }}>
        <h3 className="text-lg font-bold">Finalizar pedido</h3>
        <CloseBtn onClose={onClose} light={light} />
      </div>

      <div ref={bodyRef} className="space-y-6 overflow-y-auto overscroll-contain p-5">
        {lines.length === 0 ? (
          <p className={`py-8 text-center text-[15px] ${sub}`}>Seu pedido está vazio.</p>
        ) : (
          <>
            <section aria-label="Itens do pedido" className="space-y-2">
              {lines.map(l => (
                <div key={l.key} className="flex items-center gap-3 p-3" style={{ background: soft, borderRadius: radius }}>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold leading-tight">{l.nome}{l.opcao ? <span className={`font-normal ${sub}`}> · {l.opcao}</span> : null}</p>
                    {l.adicionais.length > 0 && <p className={`mt-0.5 text-xs ${sub}`}>+ {l.adicionais.join(', ')}</p>}
                    {l.obs && <p className={`mt-0.5 text-xs ${sub}`}>Obs: {l.obs}</p>}
                    <p className="mt-1 text-sm font-bold">{formatBRL(l.unit * l.qtd)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button type="button" aria-label={l.qtd === 1 ? 'Remover item' : 'Menos'} onClick={() => (l.qtd === 1 ? remove(l.key) : setQty(l.key, -1))} className="flex h-11 w-11 items-center justify-center rounded-full active:scale-95">
                      {l.qtd === 1 ? <Trash2 className="h-[18px] w-[18px] text-red-500" /> : <Minus className="h-[18px] w-[18px]" />}
                    </button>
                    <span className="w-6 text-center text-[15px] font-bold">{l.qtd}</span>
                    <button type="button" aria-label="Mais" onClick={() => setQty(l.key, 1)} className="flex h-11 w-11 items-center justify-center rounded-full active:scale-95"><Plus className="h-[18px] w-[18px]" /></button>
                  </div>
                </div>
              ))}
            </section>

            {cfg.aviso && <p className="px-1 text-[13px] font-medium" style={{ opacity: 0.8 }}>ℹ️ {cfg.aviso}</p>}

            <section className="space-y-4" aria-label="Seus dados">
              <h4 className="text-sm font-bold">Seus dados</h4>
              <Field id="ck-nome" label="Nome" error={errors.nome}>
                <input id="ck-nome" className={inputCls} style={inputStyle} autoComplete="name" value={form.nome} onChange={e => set('nome', e.target.value)} placeholder="Como podemos te chamar?" />
              </Field>
              <Field id="ck-tel" label="WhatsApp / telefone" error={errors.telefone}>
                <input id="ck-tel" className={inputCls} style={inputStyle} inputMode="tel" autoComplete="tel" value={form.telefone} onChange={e => set('telefone', maskPhone(e.target.value))} placeholder="(11) 99999-9999" />
              </Field>
            </section>

            <section className="space-y-3" aria-label="Como receber">
              <h4 className="text-sm font-bold">Como você quer receber?</h4>
              <div className="grid grid-cols-2 gap-2" role="radiogroup">
                {([['entrega', 'Entrega', MapPin], ['retirada', 'Retirar no local', Store]] as const)
                  .filter(([id]) => (id === 'entrega' ? cfg.entrega : cfg.retirada))
                  .map(([id, label, Icon]) => {
                    const on = form.tipo === id;
                    return (
                      <button key={id} type="button" role="radio" aria-checked={on} onClick={() => set('tipo', id)}
                        className="flex h-14 items-center justify-center gap-2 text-[15px] font-semibold transition active:scale-[0.98]"
                        style={{ background: on ? accent : soft, color: on ? onAcc : undefined, borderRadius: radius }}>
                        <Icon className="h-[18px] w-[18px]" /> {label}
                      </button>
                    );
                  })}
              </div>

              {form.tipo === 'entrega' && (
                <div className="space-y-4 pt-1">
                  <Field id="ck-rua" label="Rua" error={errors.rua}>
                    <input id="ck-rua" className={inputCls} style={inputStyle} autoComplete="address-line1" value={form.rua} onChange={e => set('rua', e.target.value)} placeholder="Nome da rua" />
                  </Field>
                  <div className="grid grid-cols-[110px_1fr] gap-3">
                    <Field id="ck-num" label="Número" error={errors.numero}>
                      <input id="ck-num" className={inputCls} style={inputStyle} value={form.numero} onChange={e => set('numero', e.target.value)} placeholder="123" />
                    </Field>
                    <Field id="ck-bairro" label="Bairro" error={errors.bairro}>
                      <input id="ck-bairro" className={inputCls} style={inputStyle} value={form.bairro} onChange={e => set('bairro', e.target.value)} placeholder="Bairro" />
                    </Field>
                  </div>
                  <Field id="ck-comp" label="Complemento (opcional)">
                    <input id="ck-comp" className={inputCls} style={inputStyle} value={form.complemento} onChange={e => set('complemento', e.target.value)} placeholder="Apto, bloco, casa…" />
                  </Field>
                  <Field id="ck-ref" label="Ponto de referência (opcional)">
                    <input id="ck-ref" className={inputCls} style={inputStyle} value={form.referencia} onChange={e => set('referencia', e.target.value)} placeholder="Ex.: ao lado da padaria" />
                  </Field>
                </div>
              )}
            </section>

            <section className="space-y-3" aria-label="Pagamento" data-err={errors.pagamento ? '1' : undefined}>
              <h4 className="text-sm font-bold">Forma de pagamento</h4>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Forma de pagamento">
                {pagamentos.map(p => {
                  const on = form.pagamento === p.id;
                  return (
                    <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => set('pagamento', p.id)}
                      className="flex min-h-[52px] items-center justify-center px-3 text-center text-[14px] font-semibold transition active:scale-[0.98]"
                      style={{ background: on ? accent : soft, color: on ? onAcc : undefined, borderRadius: radius }}>
                      {p.label}
                    </button>
                  );
                })}
              </div>
              {errors.pagamento && <p className="text-[13px] font-medium text-red-500" role="alert">{errors.pagamento}</p>}

              {form.pagamento === 'dinheiro' && cfg.troco && (
                <Field id="ck-troco" label="Troco para quanto? (opcional)">
                  <input id="ck-troco" className={inputCls} style={inputStyle} inputMode="decimal" value={form.troco} onChange={e => set('troco', e.target.value)} placeholder="Ex.: 100,00 — ou deixe vazio se não precisa" />
                </Field>
              )}
              {form.pagamento === 'pix' && cfg.chavePix && (
                <div className="flex items-center gap-3 p-3" style={{ background: soft, borderRadius: radius }}>
                  <div className="min-w-0 flex-1">
                    <p className={`text-[11px] font-bold uppercase tracking-wider ${sub}`}>Chave Pix</p>
                    <p className="break-all text-sm font-semibold">{cfg.chavePix}</p>
                  </div>
                  <button type="button" onClick={copyPix} className="flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold" style={{ background: accent, color: onAcc }}>
                    {copied ? <><Check className="h-4 w-4" /> Copiado</> : <><Copy className="h-4 w-4" /> Copiar</>}
                  </button>
                </div>
              )}
            </section>

            <Field id="ck-obs" label="Observações do pedido (opcional)">
              <textarea id="ck-obs" rows={2} maxLength={300} className="w-full resize-none px-4 py-3 text-[15px] outline-none placeholder:opacity-50 focus:ring-2" style={inputStyle}
                value={form.obs} onChange={e => set('obs', e.target.value)} placeholder="Algo que a loja precise saber?" />
            </Field>

            <section className="space-y-2 p-4" style={{ background: soft, borderRadius: radius }} aria-label="Resumo">
              <div className="flex justify-between text-[15px]"><span className={sub}>Subtotal</span><span className="font-semibold">{formatBRL(subtotal)}</span></div>
              {form.tipo === 'entrega' && (
                <div className="flex justify-between text-[15px]"><span className={sub}>Entrega</span><span className="font-semibold">{taxa > 0 ? formatBRL(taxa) : 'Grátis / a combinar'}</span></div>
              )}
              <div className="flex justify-between border-t pt-2 text-lg font-bold" style={{ borderColor: line }}><span>Total</span><span>{formatBRL(total)}</span></div>
            </section>

            {errors.minimo && <p className="text-center text-sm font-semibold text-red-500" role="alert" data-err="1">{errors.minimo}</p>}
          </>
        )}
      </div>

      {lines.length > 0 && (
        <div className="border-t p-4" style={{ borderColor: line }}>
          <button type="button" onClick={submit} className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full text-base font-bold transition active:scale-[0.98]" style={{ background: accent, color: onAcc }}>
            <MessageCircle className="h-5 w-5" /> Finalizar pedido no WhatsApp · {formatBRL(total)}
          </button>
        </div>
      )}
    </Sheet>
  );
}

/* ─── catálogo (lista) ──────────────────────────────────────── */

export default function CatalogoProPublic({
  items, phone, storeName, accent = '#22c55e', light = false, radius = 16, titulo = 'Cardápio', titleAlign, config, layout = 'list',
}: Props) {
  const cfg = useMemo(() => parseCatalogConfig(config), [config]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [detail, setDetail] = useState<CatalogItem | null>(null);
  const [checkout, setCheckout] = useState(false);

  const visiveis = useMemo(() => items.filter(i => i.nome.trim()), [items]);
  const grupos = useMemo(() => groupByCategoria(visiveis), [visiveis]);

  const destino = pickWhatsapp(cfg.whatsapp, phone);
  const canOrder = normalizeWhatsappNumber(destino).length >= 12;
  const acc = normHex(accent);
  const onAcc = acc ? contrastOn(acc) : '#ffffff';

  const addLine = useCallback((l: CartLine) => {
    setCart(c => {
      const hit = c.find(x => x.key === l.key);
      return hit ? c.map(x => (x.key === l.key ? { ...x, qtd: Math.min(99, x.qtd + l.qtd) } : x)) : [...c, l];
    });
  }, []);
  const setQty = useCallback((key: string, d: number) =>
    setCart(c => c.map(x => (x.key === key ? { ...x, qtd: Math.max(1, Math.min(99, x.qtd + d)) } : x))), []);
  const removeLine = useCallback((key: string) => setCart(c => c.filter(x => x.key !== key)), []);

  if (!visiveis.length) return null;

  const text = light ? 'text-zinc-900' : 'text-white';
  const sub = light ? 'text-zinc-500' : 'text-zinc-400';
  const card = light ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)';
  const count = cart.reduce((s, l) => s + l.qtd, 0);
  const total = cart.reduce((s, l) => s + l.qtd * l.unit, 0);
  const inCart = (id: string) => cart.filter(l => l.itemId === id).reduce((s, l) => s + l.qtd, 0);

  const quickAdd = (i: CatalogItem) => {
    const simple = !i.opcoes.some(o => o.nome.trim()) && !i.adicionais.some(a => a.nome.trim());
    if (!simple) { setDetail(i); return; }
    const u = unitPrice(i, null, []);
    addLine({ key: `${i.id}|||`, itemId: i.id, nome: i.nome, opcao: '', adicionais: [], obs: '', qtd: 1, unit: u });
  };

  // "Comprar": itens simples vão direto para o pedido; com opções/adicionais abre os detalhes para escolher.
  const quickBuy = (i: CatalogItem) => {
    const simple = !i.opcoes.some(o => o.nome.trim()) && !i.adicionais.some(a => a.nome.trim());
    if (!simple) { setDetail(i); return; }
    const u = unitPrice(i, null, []);
    addLine({ key: `${i.id}|||`, itemId: i.id, nome: i.nome, opcao: '', adicionais: [], obs: '', qtd: 1, unit: u });
    setCheckout(true);
  };

  return (
    <section className="space-y-4">
      <h3 className={`text-sm font-bold uppercase tracking-wider ${text}`} style={titleAlign ? { textAlign: titleAlign } : undefined}>{titulo}</h3>

      {grupos.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {grupos.map(g => (
            <a key={g.categoria} href={`#cat-${encodeURIComponent(g.categoria)}`}
              onClick={e => { e.preventDefault(); document.getElementById(`cat-${g.categoria}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
              className={`flex min-h-[44px] shrink-0 items-center rounded-full px-4 text-[13px] font-semibold ${text}`} style={{ background: card }}>
              {g.categoria}
            </a>
          ))}
        </div>
      )}

      {grupos.map(g => (
        <div key={g.categoria} id={`cat-${g.categoria}`} className="scroll-mt-4 space-y-2.5">
          {grupos.length > 1 && <p className={`text-xs font-semibold ${sub}`}>{g.categoria}</p>}
          {layout === 'grid' ? (
            <div className="grid grid-cols-2 gap-3">
              {g.itens.map(i => {
                const hasOpts = i.opcoes.some(o => o.nome.trim());
                const price = fromPrice(i);
                const n = inCart(i.id);
                return (
                  <button
                    key={i.id}
                    type="button"
                    onClick={() => setDetail(i)}
                    aria-label={`Ver ${i.nome}`}
                    className="group relative flex min-w-0 flex-col overflow-hidden text-left transition active:scale-[0.97]"
                    style={{ background: card, borderRadius: radius + 6, boxShadow: i.destaque ? `0 0 0 1.5px ${accent}` : `inset 0 0 0 1px ${light ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)'}` }}
                  >
                    <span className="relative block aspect-[4/5] w-full overflow-hidden" style={{ background: light ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)' }}>
                      {i.imagem ? (
                        <img src={i.imagem} alt="" loading="lazy" decoding="async" className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${i.disponivel ? '' : 'opacity-50 grayscale'}`} />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center"><ShoppingBag className={`h-9 w-9 ${sub}`} aria-hidden /></span>
                      )}
                      {i.tag && <span className="absolute left-2 top-2 rounded-full px-2.5 py-1 text-[10px] font-bold shadow" style={{ background: accent, color: onAcc }}>{i.tag}</span>}
                      {!i.disponivel && <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1 text-center text-[11px] font-bold text-white">Esgotado</span>}
                      {n > 0 && <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold shadow" style={{ background: accent, color: onAcc }}>{n}</span>}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 p-3">
                      <span className={`line-clamp-2 text-[14px] font-semibold leading-tight ${text}`}>{i.nome}</span>
                      <span className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
                        {i.precoPromo != null && i.preco != null ? (
                          <>
                            <span className="text-[13px] font-bold" style={{ color: accent }}>{formatBRL(i.precoPromo)}</span>
                            <span className={`text-[11px] line-through ${sub}`}>{formatBRL(i.preco)}</span>
                          </>
                        ) : price > 0 ? (
                          <span className={`text-[13px] ${sub}`}>{hasOpts ? 'a partir de ' : ''}{formatBRL(price)}</span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : g.itens.map(i => {
            const hasOpts = i.opcoes.some(o => o.nome.trim());
            const price = fromPrice(i);
            const n = inCart(i.id);
            const showAdd = canOrder && i.disponivel && price > 0;
            return (
              <div key={i.id} className="overflow-hidden" style={{ background: card, borderRadius: radius, border: i.destaque ? `1px solid ${accent}` : undefined }}>
                <button
                  type="button"
                  onClick={() => setDetail(i)}
                  aria-label={`Ver detalhes de ${i.nome}`}
                  className={`flex w-full gap-3 p-3 text-left transition active:opacity-80 ${i.disponivel ? '' : 'opacity-50'}`}
                >
                  {i.imagem && <img src={i.imagem} alt="" loading="lazy" className="h-24 w-24 shrink-0 object-cover" style={{ borderRadius: Math.max(8, radius - 4) }} />}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start gap-2">
                      <h4 className={`flex-1 text-[15px] font-semibold leading-tight ${text}`}>{i.nome}</h4>
                      {i.tag && <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: accent, color: onAcc }}>{i.tag}</span>}
                    </div>
                    {i.descricao && <p className={`mt-1 line-clamp-2 text-xs ${sub}`}>{i.descricao}</p>}
                    <div className="mt-auto flex items-baseline gap-2 pt-2">
                      {!i.disponivel ? <span className={`text-xs ${sub}`}>Esgotado</span>
                        : hasOpts && i.precoPromo == null ? <span className={`text-sm font-bold ${text}`}>a partir de {formatBRL(price)}</span>
                        : i.precoPromo != null && i.preco != null ? (
                          <>
                            <span className="text-sm font-bold" style={{ color: accent }}>{formatBRL(i.precoPromo)}</span>
                            <span className={`text-xs line-through ${sub}`}>{formatBRL(i.preco)}</span>
                          </>
                        ) : i.preco != null ? <span className={`text-sm font-bold ${text}`}>{formatBRL(i.preco)}</span> : null}
                    </div>
                  </div>
                </button>
                {showAdd && (
                  <div className="flex items-center justify-end gap-2 px-3 pb-3">
                    <button
                      type="button"
                      onClick={() => quickAdd(i)}
                      aria-label={hasOpts || i.adicionais.length ? `Escolher opções de ${i.nome} e adicionar à sacola` : `Adicionar ${i.nome} à sacola`}
                      className={`relative flex h-8 w-8 items-center justify-center rounded-full transition active:scale-90 ${text}`}
                      style={{ boxShadow: `inset 0 0 0 1.5px ${accent}` }}
                    >
                      <ShoppingBag className="h-4 w-4" aria-hidden />
                      {n > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none" style={{ background: accent, color: onAcc }}>{n}</span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => quickBuy(i)}
                      aria-label={`Comprar ${i.nome}`}
                      className="flex h-8 items-center justify-center rounded-full px-4 text-[13px] font-semibold transition active:scale-95"
                      style={{ background: accent, color: onAcc }}
                    >
                      Comprar
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}

      {count > 0 && canOrder && (
        <button
          type="button"
          onClick={() => setCheckout(true)}
          className="sticky bottom-3 z-10 flex h-14 w-full items-center justify-between gap-3 px-6 text-[15px] font-bold shadow-2xl transition active:scale-[0.98]"
          style={{ background: accent, color: onAcc, borderRadius: Math.max(radius, 28) }}
        >
          <span className="flex items-center gap-2.5"><ShoppingBag className="h-5 w-5" />Ver sacola ({count})</span>
          <span>{formatBRL(total)}</span>
        </button>
      )}

      {detail && (
        <ProductSheet
          item={detail}
          canOrder={canOrder}
          accent={accent}
          onAcc={onAcc}
          light={light}
          radius={radius}
          onAdd={(l, buyNow) => { addLine(l); setDetail(null); if (buyNow) setCheckout(true); }}
          onClose={() => setDetail(null)}
        />
      )}

      {checkout && (
        <CheckoutSheet
          lines={cart}
          cfg={cfg}
          storeName={storeName || ''}
          phone={destino}
          accent={accent}
          onAcc={onAcc}
          light={light}
          radius={radius}
          setQty={setQty}
          remove={removeLine}
          onClose={() => setCheckout(false)}
          onSent={() => setCart([])}
        />
      )}
    </section>
  );
}
