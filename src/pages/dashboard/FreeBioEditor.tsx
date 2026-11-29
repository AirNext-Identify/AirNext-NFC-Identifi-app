import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, BarChart3, Check, Copy, Crown, ExternalLink, Eye, ImagePlus, Link2, Loader2, Lock, Palette, Plus, Sparkles, Trash2, User, Wand2, X } from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/Toast';
import { supabase } from '../../lib/supabase';
import { uploadProfileImage } from '../../lib/storage';
import { extractPalette, normHex, PRESET_PALETTES, THEME_MODES, type ThemeMode } from '../../lib/palette';
import { AVATAR_SHAPES } from '../../lib/avatarStyle';
import FreeBioView from '../../components/freebio/FreeBioView';
import LinkBioStats from '../../components/freebio/LinkBioStats';
import { getWantedSlug } from '../../lib/wantedSlug';
import {
  FREE_BIO_MAX_BIO,
  FREE_BIO_MAX_NAME,
  PRO_PRICE_LABEL,
  SLUG_ERRORS,
  isLinkBio,
  isProBio,
  isValidSlug,
  maxBioLinks,
  newBioLink,
  pickFreeBioData,
  sanitizeSlug,
  type FreeBioButtonStyle,
  type FreeBioData,
} from '../../lib/freeBio';

const input = 'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-brand-400/60';
const card = 'glass rounded-2xl p-4 sm:p-5 space-y-4';
const label = 'block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5';

type Tab = 'perfil' | 'aparencia' | 'links' | 'acessos';
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'perfil', label: 'Perfil', icon: User },
  { id: 'aparencia', label: 'Aparência', icon: Palette },
  { id: 'links', label: 'Links', icon: Link2 },
  { id: 'acessos', label: 'Acessos', icon: BarChart3 },
];

const HEADER_OPTIONS: { id: 'clean' | 'hero' | 'cover'; label: string; desc: string; pro: boolean }[] = [
  { id: 'clean', label: 'Clássico', desc: 'Foto redonda no centro', pro: false },
  { id: 'hero', label: 'Capa', desc: 'Imagem grande no topo, com o nome por cima', pro: true },
  { id: 'cover', label: 'Banner', desc: 'Faixa no topo, foto abaixo', pro: true },
];

/** Tela única: cria o link grátis (1ª vez) e edita (depois). */
export default function FreeBioEditor() {
  const { products } = useAuth();
  const product = useMemo(() => products.find(p => isLinkBio(p)), [products]);
  return product ? <Editor key={product.id} product={product} /> : <Create />;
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
            <input id="fb-slug" className={input} value={slug} onChange={e => setSlug(sanitizeSlug(e.target.value))} placeholder="seu-nome" autoCapitalize="none" autoCorrect="off" />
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

/* ───────────────────────── Editar ───────────────────────── */

function Editor({ product }: { product: any }) {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const pro = isProBio(product);
  const maxLinks = maxBioLinks(pro);
  const [data, setData] = useState<FreeBioData>(() => pickFreeBioData(product.profileData, pro));
  const [saved, setSaved] = useState(JSON.stringify(pickFreeBioData(product.profileData, pro)));
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<Tab>('perfil');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busyImg, setBusyImg] = useState<'foto' | 'capa' | 'logo' | ''>('');
  const [copied, setCopied] = useState(false);
  const [logoColors, setLogoColors] = useState<string[]>(product.profileData?.__palette?.colors || []);
  const fotoRef = useRef<HTMLInputElement>(null);
  const capaRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);

  const url = `${window.location.origin}/u/${product.slug}`;
  const dirty = JSON.stringify(data) !== saved;
  const set = (patch: Partial<FreeBioData>) => setData(d => ({ ...d, ...patch }));
  const links = data.linksLivres || [];
  const mode: ThemeMode = (data.__palette?.mode as ThemeMode) || 'dark';
  const header = pro ? (data.__headerStyle === 'hero' || data.__headerStyle === 'cover' ? data.__headerStyle : 'clean') : 'clean';
  const shape = data.__avatarShape || 'circle';

  const pickImage = async (file: File | undefined, kind: 'foto' | 'capa') => {
    if (!file || !user) return;
    if (!file.type.startsWith('image/')) { toast.show('Escolha um arquivo de imagem.', 'error'); return; }
    if (file.size > 8 * 1024 * 1024) { toast.show('A imagem deve ter até 8 MB.', 'error'); return; }
    setBusyImg(kind);
    const r = await uploadProfileImage(file, user.id, kind);
    setBusyImg('');
    if (!r.url) { toast.show(r.error || 'Falha no envio da imagem.', 'error'); return; }
    set({ [kind]: r.url } as Partial<FreeBioData>);
  };

  /** Lê as cores da logo no próprio navegador (a logo não é enviada nem guardada). */
  const readLogo = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.show('Escolha um arquivo de imagem.', 'error'); return; }
    setBusyImg('logo');
    const obj = URL.createObjectURL(file);
    try {
      const colors = (await extractPalette(obj, 5)).map(normHex).filter(Boolean);
      if (!colors.length) throw new Error('sem cores');
      setLogoColors(colors);
      applyBrand(colors[0], colors[1] || colors[0], 'logo', colors);
      toast.show('Tema criado com as cores da sua logo ✨', 'success');
    } catch {
      toast.show('Não consegui ler as cores dessa imagem. Tente outra.', 'error');
    } finally {
      URL.revokeObjectURL(obj);
      setBusyImg('');
    }
  };

  const applyBrand = (primary: string, secondary: string, source: 'logo' | 'preset' | 'manual', colors?: string[]) => {
    setData(d => ({
      ...d,
      __primaryColor: primary,
      __secondaryColor: secondary,
      __wallpaper: undefined,
      __buttonColor: undefined,
      __palette: { auto: true, mode: d.__palette?.mode || 'dark', colors: colors || d.__palette?.colors, source },
    }));
  };

  const setMode = (m: ThemeMode) => setData(d => ({
    ...d,
    __wallpaper: undefined,
    __buttonColor: undefined,
    __palette: { ...(d.__palette || {}), auto: true, mode: m },
  }));

  const updateLink = (id: string, patch: Partial<(typeof links)[number]>) =>
    set({ linksLivres: links.map(l => (l.id === id ? { ...l, ...patch } : l)) });
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= links.length) return;
    const next = [...links];
    [next[i], next[j]] = [next[j], next[i]];
    set({ linksLivres: next });
  };

  const chooseHeader = (id: 'clean' | 'hero' | 'cover', locked: boolean) => {
    if (locked) { toast.show('Esse topo é um recurso do plano Pro.', 'error'); return; }
    set({ __headerStyle: id });
  };

  const save = async () => {
    setSaving(true);
    const clean = pickFreeBioData({ ...data, linksLivres: links.slice(0, maxLinks) }, pro);
    const r = await updateProfile(product.id, clean);
    setSaving(false);
    if (!r.ok) { toast.show('Erro ao salvar. Tente novamente.', 'error'); return; }
    setSaved(JSON.stringify(data));
    toast.show('Link na bio salvo! ✨', 'success');
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { toast.show('Copie o link manualmente.', 'error'); }
  };

  const preview = <FreeBioView data={data} preview showBrand={!pro} showSocial={pro} pro={pro} />;

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-5 pb-28">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Estúdio do link na bio</h1>
          <p className="mt-1 text-sm text-zinc-500">Personalize e cole o link no Instagram, TikTok ou onde quiser.</p>
        </div>

        {/* Plano */}
        {pro ? (
          <div className="flex items-center gap-3 rounded-2xl border border-brand-400/30 bg-brand-500/10 p-4">
            <Crown className="h-5 w-5 shrink-0 text-brand-300" />
            <p className="flex-1 text-sm text-brand-100">Você é <b>AirNext Pro</b>: sem marca, até {maxLinks} links, topos Capa e Banner e redes sociais.</p>
            <Link to="/dashboard/pro" className="shrink-0 text-xs font-semibold text-brand-300 hover:underline">Plano</Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-brand-400/25 bg-gradient-to-br from-brand-500/15 via-brand-500/5 to-transparent p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white"><Crown className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-white">Libere tudo com o AirNext Pro <span className="ml-1 text-sm font-semibold text-brand-300">{PRO_PRICE_LABEL}/mês</span></p>
                <p className="mt-0.5 text-sm text-zinc-400">Você está no plano grátis. Com o Pro você ganha:</p>
              </div>
            </div>
            <ul className="mt-4 grid gap-2 text-sm text-zinc-200 sm:grid-cols-2">
              {['Review de quantos acessos você teve', 'Desempenho de cada botão (onde mais clicam)', 'Topos Capa e Banner', 'Sem a marca AirNext no rodapé', 'Até 30 links (hoje: 6)', 'Redes sociais com ícones'].map(t => (
                <li key={t} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" />{t}</li>
              ))}
            </ul>
            <Link to="/dashboard/pro" className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-500 font-bold text-white transition hover:bg-brand-500">
              <Crown className="h-4 w-4" /> Assinar o Pro
            </Link>
          </div>
        )}

        {/* Abas */}
        <div role="tablist" aria-label="Seções do estúdio" className="sticky top-0 z-30 -mx-1 flex gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-zinc-950/90 p-1 backdrop-blur no-scrollbar">
          {TABS.map(t => {
            const Icon = t.icon; const on = tab === t.id;
            return (
              <button key={t.id} role="tab" aria-selected={on} onClick={() => setTab(t.id)}
                className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-sm font-semibold transition ${on ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:bg-white/5'}`}>
                <Icon className="h-4 w-4" /> {t.label}
              </button>
            );
          })}
        </div>

        {/* ───── Perfil ───── */}
        {tab === 'perfil' && (
          <>
            <div className={card}>
              <label className={label}>Seu link</label>
              <div className="flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 basis-full truncate rounded-xl bg-white/5 px-4 py-3 text-sm text-brand-300 sm:basis-0">{url}</code>
                <button onClick={copy} className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-500 sm:flex-none">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copiado' : 'Copiar'}
                </button>
                <Link to={`/u/${product.slug}`} target="_blank" className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-semibold text-zinc-300 hover:bg-white/5 sm:flex-none">
                  <ExternalLink className="h-4 w-4" /> Abrir
                </Link>
              </div>
            </div>

            <div className={card}>
              <h2 className="font-bold text-white">Foto e nome</h2>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <input ref={fotoRef} type="file" accept="image/*" hidden onChange={e => { void pickImage(e.target.files?.[0], 'foto'); e.target.value = ''; }} />
                <button onClick={() => fotoRef.current?.click()} aria-label="Trocar foto de perfil"
                  className={`relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden border-2 border-dashed border-white/20 bg-white/5 text-zinc-400 hover:bg-white/10 ${shape === 'circle' ? 'rounded-full' : shape === 'portrait' ? 'h-32 w-24 rounded-2xl' : 'rounded-3xl'}`}>
                  {data.foto && <img src={data.foto} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                  <span className="relative z-10 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">
                    {busyImg === 'foto' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                    {data.foto ? 'Trocar' : 'Foto'}
                  </span>
                </button>
                <div className="min-w-0 flex-1">
                  <p className={label}>Formato da foto</p>
                  <div className="grid grid-cols-3 gap-2">
                    {AVATAR_SHAPES.map(o => (
                      <button key={o.id} onClick={() => set({ __avatarShape: o.id })}
                        className={`rounded-xl border px-1 py-2.5 text-xs font-semibold sm:text-sm ${shape === o.id ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}>
                        {o.id === 'circle' ? 'Círculo' : o.id === 'rounded' ? 'Arredondada' : 'Retrato'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className={label} htmlFor="fb-nome">Nome</label>
                <input id="fb-nome" className={input} maxLength={FREE_BIO_MAX_NAME} value={data.nome || ''} onChange={e => set({ nome: e.target.value })} />
              </div>
              <div>
                <label className={label} htmlFor="fb-bio">Bio <span className="normal-case text-zinc-600">({(data.bio || '').length}/{FREE_BIO_MAX_BIO})</span></label>
                <textarea id="fb-bio" rows={3} className={input} maxLength={FREE_BIO_MAX_BIO} value={data.bio || ''} onChange={e => set({ bio: e.target.value })} placeholder="Conte em poucas palavras quem você é" />
              </div>
            </div>
          </>
        )}

        {/* ───── Aparência ───── */}
        {tab === 'aparencia' && (
          <>
            {/* FORMATO DO TOPO */}
            <div className={card}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Formato do topo</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {HEADER_OPTIONS.map(o => {
                  const locked = o.pro && !pro;
                  const on = header === o.id;
                  return (
                    <button key={o.id} onClick={() => chooseHeader(o.id, locked)} aria-pressed={on}
                      className={`group relative flex flex-col rounded-2xl border p-3 text-left transition ${on ? 'border-brand-400 bg-brand-500/10 ring-1 ring-brand-400' : 'border-white/10 hover:border-white/30 hover:bg-white/[0.03]'} ${locked ? 'opacity-90' : ''}`}>
                      <HeaderThumb kind={o.id} />
                      <span className="mt-3 flex items-center gap-2">
                        <span className="font-bold text-white">{o.label}</span>
                        {o.pro && <span className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white">{locked && <Lock className="h-2.5 w-2.5" />}PRO</span>}
                      </span>
                      {locked && <span className="mt-0.5 text-[11px] font-semibold text-brand-300">Recurso do plano Pro</span>}
                      <span className="mt-1 text-xs leading-snug text-zinc-400">{o.desc}</span>
                      {on && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-white"><Check className="h-3 w-3" /></span>}
                    </button>
                  );
                })}
              </div>

              {header === 'cover' && (
                <div>
                  <input ref={capaRef} type="file" accept="image/*" hidden onChange={e => { void pickImage(e.target.files?.[0], 'capa'); e.target.value = ''; }} />
                  <button onClick={() => capaRef.current?.click()} className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-white/5 text-sm text-zinc-400 hover:bg-white/10">
                    {data.capa && <img src={data.capa} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                    <span className="relative z-10 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-white">
                      {busyImg === 'capa' ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                      {data.capa ? 'Trocar imagem da faixa' : 'Enviar imagem da faixa'}
                    </span>
                  </button>
                </div>
              )}
              {header === 'hero' && <p className="rounded-xl bg-white/[0.04] p-3 text-xs text-zinc-400">O topo Capa usa a sua <b className="text-zinc-200">foto de perfil</b> em tamanho grande. Troque a foto na aba Perfil.</p>}
              {!pro && <p className="text-xs text-zinc-500">No plano grátis o topo é o Clássico. <Link to="/dashboard/pro" className="font-semibold text-brand-300 hover:underline">Conheça o Pro</Link>.</p>}
            </div>

            <div className={card}>
              <h2 className="font-bold text-white">Tema e cores</h2>

              <input ref={logoRef} type="file" accept="image/*" hidden onChange={e => { void readLogo(e.target.files?.[0]); e.target.value = ''; }} />
              <button onClick={() => logoRef.current?.click()} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-400 px-4 py-3 font-semibold text-white">
                {busyImg === 'logo' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                Criar tema a partir da minha logo
              </button>

              {logoColors.length > 0 && (
                <div>
                  <p className={label}>Cores da logo (toque para usar como principal)</p>
                  <div className="flex flex-wrap gap-2">
                    {logoColors.map(c => (
                      <button key={c} aria-label={`Usar ${c}`} onClick={() => applyBrand(c, data.__secondaryColor || c, 'logo', logoColors)}
                        className={`h-10 w-10 rounded-full border-2 ${data.__primaryColor === c ? 'border-white' : 'border-white/20'}`} style={{ background: c }} />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className={label}>Estilo</p>
                <div className="grid grid-cols-3 gap-2">
                  {THEME_MODES.map(m => (
                    <button key={m.id} onClick={() => setMode(m.id)}
                      className={`rounded-xl border py-2.5 text-sm font-semibold ${mode === m.id && data.__palette?.auto ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}>
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className={label}>Paletas prontas</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRESET_PALETTES.slice(0, 8).map(p => (
                    <button key={p.id} onClick={() => applyBrand(p.colors[0], p.colors[1], 'preset')}
                      className="rounded-xl border border-white/10 p-2 text-left hover:bg-white/5">
                      <span className="mb-1.5 flex h-6 overflow-hidden rounded-lg">
                        <span className="flex-1" style={{ background: p.colors[0] }} />
                        <span className="flex-1" style={{ background: p.colors[1] }} />
                      </span>
                      <span className="block truncate text-[11px] text-zinc-400">{p.nome}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={label} htmlFor="fb-bg">Cor de fundo</label>
                  <input id="fb-bg" type="color" className="h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-transparent"
                    value={normHex(data.__wallpaper) || '#0b1b2b'} onChange={e => set({ __wallpaper: e.target.value })} />
                </div>
                <div>
                  <label className={label} htmlFor="fb-btn">Cor dos botões</label>
                  <input id="fb-btn" type="color" className="h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-transparent"
                    value={normHex(data.__buttonColor) || normHex(data.__primaryColor) || '#4db5ff'} onChange={e => set({ __buttonColor: e.target.value })} />
                </div>
              </div>
              {(data.__wallpaper || data.__buttonColor) && (
                <button onClick={() => set({ __wallpaper: undefined, __buttonColor: undefined })} className="text-xs font-semibold text-brand-300 hover:underline">
                  Voltar às cores automáticas do tema
                </button>
              )}

              <div>
                <p className={label}>Formato dos botões</p>
                <div className="grid grid-cols-3 gap-2">
                  {([['pill', 'Arredondado'], ['round', 'Suave'], ['square', 'Reto']] as [FreeBioButtonStyle, string][]).map(([id, name]) => (
                    <button key={id} onClick={() => set({ __buttonStyle: id })}
                      className={`rounded-xl border py-2.5 text-xs font-semibold sm:text-sm ${(data.__buttonStyle || 'pill') === id ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}>
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ───── Links ───── */}
        {tab === 'links' && (
          <>
            <div className={card}>
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-white">Links</h2>
                <span className="text-xs text-zinc-500">{links.length}/{maxLinks}</span>
              </div>
              {links.map((l, i) => (
                <div key={l.id} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex gap-2">
                    <input className={`${input} !w-16 shrink-0 text-center`} maxLength={2} placeholder="😀" aria-label="Emoji" value={l.icone || ''} onChange={e => updateLink(l.id, { icone: e.target.value })} />
                    <input className={input} maxLength={40} placeholder="Título do botão" aria-label="Título" value={l.titulo} onChange={e => updateLink(l.id, { titulo: e.target.value })} />
                  </div>
                  <input className={input} placeholder="https://..." aria-label="Endereço do link" inputMode="url" autoCapitalize="none" value={l.url} onChange={e => updateLink(l.id, { url: e.target.value })} />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs text-zinc-400">
                      <input type="checkbox" checked={l.destaque !== false} onChange={e => updateLink(l.id, { destaque: e.target.checked })} /> Botão preenchido
                    </label>
                    <div className="flex gap-1">
                      <button aria-label="Subir" onClick={() => move(i, -1)} disabled={i === 0} className="rounded-lg p-2.5 text-zinc-400 hover:bg-white/10 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                      <button aria-label="Descer" onClick={() => move(i, 1)} disabled={i === links.length - 1} className="rounded-lg p-2.5 text-zinc-400 hover:bg-white/10 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                      <button aria-label="Remover link" onClick={() => set({ linksLivres: links.filter(x => x.id !== l.id) })} className="rounded-lg p-2.5 text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              ))}
              <button
                onClick={() => set({ linksLivres: [...links, newBioLink()] })}
                disabled={links.length >= maxLinks}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 text-sm font-semibold text-zinc-300 hover:bg-white/5 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" /> Adicionar link
              </button>
              {!pro && links.length >= maxLinks && <p className="text-xs text-zinc-500">Limite do plano grátis. <Link to="/dashboard/pro" className="font-semibold text-brand-300 hover:underline">Com o Pro: até 30 links.</Link></p>}
            </div>

            <div className={card}>
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-white">Redes sociais</h2>
                {!pro && (
                  <Link to="/dashboard/pro" className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-1 text-[11px] font-extrabold text-white">
                    <Lock className="h-3 w-3" /> PRO
                  </Link>
                )}
              </div>
              {!pro && <p className="text-xs font-semibold text-brand-300">Recurso do plano Pro</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {([['instagram', 'Instagram', '@usuario'], ['whatsapp', 'WhatsApp', '5547999999999'], ['tiktok', 'TikTok', '@usuario'], ['youtube', 'YouTube', '@canal'], ['facebook', 'Facebook', 'link da página'], ['linkedin', 'LinkedIn', 'link do perfil'], ['twitter', 'X (Twitter)', '@usuario'], ['site', 'Site', 'https://...']] as const).map(([k, name, ph]) => (
                  <div key={k}>
                    <label className={label} htmlFor={`fb-${k}`}>{name}</label>
                    <input id={`fb-${k}`} className={`${input} ${pro ? '' : 'cursor-not-allowed opacity-50'}`} disabled={!pro} placeholder={ph}
                      value={(data as any)[k] || ''} onChange={e => set({ [k]: e.target.value } as Partial<FreeBioData>)} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ───── Acessos ───── */}
        {tab === 'acessos' && <LinkBioStats productId={product.id} links={links} pro={pro} />}

        {!pro && <p className="text-center text-xs text-zinc-600">
          A marca AirNext aparece no rodapé do link grátis. Quer um perfil completo com NFC?{' '}
          <Link to="/loja" className="text-brand-300 hover:underline">Conheça os produtos</Link>.
        </p>}
      </div>

      {/* Prévia (computador) */}
      <aside className="hidden lg:block">
        <div className="sticky top-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Prévia ao vivo</p>
          <div className="overflow-hidden rounded-[32px] border-[6px] border-zinc-800 shadow-2xl">
            <div className="max-h-[720px] overflow-y-auto">{preview}</div>
          </div>
        </div>
      </aside>

      {/* Barra de salvar + prévia no celular */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-zinc-950/90 p-3 backdrop-blur lg:left-auto lg:right-0 lg:w-[calc(100%-16rem)]" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <span className="hidden text-xs text-zinc-500 sm:block">{dirty ? 'Alterações não salvas' : 'Tudo salvo'}</span>
          <button onClick={() => setPreviewOpen(true)} className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-semibold text-zinc-200 hover:bg-white/5 lg:hidden">
            <Eye className="h-4 w-4" /> Prévia
          </button>
          <button onClick={save} disabled={!dirty || saving} className="ml-auto inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-brand-500 px-6 font-semibold text-white hover:bg-brand-500 disabled:opacity-40 sm:ml-0">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
          </button>
        </div>
      </div>

      {previewOpen && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-black/80 backdrop-blur-sm lg:hidden" role="dialog" aria-modal="true" aria-label="Prévia do link na bio">
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <span className="text-sm font-semibold">Prévia ao vivo</span>
            <button onClick={() => setPreviewOpen(false)} aria-label="Fechar prévia" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"><X className="h-5 w-5" /></button>
          </div>
          <div className="mx-auto min-h-0 w-full max-w-sm flex-1 overflow-y-auto rounded-t-[28px] bg-zinc-900">{preview}</div>
        </div>
      )}
    </div>
  );
}

/** Miniatura do formato do topo (esquema simples, sem imagens). */
function HeaderThumb({ kind }: { kind: 'clean' | 'hero' | 'cover' }) {
  const box = 'relative h-24 w-full overflow-hidden rounded-xl bg-white/[0.06]';
  const bar = 'h-1.5 rounded-full bg-white/30';
  if (kind === 'hero') {
    return (
      <div className={box} aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-400/60 to-brand-700/70" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute inset-x-6 bottom-3 flex justify-center"><span className="h-2 w-16 rounded-full bg-white/90" /></div>
      </div>
    );
  }
  if (kind === 'cover') {
    return (
      <div className={box} aria-hidden="true">
        <div className="absolute inset-x-0 top-0 h-9 bg-gradient-to-r from-brand-500/70 to-brand-300/70" />
        <div className="absolute left-1/2 top-5 h-10 w-10 -translate-x-1/2 rounded-full border-2 border-zinc-900 bg-white/70" />
        <div className="absolute inset-x-8 bottom-2 flex flex-col items-center gap-1"><span className={`${bar} w-14`} /></div>
      </div>
    );
  }
  return (
    <div className={box} aria-hidden="true">
      <div className="absolute left-1/2 top-3 h-11 w-11 -translate-x-1/2 rounded-full bg-white/70" />
      <div className="absolute inset-x-8 bottom-3 flex flex-col items-center gap-1"><span className={`${bar} w-16`} /><span className={`${bar} w-10 opacity-60`} /></div>
    </div>
  );
}
