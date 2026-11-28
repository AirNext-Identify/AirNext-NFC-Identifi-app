import { useMemo, useState } from 'react';
import { Link2, Loader2, Search, Unlink } from 'lucide-react';
import { Modal } from '@/components/admin/ui/Modal';
import { cn } from '@/lib/adminUtils';
import { PRODUCT_TYPE_LABELS, type Customer, type Product } from '@/types/admin';

interface Props {
  /** Produto aberto no detalhe. */
  product: Product;
  /** Todos os produtos (padrão e Google). */
  products: Product[];
  customers: Customer[];
  onClose: () => void;
  onLink: (primaryId: string, childIds: string[]) => Promise<boolean>;
  onUnlink: (childId: string) => Promise<boolean>;
}

const fieldCls =
  'h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-9 pr-3 text-sm text-zinc-100 outline-none focus:border-zinc-700';

const ACTIVE_STATUSES = ['Ativado', 'Expirando', 'Renovado'];

/** Produto ativado em nome de um cliente e que ainda não está vinculado a outro: pode ser o principal. */
const canBePrimary = (p: Product) => !!p.customerId && ACTIVE_STATUSES.includes(p.status) && !p.linkedTo;
/** Produto livre (sem cliente, aguardando ativação, sem vínculo): pode ser vinculado a um principal. */
const canBeLinked = (p: Product) => !p.customerId && p.status === 'Disponível para ativação' && !p.linkedTo;

function typeLabel(p: Product) {
  return p.type ? PRODUCT_TYPE_LABELS[p.type] : p.productLine === 'GOOGLE' ? 'Plaquinha Google' : 'Produto';
}

/**
 * Vincula produtos entre si. O produto vinculado passa a abrir exatamente o que o principal abre
 * (perfil, avaliações do Google, bloqueio e validade seguem o principal). Não mexe no cliente:
 * a união é entre produtos.
 *
 *  • Aberto a partir de um produto ATIVADO  → escolhe os produtos livres que vão se juntar a ele.
 *  • Aberto a partir de um produto LIVRE    → escolhe o produto ativado ao qual ele vai se juntar.
 *  • Aberto a partir de um produto VINCULADO → mostra o principal e permite desvincular.
 */
export function LinkProductsModal({ product, products, customers, onClose, onLink, onUnlink }: Props) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const customerName = (p: Product) => customers.find((c) => c.id === p.customerId)?.name;

  const principal = product.linkedTo ? products.find((p) => p.id === product.linkedTo) : undefined;
  const children = useMemo(() => products.filter((p) => p.linkedTo === product.id), [products, product.id]);

  const role: 'child' | 'primary' | 'free' | 'none' = product.linkedTo
    ? 'child'
    : canBePrimary(product)
      ? 'primary'
      : canBeLinked(product)
        ? 'free'
        : 'none';

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      role === 'primary'
        ? products.filter((p) => p.id !== product.id && canBeLinked(p))
        : role === 'free'
          ? products.filter((p) => p.id !== product.id && canBePrimary(p))
          : [];
    if (!q) return base;
    return base.filter((p) => {
      const c = customers.find((x) => x.id === p.customerId);
      return `${p.internalCode} ${p.activationCode} ${typeLabel(p)} ${c?.name || ''} ${c?.company || ''}`.toLowerCase().includes(q);
    });
  }, [products, customers, product.id, role, query]);

  const toggle = (id: string) => {
    if (role === 'free') setPicked([id]);
    else setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const submit = async () => {
    if (!picked.length || busy) return;
    setBusy(true);
    const ok = role === 'free' ? await onLink(picked[0], [product.id]) : await onLink(product.id, picked);
    setBusy(false);
    if (ok) onClose();
  };

  const unlink = async (id: string) => {
    setBusy(true);
    await onUnlink(id);
    setBusy(false);
  };

  const description =
    role === 'child'
      ? 'Este produto está vinculado a outro e abre o mesmo que ele.'
      : role === 'primary'
        ? 'Junte outros produtos livres a este. Todos abrem o mesmo perfil/destino.'
        : role === 'free'
          ? 'Escolha o produto ativado ao qual este vai se juntar.'
          : 'Só dá para vincular produtos livres (aguardando ativação) a um produto ativado.';

  return (
    <Modal
      isOpen
      onClose={busy ? () => {} : onClose}
      title={`Vincular produtos — ${product.internalCode}`}
      description={description}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        {role === 'child' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm">
              <p className="text-xs text-zinc-500">Produto principal</p>
              <p className="mt-0.5 font-medium text-zinc-100">{principal ? `${principal.internalCode} · ${principal.activationCode}` : 'Não encontrado'}</p>
              {principal && <p className="text-xs text-zinc-500">{typeLabel(principal)}{customerName(principal) ? ` · ${customerName(principal)}` : ''}</p>}
            </div>
            <p className="text-xs text-zinc-500">
              Ao desvincular, este produto volta para “Disponível” e deixa de abrir o perfil do principal.
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={onClose} disabled={busy} className="rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-800">Fechar</button>
              <button
                onClick={async () => { await unlink(product.id); onClose(); }}
                disabled={busy}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-400 hover:bg-red-500/20 disabled:opacity-40"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Unlink className="h-4 w-4" />} Desvincular
              </button>
            </div>
          </div>
        )}

        {role === 'primary' && children.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-zinc-500">Já vinculados a este produto ({children.length})</p>
            <ul className="space-y-1.5">
              {children.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-zinc-100">{c.internalCode} · {c.activationCode}</p>
                    <p className="text-xs text-zinc-500">{typeLabel(c)}</p>
                  </div>
                  <button
                    onClick={() => unlink(c.id)}
                    disabled={busy}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
                  >
                    <Unlink className="h-3.5 w-3.5" /> Desvincular
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(role === 'primary' || role === 'free') && (
          <>
            <div>
              <label className="text-xs font-medium text-zinc-500">
                {role === 'primary' ? 'Produtos livres para vincular' : 'Produto ativado (principal)'}
              </label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={role === 'primary' ? 'Buscar por código…' : 'Buscar por código, cliente ou empresa…'}
                  className={fieldCls}
                />
              </div>
            </div>

            <ul className="max-h-64 space-y-1.5 overflow-y-auto">
              {candidates.length === 0 && (
                <li className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-500">
                  {role === 'primary' ? 'Nenhum produto livre encontrado.' : 'Nenhum produto ativado encontrado.'}
                </li>
              )}
              {candidates.map((p) => {
                const on = picked.includes(p.id);
                return (
                  <li key={p.id}>
                    <label
                      className={cn(
                        'flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 hover:bg-zinc-800/40',
                        on ? 'border-neon-500/50 bg-white/[0.07]' : 'border-zinc-800 bg-zinc-950'
                      )}
                    >
                      <input
                        type={role === 'free' ? 'radio' : 'checkbox'}
                        name="link-pick"
                        checked={on}
                        onChange={() => toggle(p.id)}
                        className="h-4 w-4 accent-neon-500"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-zinc-100">{p.internalCode} · {p.activationCode}</span>
                        <span className="block truncate text-xs text-zinc-500">
                          {typeLabel(p)}{customerName(p) ? ` · ${customerName(p)}` : ''}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center justify-between gap-2 pt-1">
              <p className="text-xs text-zinc-500">
                {role === 'primary'
                  ? picked.length > 0 ? `${picked.length} selecionado(s)` : 'Selecione um ou mais.'
                  : 'O perfil, o destino e a validade passam a ser os do principal.'}
              </p>
              <div className="flex gap-2">
                <button onClick={onClose} disabled={busy} className="rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-800">Cancelar</button>
                <button
                  onClick={submit}
                  disabled={!picked.length || busy}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-neon-500 px-5 py-3 text-sm font-semibold text-white hover:bg-neon-600 disabled:opacity-40"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />} {busy ? 'Vinculando…' : 'Vincular'}
                </button>
              </div>
            </div>
          </>
        )}

        {role === 'none' && (
          <div className="flex justify-end">
            <button onClick={onClose} className="rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-zinc-800">Fechar</button>
          </div>
        )}
      </div>
    </Modal>
  );
}
