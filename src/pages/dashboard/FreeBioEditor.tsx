import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Check, Copy, Crown, ExternalLink, ImagePlus, Loader2, Lock, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/Toast';
import { supabase } from '../../lib/supabase';
import { uploadProfileImage } from '../../lib/storage';
import { extractPalette, normHex, PRESET_PALETTES, THEME_MODES, type ThemeMode } from '../../lib/palette';
import FreeBioView from '../../components/freebio/FreeBioView';
import LinkBioStats from '../../components/freebio/LinkBioStats';
import AppPicker from '../../components/freebio/AppPicker';
import LayoutPicker from '../../components/freebio/LayoutPicker';
import { LinkIcon } from '../../components/freebio/FreeBioView';
import { APP_BY_ID, newAppLink, newStudioLink, type AppDef, type BioLink } from '../../lib/appsCatalog';
import { getWantedSlug } from '../../lib/wantedSlug';
import {
  FREE_BIO_MAX_BIO,
  FREE_BIO_MAX_CARGO,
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

const input = 'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/30';
const card = 'glass rounded-2xl p-5 space-y-4';
const label = 'block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5';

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

/* ───────────────────────── Editar ───────────────────────── */

function Editor({ product }: { product: any }) {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const pro = isProBio(product);
  const maxLinks = maxBioLinks(pro);
  const [data, setData] = useState<FreeBioData>(() => pickFreeBioData(product.profileData, pro));
  const [saved, setSaved] = useState(JSON.stringify(pickFreeBioData(product.profileData, pro)));
  const [saving, setSaving] = useState(false);
  const [busyImg, setBusyImg] = useState<'foto' | 'capa' | 'logo' | ''>('');
  const [copied, setCopied] = useState(false);
  const [logoColors, setLogoColors] = useState<string[]>(product.profileData?.__palette?.colors || []);
  const fotoRef = useRef<HTMLInputElement>(null);
  const capaRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);

  const url = `${window.location.origin}/u/${product.slug}`;
  const dirty = JSON.stringify(data) !== saved;
  const set = (patch: Partial<FreeBioData>) => setData(d => ({ ...d, ...patch }));
  const links = (data.linksLivres || []) as BioLink[];
  const addApp = (app: AppDef) => set({ linksLivres: [...links, newAppLink(app)].slice(0, maxLinks) });
  const addStudio = (icon: string, titulo: string) => set({ linksLivres: [...links, newStudioLink(icon, titulo)].slice(0, maxLinks) });
  const hasLegacySocial = pro && ['instagram', 'whatsapp', 'tiktok', 'youtube', 'facebook', 'linkedin', 'twitter', 'site'].some(k => ((data as any)[k] || '').trim());
  const mode: ThemeMode = (data.__palette?.mode as ThemeMode) || 'dark';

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

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-5 pb-44 lg:pb-28">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">Meu link na bio</h1>
          <p className="mt-1 text-sm text-zinc-500">Personalize e cole o link no seu Instagram, TikTok ou onde quiser.</p>
        </div>

        {/* Identidade */}
        <div className={card}>
          <div>
            <h2 className="font-bold text-white">Seu perfil</h2>
            <p className="mt-0.5 text-xs text-zinc-500">Foto, capa e as informações que aparecem no topo do seu link.</p>
          </div>
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
            {([['foto', 'Foto de perfil', fotoRef], ['capa', 'Foto de capa', capaRef]] as const).map(([k, title, ref]) => (
              <div key={k}>
                <input ref={ref} type="file" accept="image/*" hidden onChange={e => { void pickImage(e.target.files?.[0], k); e.target.value = ''; }} />
                <button
                  onClick={() => ref.current?.click()}
                  className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-white/5 text-sm text-zinc-400 hover:bg-white/10"
                >
                  {data[k] ? <img src={data[k]} alt={title} className="absolute inset-0 h-full w-full object-cover" /> : null}
                  <span className="relative z-10 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-white">
                    {busyImg === k ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                    {data[k] ? 'Trocar' : title}
                  </span>
                </button>
              </div>
            ))}
          </div>
          <div>
            <label className={label} htmlFor="fb-nome">Nome</label>
            <input id="fb-nome" className={input} maxLength={FREE_BIO_MAX_NAME} value={data.nome || ''} onChange={e => set({ nome: e.target.value })} />
          </div>
          <div>
            <label className={label} htmlFor="fb-cargo">Cargo ou profissão <span className="normal-case text-zinc-600">(opcional)</span></label>
            <input id="fb-cargo" className={input} maxLength={FREE_BIO_MAX_CARGO} value={data.cargo || ''} onChange={e => set({ cargo: e.target.value })} placeholder="Ex.: Designer, Barbeiro, Professora" />
          </div>
          <div>
            <label className={label} htmlFor="fb-bio">Bio <span className="normal-case text-zinc-600">({(data.bio || '').length}/{FREE_BIO_MAX_BIO})</span></label>
            <textarea id="fb-bio" rows={3} className={input} maxLength={FREE_BIO_MAX_BIO} value={data.bio || ''} onChange={e => set({ bio: e.target.value })} placeholder="Conte em poucas palavras quem você é" />
          </div>
        </div>

        {pro ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-[#4DB5FF]/30 bg-[#4DB5FF]/10 p-4">
            <Crown className="h-5 w-5 shrink-0 text-[#7CC8FF]" />
            <p className="min-w-0 flex-1 basis-48 text-sm text-[#D6EDFF]">Você é <b>AirNext Pro</b>: sem marca AirNext, apps e links ilimitados, cardápio, catálogo, agendamento e mais.</p>
            <Link to="/dashboard/pro" className="text-xs font-semibold text-[#7CC8FF] hover:underline">Assinatura</Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#4DB5FF]/30 bg-gradient-to-br from-[#4DB5FF]/15 via-[#4DB5FF]/5 to-transparent p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4DB5FF] text-zinc-900"><Crown className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-white">Libere tudo com o AirNext Pro <span className="ml-1 text-sm font-semibold text-[#7CC8FF]">{PRO_PRICE_LABEL}/mês</span></p>
                <p className="mt-0.5 text-sm text-zinc-400">Você está no plano grátis. Com o Pro você ganha:</p>
              </div>
            </div>
            <ul className="mt-4 grid gap-2 text-sm text-zinc-200 sm:grid-cols-2">
              {['Review de quantos acessos você teve', 'Desempenho de cada botão (onde mais clicam)', 'Sem a marca AirNext no rodapé', 'Apps e links ilimitados (hoje: 6)', 'Cardápio, catálogo inteligente e agendamento inteligente', 'Captação de leads', 'Modo SOS Pet e modo Sênior', 'Personalização completa', 'Aparelhos, horários e cidades dos visitantes'].map(t => (
                <li key={t} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7CC8FF]" />{t}</li>
              ))}
            </ul>
            <Link to="/dashboard/pro" className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#4DB5FF] font-bold text-zinc-900 transition hover:bg-[#7CC8FF]">
              <Crown className="h-4 w-4" /> Assinar o Pro
            </Link>
          </div>
        )}

        {/* Link */}
        <div className={card}>
          <label className={label}>Seu link</label>
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-xl bg-white/5 px-4 py-3 text-sm text-brand-400">{url}</code>
            <button onClick={copy} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copiado' : 'Copiar'}
            </button>
            <Link to={`/u/${product.slug}`} target="_blank" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-semibold text-zinc-300 hover:bg-white/5">
              <ExternalLink className="h-4 w-4" /> Abrir
            </Link>
          </div>
        </div>

        <LinkBioStats productId={product.id} links={links} pro={pro} />

        {/* Tema */}
        <div className={card}>
          <h2 className="font-bold text-white">Tema e cores</h2>

          <input ref={logoRef} type="file" accept="image/*" hidden onChange={e => { void readLogo(e.target.files?.[0]); e.target.value = ''; }} />
          <button onClick={() => logoRef.current?.click()} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-neon-600 px-4 py-3 font-semibold text-white">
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
                  className={`rounded-xl border px-1 py-2.5 text-xs sm:text-sm font-semibold ${mode === m.id && data.__palette?.auto ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={label}>Paletas prontas</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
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

          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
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
            <button onClick={() => set({ __wallpaper: undefined, __buttonColor: undefined })} className="text-xs font-semibold text-brand-400 hover:underline">
              Voltar às cores automáticas do tema
            </button>
          )}

          <LayoutPicker data={data} onChange={layout => set({ __layout: layout })} />

          <div>
            <p className={label}>Formato dos botões</p>
            <div className="grid grid-cols-3 gap-2">
              {([['pill', 'Arredondado'], ['round', 'Suave'], ['square', 'Reto']] as [FreeBioButtonStyle, string][]).map(([id, name]) => (
                <button key={id} onClick={() => set({ __buttonStyle: id })}
                  className={`rounded-xl border px-1 py-2.5 text-xs sm:text-sm font-semibold ${(data.__buttonStyle || 'pill') === id ? 'border-white bg-white text-zinc-900' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}>
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Links */}
        <div className={card}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-white">Seus apps e links</h2>
            <span className="text-xs text-zinc-500">{pro ? `${links.length} · ilimitado` : `${links.length}/${maxLinks}`}</span>
          </div>
          {links.map((l, i) => (
            <div key={l.id} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex items-center gap-2">
                {l.app || (l.icone || '').startsWith('lucide:') ? (
                  <span className="flex h-12 w-14 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white"><LinkIcon link={l} size={38} /></span>
                ) : (
                  <input className={`${input} !w-16 text-center`} maxLength={2} placeholder="😀" aria-label="Emoji" value={l.icone || ''} onChange={e => updateLink(l.id, { icone: e.target.value })} />
                )}
                <input className={input} maxLength={40} placeholder="Título do botão" aria-label="Título" value={l.titulo} onChange={e => updateLink(l.id, { titulo: e.target.value })} />
              </div>
              <input className={input} placeholder={l.app ? (APP_BY_ID[l.app]?.placeholder || 'https://...') : 'https://...'} aria-label={l.app ? `Endereço do ${APP_BY_ID[l.app]?.label || 'app'}` : 'Endereço do link'} inputMode={l.app && ['phone'].includes(APP_BY_ID[l.app]?.kind || '') ? 'tel' : 'url'} autoCapitalize="none" autoCorrect="off" value={l.url} onChange={e => updateLink(l.id, { url: e.target.value })} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-zinc-400">
                  <input type="checkbox" checked={l.destaque !== false} onChange={e => updateLink(l.id, { destaque: e.target.checked })} /> Botão preenchido
                </label>
                <div className="flex gap-1">
                  <button aria-label="Subir" onClick={() => move(i, -1)} disabled={i === 0} className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                  <button aria-label="Descer" onClick={() => move(i, 1)} disabled={i === links.length - 1} className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                  <button aria-label="Remover link" onClick={() => set({ linksLivres: links.filter(x => x.id !== l.id) })} className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          ))}
          <button
            onClick={() => set({ linksLivres: [...links, newBioLink()] })}
            disabled={links.length >= maxLinks}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 text-sm font-semibold text-zinc-300 hover:bg-white/5 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" /> Adicionar link de outro lugar
          </button>
        </div>

        {/* Apps: liberado para todos (conta dentro do limite de links do plano) */}
        <div className={card}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-white">Apps</h2>
              <p className="mt-0.5 text-xs text-zinc-500">Digite o app que você usa e toque para adicionar. Qualquer app vale.</p>
            </div>
            <span className="text-xs text-zinc-500">{pro ? `${links.length} · ilimitado` : `${links.length}/${maxLinks}`}</span>
          </div>
          <AppPicker used={links.length} max={maxLinks} onAddApp={addApp} onAddStudio={addStudio} />
        </div>

        {/* Redes sociais antigas do Pro: só aparecem para quem já preencheu */}
        {hasLegacySocial && (
          <div className={card}>
            <h2 className="font-bold text-white">Redes sociais (antigas)</h2>
            <p className="text-xs text-zinc-500">Continuam aparecendo no topo. Para novos apps, use o bloco acima.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {([['instagram', 'Instagram', '@usuario'], ['whatsapp', 'WhatsApp', '5547999999999'], ['tiktok', 'TikTok', '@usuario'], ['youtube', 'YouTube', '@canal'], ['facebook', 'Facebook', 'link da página'], ['linkedin', 'LinkedIn', 'link do perfil'], ['twitter', 'X (Twitter)', '@usuario'], ['site', 'Site', 'https://...']] as const).map(([k, name, ph]) => (
                <div key={k}>
                  <label className={label} htmlFor={`fb-${k}`}>{name}</label>
                  <input id={`fb-${k}`} className={input} placeholder={ph}
                    value={(data as any)[k] || ''} onChange={e => set({ [k]: e.target.value } as Partial<FreeBioData>)} />
                </div>
              ))}
            </div>
          </div>
        )}

        {!pro && <p className="text-center text-xs text-zinc-600">
          A marca AirNext aparece no rodapé do link grátis. Quer um perfil completo com NFC?{' '}
          <Link to="/loja" className="text-brand-400 hover:underline">Conheça os produtos</Link>.
        </p>}
      </div>

      {/* Prévia no celular/tablet: recolhida, abre sob demanda */}
      <details className="glass group rounded-2xl p-4 xl:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-white">
          Ver prévia ao vivo
          <span className="text-xs font-medium text-zinc-500 group-open:hidden">abrir</span>
          <span className="hidden text-xs font-medium text-zinc-500 group-open:inline">fechar</span>
        </summary>
        <div className="mx-auto mt-4 w-full max-w-[360px] overflow-hidden rounded-[32px] border-[6px] border-zinc-800 shadow-2xl">
          <div className="max-h-[640px] overflow-y-auto"><FreeBioView data={data} preview showBrand={!pro} showSocial={pro} /></div>
        </div>
      </details>

      {/* Prévia */}
      <aside className="hidden xl:block">
        <div className="sticky top-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Prévia ao vivo</p>
          <div className="overflow-hidden rounded-[32px] border-[6px] border-zinc-800 shadow-2xl">
            <div className="max-h-[720px] overflow-y-auto"><FreeBioView data={data} preview showBrand={!pro} showSocial={pro} /></div>
          </div>
        </div>
      </aside>

      {/* Barra de salvar */}
      <div className="fixed inset-x-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom,0px))] z-40 border-t border-white/10 bg-zinc-950/90 p-3 backdrop-blur lg:bottom-0 lg:left-60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-1.5">
          <span className="text-xs text-zinc-500">{dirty ? 'Alterações não salvas' : 'Tudo salvo'}</span>
          <button onClick={save} disabled={!dirty || saving} className="inline-flex min-h-[48px] min-w-[200px] items-center justify-center gap-2 rounded-xl bg-brand-600 px-8 font-semibold text-white hover:bg-brand-700 disabled:opacity-40">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
