import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2, Sparkles } from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/Toast';
import { supabase } from '../../lib/supabase';
import { inputCls } from '../../components/freebio/editor/ui';
import { getWantedSlug } from '../../lib/wantedSlug';
import {
  FREE_BIO_MAX_NAME,
  SLUG_ERRORS,
  isLinkBio,
  isValidSlug,
  sanitizeSlug,
} from '../../lib/freeBio';

const input = inputCls;
const card = 'glass rounded-2xl p-5 space-y-4';
const label = 'block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5';

/**
 * Tela única do link na bio: cria (1ª vez) e edita (depois).
 * A edição vive em components/freebio/editor — navegação lateral por categorias, seções independentes,
 * salvamento automático e prévia ao vivo.
 */
export default function FreeBioEditor() {
  const { products } = useAuth();
  const product = useMemo(() => products.find(p => isLinkBio(p)), [products]);
  // O editor é um só (Perfil.tsx). Esta rota só cria o primeiro link; se já existe, segue para a edição.
  return product ? <Navigate to={`/dashboard/perfil/${product.id}`} replace /> : <Create />;
}

/* ───────────────────────── Criar ───────────────────────── */

function Create() {
  const { user, loadProducts } = useAuth();
  const toast = useToast();
  const [slug, setSlug] = useState(() => getWantedSlug());
  const [name, setName] = useState(user?.name || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const create = async () => {
    if (!user) return;
    if (!isValidSlug(slug)) { setError(SLUG_ERRORS.INVALID_SLUG); return; }
    setBusy(true); setError('');
    const { data, error: rpcError } = await supabase.rpc('create_free_link_bio', { p_slug: slug, p_name: name.trim() });
    if (rpcError) {
      setError(/function .*create_free_link_bio/i.test(rpcError.message)
        ? 'O recurso ainda não foi ativado no banco de dados (rode supabase/link_bio_gratis.sql).'
        : rpcError.message);
      setBusy(false);
      return;
    }
    if (!data?.ok) { setError(SLUG_ERRORS[data?.reason as string] || 'Não foi possível criar o link.'); setBusy(false); return; }
    await loadProducts(user.id);
    toast.show('Seu link na bio foi criado! 🎉', 'success');
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Crie seu link na bio grátis</h1>
        <p className="mt-1 text-sm text-zinc-500">Um endereço só seu para colocar no Instagram, TikTok e onde quiser.</p>
      </div>
      <div className={card}>
        {error && <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>}
        <div>
          <label className={label} htmlFor="fb-name">Seu nome</label>
          <input id="fb-name" className={input} value={name} maxLength={FREE_BIO_MAX_NAME} onChange={e => setName(e.target.value)} placeholder="Como quer aparecer" />
        </div>
        <div>
          <label className={label} htmlFor="fb-slug">Seu link</label>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm text-zinc-600">{window.location.host}/u/</span>
            <input id="fb-slug" className={`${input} min-w-0`} value={slug} onChange={e => setSlug(sanitizeSlug(e.target.value))} placeholder="seu-nome" autoCapitalize="none" autoCorrect="off" />
          </div>
          <p className="mt-1.5 text-xs text-zinc-600">Letras minúsculas, números e hífen. Depois de criado, não dá para trocar.</p>
        </div>
        <button
          onClick={create}
          disabled={busy || !name.trim() || slug.length < 3}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 font-semibold text-white transition hover:bg-brand-700 disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {busy ? 'Criando...' : 'Criar meu link grátis'}
        </button>
      </div>
    </div>
  );
}

