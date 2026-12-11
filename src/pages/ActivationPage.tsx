import { useState, useEffect } from 'react';

import { useParams, useNavigate } from 'react-router-dom';
import { useAuth, Category, ProfileTheme } from '../contexts/AuthContext';
import { Zap, CheckCircle, Loader2, UserCheck, Briefcase, PawPrint, Baby, Heart, Brain, ChevronLeft, Camera, Phone, Share2, Palette, PartyPopper, ArrowRight, X, QrCode, Nfc, AlertTriangle, Star, ExternalLink, Link2, ShieldCheck, Eye, Copy, Home, Sparkles } from 'lucide-react';
import Logo from '../components/Logo';
import { ConsentModal } from '../components/legal/ConsentModal';
import { hasCurrentRequiredConsents } from '../lib/consents';
import { getPendingActivationCode, setPendingActivationCode, clearPendingActivationCode } from '../lib/pendingActivation';
import { GOOGLE_URL_HELP, isValidGoogleReviewUrl, normalizeGoogleReviewUrl } from '../lib/googleReview';
import { linkChipToProduct, type ChipLinkResult } from '../lib/chipLink';
import { getWantedSlug } from '../lib/wantedSlug';
import { useSlugCheck } from '../lib/useSlugCheck';
import { isValidSlug, sanitizeSlug } from '../lib/freeBio';
import { loadActivationDraft, saveActivationDraft, clearActivationDraft } from '../lib/activationDraft';
import { SegmentPicker } from '../components/business/SegmentPicker';
import ImageUploadEditor from '../components/upload/ImageUploadEditor';
import { getSegment, getSegmentDisplayName } from '../config/businessSegments';
import { CAT_LOOK } from '../lib/profileLook';
import ActivationSuccess from '../components/activation/ActivationSuccess';

const CATS:{id:Category;label:string;desc:string;icon:React.ElementType;color:string}[]=[
  {id:'PERSONAL',label:'Pessoa',desc:'Compartilhamento pessoal',icon:UserCheck,color:'from-neon-500 to-neon-400'},
  {id:'BUSINESS',label:'Negócio',desc:'Networking e empresas',icon:Briefcase,color:'from-orange-500 to-orange-400'},
  {id:'PET',label:'Pet',desc:'Identificação inteligente',icon:PawPrint,color:'from-emerald-500 to-green-400'},
  {id:'KIDS',label:'Kids',desc:'Segurança infantil',icon:Baby,color:'from-red-500 to-red-400'},
  {id:'SENIOR',label:'Senior',desc:'Emergência e saúde',icon:Heart,color:'from-red-500 to-orange-400'},
  {id:'TEA',label:'TEA',desc:'Perfil especializado autismo',icon:Brain,color:'from-neon-500 to-neon-400'},
];

const THEMES:{id:ProfileTheme;label:string;bg:string}[]=[
  {id:'claro',label:'Claro',bg:'bg-zinc-200'},{id:'escuro',label:'Escuro',bg:'bg-zinc-800'},
  {id:'moderno',label:'Premium',bg:'bg-gradient-to-r from-neon-500 to-neon-500'},
  {id:'minimalista',label:'Minimal',bg:'bg-white border border-zinc-300'},
  {id:'empresarial',label:'Business',bg:'bg-slate-900'},
];

// Field definitions per category for each wizard step
const STEP2:Record<string,string[][]>={
  PERSONAL:[['whatsapp','WhatsApp'],['telefone','Telefone'],['email','E-mail']],
  BUSINESS:[['whatsapp','WhatsApp Comercial'],['telefone','Telefone'],['email','E-mail']],
  PET:[['whatsappTutor','WhatsApp do Tutor'],['contatoEmergencia','Contato Emergência']],
  KIDS:[['telefoneResp1','Telefone Responsável 1'],['telefoneResp2','Telefone Responsável 2'],['contatoEmergencia','Contato Emergência']],
  SENIOR:[['telefoneEmerg1','Telefone Emergência 1'],['telefoneEmerg2','Telefone Emergência 2']],
  TEA:[['telefoneResponsavel','Telefone Responsável'],['telefoneEmergencia','Telefone Emergência']],
};
const STEP3:Record<string,string[][]>={
  PERSONAL:[['instagram','Instagram'],['linkedin','LinkedIn'],['facebook','Facebook'],['tiktok','TikTok'],['site','Website']],
  BUSINESS:[['instagram','Instagram'],['facebook','Facebook'],['linkedin','LinkedIn'],['site','Website'],['catalogo','Link Catálogo']],
  PET:[['veterinario','Veterinário'],['vacinas','Vacinas'],['alergias','Alergias'],['medicamentos','Medicamentos']],
  KIDS:[['responsavel1','Responsável 1'],['responsavel2','Responsável 2'],['escola','Escola'],['alergias','Alergias'],['tipoSanguineo','Tipo Sanguíneo']],
  SENIOR:[['contatoEmergencia1','Contato Emergência 1'],['contatoEmergencia2','Contato Emergência 2'],['medicacoes','Medicações'],['medicoResponsavel','Médico'],['tipoSanguineo','Tipo Sanguíneo'],['planoSaude','Plano de Saúde']],
  TEA:[['responsavel','Responsável'],['preferenciaComunicacao','Comunicação Ideal'],['sensibilidades','Sensibilidades'],['comoAjudar','Como me ajudar']],
};

export default function ActivationPage() {
  const { code: paramCode } = useParams<{code:string}>();
  const { activateProduct, checkActivationCode, completeActivation, user } = useAuth();
  const nav = useNavigate();

  // Formata o código automaticamente enquanto o usuário digita, sem que ele
  // precise apertar "-": "AIR7F3K9QZP" vira "AIR-7F3K9QZP" sozinho.
  // Formato oficial em TODO o sistema: "AIR-" + 8 caracteres, um único
  // traço, 12 caracteres no total (ver src/lib/adminUtils.ts generateActivationCode).
  const formatActivationCode = (raw: string) => {
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const prefix = clean.slice(0, 3);
    const rest = clean.slice(3, 11);
    return rest ? `${prefix}-${rest}` : prefix;
  };

  // Main flow: code → category → step1 → step2 → step3 → theme → done
  // 'google' / 'google_done': linha AirNext Google — sem categoria nem perfil, só o
  // link de avaliações. Quem decide isso é o BANCO (pelo código), não o cliente.
  const [phase, setPhase] = useState<'code'|'category'|'wizard'|'done'|'google'|'google_done'>('code');
  const [wizStep, setWizStep] = useState(1); // 1-5
  // O código vem do link antigo (/ativar/:code), do código guardado após ler o
  // QR/chip, ou é digitado. Ele não deve permanecer na barra de endereço.
  const [code, setCode] = useState(formatActivationCode(paramCode || getPendingActivationCode() || ''));
  useEffect(() => {
    if (!paramCode) return;
    setPendingActivationCode(paramCode);
    nav('/ativar', { replace: true });
  }, [paramCode, nav]);
  const [error, setError] = useState('');
  // Código já conferido (produto DISPONIVEL). Nada foi gravado no produto ainda.
  const [verifiedCode, setVerifiedCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [activated, setActivated] = useState<{id:string; nfc_uuid?:string}|null>(null);
  // Vínculo do chip NFC da placa (o QR e o chip pertencem ao MESMO produto)
  const [chipLinked, setChipLinked] = useState(false);
  const [chipBusy, setChipBusy] = useState(false);
  const [chipMsg, setChipMsg] = useState<{type:'ok'|'warn'|'err'; text:string}|null>(null);
  const [category, setCategory] = useState<Category>('PERSONAL');
  const [slug, setSlug] = useState(() => getWantedSlug());
  const [theme, setTheme] = useState<ProfileTheme>('moderno');
  const [form, setForm] = useState<Record<string,any>>({nome: user?.name || ''});
  const set = (k:string,v:any) => setForm(p=>({...p,[k]:v}));
  // Foto de perfil / capa escolhidas na ativação (sobem pro Storage e viram profile_data.foto / capa)
  const [photoEditor, setPhotoEditor] = useState<'foto'|'capa'|null>(null);
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [pendingActivate, setPendingActivate] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  // AirNext Google
  const [googleCode, setGoogleCode] = useState('');
  const [googleUrl, setGoogleUrl] = useState('');
  const [googleResult, setGoogleResult] = useState<{ url: string; productId: string } | null>(null);

  const inp = "w-full bg-white/10 border border-white/15 rounded-2xl px-4 h-14 text-white placeholder:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-white/40 text-base transition-all";
  const inpStyle: React.CSSProperties = { color: '#ffffff' };
  // Botões grandes, brancos, estilo Apple
  const btnPrimary = "w-full h-14 flex items-center justify-center gap-2 rounded-2xl bg-white text-black text-base font-semibold shadow-[0_10px_40px_-10px_rgba(255,255,255,0.35)] transition-all hover:bg-zinc-100 active:scale-[0.98] disabled:opacity-40 disabled:shadow-none disabled:active:scale-100";
  const btnSecondary = "h-14 flex items-center justify-center gap-1.5 px-6 rounded-2xl border border-white/15 text-white text-base font-medium transition-all hover:bg-white/5 active:scale-[0.98] disabled:opacity-40";

// O código só é CONFERIDO aqui: o produto continua DISPONIVEL. Ele só vira ATIVO
// no último passo (handleFinish → complete_activation), numa única operação.
// Escanear o QR ou aproximar o chip também nunca ativa (ver sql/19).
const runCheck = async (codeOverride?: string) => {
  setBusy(true);
  setError('');
  const usedCode = (codeOverride ?? code).trim();
  const res = await checkActivationCode(usedCode);

  if (!res.ok) {
    setBusy(false);
    clearActivationDraft();
    setError(res.error || 'Falha ao validar o código.');
    return;
  }

  // Linha AirNext Google: sem perfil; ativa na hora com o link de avaliações.
  if (res.line === 'GOOGLE') {
    setGoogleCode(usedCode);
    setPhase('google');
    setBusy(false);
    return;
  }

  setVerifiedCode(usedCode);
  const draft = user?.id ? loadActivationDraft(user.id) : null;
  if (draft && draft.code.toUpperCase() === usedCode.toUpperCase()) {
    // Retoma de onde parou (o progresso fica só neste navegador)
    setCategory(draft.category as Category);
    setSlug(draft.slug || getWantedSlug());
    setTheme(draft.theme as ProfileTheme);
    setForm(draft.form);
    setWizStep(Math.min(draft.wizStep, ['PET', 'KIDS', 'SENIOR', 'TEA'].includes(draft.category) ? 2 : 1));
    setPhase('wizard');
  } else {
    setPhase('category');
  }
  setBusy(false);
};

// Plaquinha Google: ativação atômica já existente (código + link de avaliações).
const runGoogleActivate = async (usedCode: string, redirectUrl: string) => {
  setBusy(true);
  setError('');
  const res = await activateProduct(usedCode, redirectUrl);
  if (res?.needsGoogleUrl) {
    setBusy(false);
    if (res.error) setError(res.error);
    return;
  }
  if (!res || !res.product?.id) {
    setBusy(false);
    setError(res?.error || 'Falha ao ativar produto.');
    return;
  }
  clearPendingActivationCode();
  setGoogleResult({ url: res.product.redirect_url || normalizeGoogleReviewUrl(redirectUrl), productId: res.product.id });
  setPhase('google_done');
  setBusy(false);
};

const handleActivate = async (codeOverride?: string) => {
  if (!user?.id) {
    setError('Faça login para ativar o produto.');
    return;
  }
  setBusy(true);
  setError('');
  const ok = await hasCurrentRequiredConsents(user.id);
  if (!ok) {
    setBusy(false);
    setPendingActivate(true);
    setConsentModalOpen(true);
    return;
  }
  await runCheck(codeOverride);
};

const handleConsentAccepted = async () => {
  setConsentModalOpen(false);
  if (pendingActivate) {
    setPendingActivate(false);
    await runCheck();
  }
};

// Envia o link de avaliações junto da ativação (atômico no banco).
const handleGoogleSubmit = async () => {
  const url = normalizeGoogleReviewUrl(googleUrl);
  if (!isValidGoogleReviewUrl(url)) {
    setError(GOOGLE_URL_HELP);
    return;
  }
  setError('');
  await runGoogleActivate(googleCode, url);
};

const handleLinkChip = async () => {
  if (!activated?.nfc_uuid || !user) return;
  setChipBusy(true);
  setChipMsg(null);
  const r: ChipLinkResult = await linkChipToProduct({ id: activated.id, nfc_uuid: activated.nfc_uuid }, { id: user.id, name: user.name });
  setChipBusy(false);
  if (r.status === 'linked' || r.status === 'already') {
    setChipLinked(true);
    setChipMsg({ type: 'ok', text: r.status === 'linked' ? 'Chip gravado e vinculado a este produto!' : 'Este chip já pertence a este produto — tudo certo!' });
  } else if (r.status === 'other-product') {
    setChipMsg({ type: 'err', text: 'Este chip já está vinculado a OUTRO produto AirNext. Use o chip que acompanha esta placa.' });
  } else if (r.status === 'unsupported') {
    setChipMsg({ type: 'warn', text: 'Este navegador não permite gravar NFC. Abra no Chrome para Android, ou continue: se a placa já veio com chip, ele funciona normalmente.' });
  } else {
    setChipMsg({ type: 'err', text: r.message });
  }
};

const handleFinish = async () => {
if (!user || !verifiedCode) return;

setBusy(true);
setError('');

const finalSlug =
slug.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase() ||
Math.random().toString(36).substring(2, 8);

// Única gravação do fluxo: status, user_id, activated_at, slug, categoria, tema
// e profile_data juntos, só se o produto ainda estiver DISPONIVEL.
const res = await completeActivation({
  code: verifiedCode,
  category,
  profile_data: form,
  slug: finalSlug,
  theme,
  visibility: 'public',
});

setBusy(false);

if (!res.ok || !res.product?.id) {
  if (res.reason === 'slug_taken') {
    setWizStep(1);
  } else if (res.reason === 'unavailable' || res.reason === 'already_yours' || res.reason === 'not_found') {
    // alguém pegou o código antes (ou ele mudou): o rascunho não vale mais
    clearActivationDraft();
    setVerifiedCode('');
    setPhase('code');
  }
  setError(res.error || 'Falha ao ativar o produto.');
  return;
}

clearActivationDraft();
clearPendingActivationCode();
setSlug(finalSlug);
setActivated({ id: res.product.id, nfc_uuid: res.product.nfc_uuid });
setChipLinked(!!res.product.programmed_at || !res.product.nfc_uuid);
setChipMsg(null);
setPhase('done');
};

// Retoma o rascunho (só do navegador) se o cliente recarregou no meio do fluxo.
useEffect(() => {
  if (!user?.id || verifiedCode || phase !== 'code') return;
  const draft = loadActivationDraft(user.id);
  if (draft) { setCode(formatActivationCode(draft.code)); void runCheck(draft.code); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [user?.id]);

// Salva o progresso a cada mudança, enquanto o produto ainda não foi ativado.
useEffect(() => {
  if (!user?.id || !verifiedCode || (phase !== 'category' && phase !== 'wizard')) return;
  saveActivationDraft({ userId: user.id, code: verifiedCode, category, wizStep, slug, theme, form });
}, [user?.id, verifiedCode, phase, category, wizStep, slug, theme, form]);

  // Assistente curto: nome e link. Foto, descrição, redes e tema ficam para o editor (opcionais, aos poucos).
  // Categorias de segurança (pet, kids, sênior, TEA) pedem também um contato, porque quem encontra precisa conseguir ligar.
  const needsContact = ['PET', 'KIDS', 'SENIOR', 'TEA'].includes(category);
  const totalSteps = needsContact ? 2 : 1;
  const wizLabels = ['Seu link', 'Contato'].slice(0, totalSteps);
  const { check: slugCheck, reason: slugReason } = useSlugCheck(slug);
  const slugBlocked = !isValidSlug(slug) || slugCheck === 'bad' || slugCheck === 'checking';

  // The description fields for step 1 by category
  const nameField = category === 'BUSINESS' ? 'nomeEmpresa' : 'nome';
  const namePh = category === 'BUSINESS' ? 'Nome da empresa' : category === 'PET' ? 'Nome do pet' : category === 'KIDS' ? 'Nome da criança' : 'Nome completo';
  const descField = category === 'BUSINESS' ? 'descricao' : category === 'PET' ? 'raca' : category === 'KIDS' ? 'escola' : category === 'SENIOR' ? 'planoSaude' : category === 'TEA' ? 'preferenciaComunicacao' : 'cargo';
  const descPh = category === 'BUSINESS' ? 'Descrição da empresa' : category === 'PET' ? 'Raça' : category === 'KIDS' ? 'Escola' : category === 'SENIOR' ? 'Plano de Saúde' : category === 'TEA' ? 'Como se comunica' : 'Cargo / Profissão';
  const bioField = category === 'BUSINESS' ? 'endereco' : 'bio';
  const bioPh = category === 'BUSINESS' ? 'Endereço' : category === 'PET' ? 'Idade e observações' : category === 'KIDS' ? 'Observações' : category === 'SENIOR' ? 'Observações' : category === 'TEA' ? 'Informações importantes' : 'Bio / Sobre você';

  const STAGES = ['Código', 'Categoria', 'Sua página', 'Pronto'];
  const stageIdx = phase === 'code' ? 0 : phase === 'category' ? 1 : phase === 'wizard' ? 2 : phase === 'done' ? 3 : -1;
  const catLook = CAT_LOOK[category] || CAT_LOOK.PERSONAL;
  const field = 'w-full h-14 rounded-2xl border border-white/10 bg-white/[0.05] px-4 text-base text-white placeholder:text-zinc-500 outline-none transition focus:border-white/30 focus:bg-white/[0.08] focus:ring-4 focus:ring-white/10';
  const errBox = (msg: string) => (
    <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-500/25 bg-red-500/10 p-3.5 text-sm text-red-300">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span>{msg}</span>
    </div>
  );

  // Tela de parabéns (produto ativado): página clara e simples, com as cores da AirNext.
  if (phase === 'google_done') {
    return <ActivationSuccess variant="google" url={googleResult?.url} onHome={() => nav('/dashboard')} onManage={() => nav('/dashboard/google')} />;
  }
  if (phase === 'done') {
    return (
      <ActivationSuccess
        variant="profile"
        slug={slug}
        chipLinked={chipLinked}
        chipBusy={chipBusy}
        chipMsg={chipMsg}
        linkCopied={linkCopied}
        onLinkChip={handleLinkChip}
        onCustomize={() => nav(`/dashboard/perfil/${activated?.id || ''}?tab=visual`)}
        onView={() => nav(`/dashboard/perfil/${activated?.id || ''}`)}
        onCopy={() => { try { void navigator.clipboard.writeText(`${window.location.origin}/u/${slug}`); setLinkCopied(true); setTimeout(() => setLinkCopied(false), 1800); } catch { /* ignore */ } }}
        onHome={() => nav('/dashboard')}
      />
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden apple-bg px-4 pb-10 pt-20">
      <div className="apple-glow" aria-hidden />

      {/* Barra superior */}
      <div className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-4 py-3 sm:px-6">
        <button onClick={() => nav('/dashboard')} className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-4 text-xs font-medium text-zinc-300 backdrop-blur-xl transition hover:text-white active:scale-95">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Voltar
        </button>
        <button onClick={() => nav('/dashboard')} aria-label="Fechar" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-black/40 text-zinc-300 backdrop-blur-xl transition hover:text-white active:scale-95">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative mx-auto w-full max-w-lg">
        {/* Cabeçalho */}
        <div className="mb-6 flex flex-col items-center text-center fade-up">
          <Logo to="/dashboard" size="md" withTouchGlow />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">Ativação de produto</p>
        </div>

        {/* Etapas */}
        {stageIdx >= 0 && (
          <ol className="mb-5 flex items-center justify-between px-1" aria-label="Etapas da ativação">
            {STAGES.map((s, i) => (
              <li key={s} className="flex flex-1 items-center last:flex-none" aria-current={i === stageIdx ? 'step' : undefined}>
                <div className="flex flex-col items-center gap-1.5">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${i < stageIdx ? 'bg-emerald-400 text-black' : i === stageIdx ? 'bg-white text-black ring-4 ring-white/15' : 'bg-white/10 text-zinc-500'}`}>
                    {i < stageIdx ? <CheckCircle className="h-4 w-4" aria-hidden="true" /> : i + 1}
                  </span>
                  <span className={`hidden text-[10px] font-medium sm:block ${i === stageIdx ? 'text-white' : 'text-zinc-500'}`}>{s}</span>
                </div>
                {i < STAGES.length - 1 && <span className={`mx-2 mb-0 h-px flex-1 transition-colors duration-500 sm:mb-5 ${i < stageIdx ? 'bg-emerald-400/60' : 'bg-white/10'}`} aria-hidden="true" />}
              </li>
            ))}
          </ol>
        )}

        <div className="slide-up relative overflow-hidden rounded-[32px] border border-white/10 bg-white/[0.04] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" aria-hidden="true" />

          {/* ═══ CÓDIGO ═══ */}
          {phase === 'code' && (
            <div className="p-6 sm:p-8">
              {/* Ilustração do cartão */}
              <div className="relative mx-auto mb-7 h-36 w-full max-w-[260px]" aria-hidden="true">
                <div className="absolute inset-0 -rotate-3 rounded-3xl bg-gradient-to-br from-violet-500/30 to-fuchsia-500/20 blur-2xl" />
                <div className="relative flex h-full w-full rotate-[-3deg] flex-col justify-between rounded-3xl border border-white/15 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black p-4 shadow-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-zinc-400">AirNext</span>
                    <Nfc className="h-6 w-6 text-white/80" />
                  </div>
                  <div>
                    <div className="mb-2 h-1.5 w-16 rounded-full bg-white/20" />
                    <p className="font-mono text-sm tracking-[0.25em] text-zinc-300">AIR-••••••••</p>
                  </div>
                </div>
              </div>

              <div className="mb-6 text-center">
                <h1 className="text-2xl font-semibold tracking-tight text-white">Ative o seu produto</h1>
                <p className="mt-1.5 text-sm text-zinc-400">Digite o código que veio na embalagem.</p>
              </div>

              {error && errBox(error)}

              <label htmlFor="act-code" className="sr-only">Código de ativação</label>
              <input id="act-code" type="text" inputMode="text" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false}
                value={code} onChange={e => setCode(formatActivationCode(e.target.value))}
                onKeyDown={e => { if (e.key === 'Enter' && code.trim() && !busy) void handleActivate(); }}
                maxLength={12}
                className="mb-2 h-16 w-full rounded-2xl border border-white/10 bg-black/40 px-4 text-center font-mono text-xl tracking-[0.25em] text-white outline-none transition placeholder:text-zinc-600 focus:border-white/40 focus:ring-4 focus:ring-white/10"
                style={{ color: '#ffffff' }}
                placeholder="AIR-XXXXXXXX" />
              <p className="mb-5 text-center text-[11px] text-zinc-500">Só letras e números. O traço entra sozinho.</p>

              <button onClick={() => handleActivate()} disabled={!code.trim() || busy} className={btnPrimary}>
                {busy ? <><Loader2 className="h-4 w-4 animate-spin" />Validando…</> : <><Zap className="h-4 w-4" />Ativar produto</>}
              </button>

              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <p className="text-[12px] leading-relaxed text-zinc-400">
                  O QR Code e o chip <span className="text-zinc-200">não ativam sozinhos</span>. O código protege você contra ativações indevidas.
                </p>
              </div>
            </div>
          )}

          {/* ═══ GOOGLE ═══ */}
          {phase === 'google' && (
            <div className="p-6 sm:p-8">
              <div className="mb-6 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-orange-500/20"><Star className="h-8 w-8 text-white" aria-hidden="true" /></div>
                <h1 className="text-2xl font-semibold tracking-tight text-white">Placa AirNext Google</h1>
                <p className="mt-1.5 text-sm text-zinc-400">Código <span className="font-mono text-white">{googleCode}</span> reconhecido. Agora informe o link de avaliações do seu negócio.</p>
              </div>
              {error && errBox(error)}

              <label htmlFor="act-google" className="mb-1.5 block text-xs font-medium text-zinc-400">Link de avaliações do Google</label>
              <div className="relative">
                <Link2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
                <input id="act-google" type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                  value={googleUrl} onChange={e => { setGoogleUrl(e.target.value); if (error) setError(''); }}
                  placeholder="https://g.page/r/…/review"
                  className={`${field} pl-11`} style={{ color: '#ffffff' }} />
              </div>
              {googleUrl.trim() && !isValidGoogleReviewUrl(normalizeGoogleReviewUrl(googleUrl)) && (
                <p className="mt-1.5 text-[11px] text-orange-300">{GOOGLE_URL_HELP}</p>
              )}

              <details className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-zinc-300">
                <summary className="cursor-pointer font-medium text-zinc-200">Como encontrar meu link?</summary>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] text-zinc-400">
                  <li>Abra o Google Maps e procure o nome do seu negócio.</li>
                  <li>Na sua ficha, toque em <b>Compartilhar</b> ou em <b>Pedir avaliações</b>.</li>
                  <li>Copie o link e cole aqui.</li>
                </ol>
              </details>

              <button onClick={handleGoogleSubmit} disabled={!isValidGoogleReviewUrl(normalizeGoogleReviewUrl(googleUrl)) || busy} className={btnPrimary + ' mt-5'}>
                {busy ? <><Loader2 className="h-4 w-4 animate-spin" />Ativando…</> : <><Zap className="h-4 w-4" />Ativar placa</>}
              </button>
              <button onClick={() => { setPhase('code'); setError(''); setGoogleUrl(''); }} disabled={busy} className={btnSecondary + ' mt-3 w-full'}>Voltar</button>
              <p className="mt-3 text-center text-[11px] text-zinc-500">Esta placa só leva para as suas avaliações. Ela não cria perfil público.</p>
            </div>
          )}

          {/* ═══ CATEGORIA ═══ */}
          {phase === 'category' && (
            <div className="p-6 sm:p-8">
              <div className="mb-6 text-center">
                <h1 className="text-2xl font-semibold tracking-tight text-white">O que você vai compartilhar?</h1>
                <p className="mt-1.5 text-sm text-zinc-400">Escolha a categoria deste produto.</p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
                  <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />Código confirmado
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {CATS.map(c => {
                  const look = CAT_LOOK[c.id] || CAT_LOOK.PERSONAL;
                  const Icon = look.icon;
                  return (
                    <button key={c.id} onClick={() => { setCategory(c.id); setForm({ [c.id === 'BUSINESS' ? 'nomeEmpresa' : 'nome']: user?.name || '' }); setPhase('wizard'); setWizStep(1); }}
                      className="group flex flex-col items-start gap-3 rounded-3xl border border-white/10 bg-white/[0.03] p-4 text-left transition-all hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.07] active:scale-[0.98]">
                      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${look.gradient} text-white shadow-lg transition-transform group-hover:scale-110`}><Icon className="h-6 w-6" aria-hidden="true" /></span>
                      <span>
                        <span className="block text-[15px] font-semibold text-white">{c.label}</span>
                        <span className="block text-[11px] leading-snug text-zinc-500">{c.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-5 text-center text-[11px] text-zinc-500">O produto só é ativado no último passo.</p>
            </div>
          )}

          {/* ═══ ASSISTENTE ═══ */}
          {phase === 'wizard' && (
            <div>
              <div className="px-6 pt-6 sm:px-8">
                <div className="flex items-center gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${catLook.gradient} text-white`}><catLook.icon className="h-5 w-5" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white">{totalSteps > 1 ? `Passo ${wizStep} de ${totalSteps} · ` : ''}{wizLabels[wizStep - 1]}</p>
                    <p className="truncate text-xs text-zinc-500">{wizStep < totalSteps ? 'A seguir: contato' : 'Ao tocar no botão, seu produto é ativado'}</p>
                  </div>
                </div>
                <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={1} aria-valuemax={totalSteps} aria-valuenow={wizStep}>
                  <div className={`h-full rounded-full bg-gradient-to-r ${catLook.gradient} transition-all duration-500`} style={{ width: `${(wizStep / totalSteps) * 100}%` }} />
                </div>
              </div>

              <div className="p-6 sm:p-8">
                {wizStep === 1 && (
                  <div className="fade-up space-y-4">
                    <div className="mb-1">
                      <h1 className="text-xl font-semibold tracking-tight text-white">Como vai se chamar sua página?</h1>
                      <p className="mt-1 text-xs text-zinc-400">Foto, descrição e redes você coloca depois, no editor.</p>
                    </div>
                    {category === 'BUSINESS' && (
                      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4">
                        <p className="text-sm font-semibold text-white">Qual é o ramo do seu negócio?</p>
                        <p className="mb-3 mt-0.5 text-[11px] text-zinc-400">Usamos isso para adaptar os títulos e a ordem do seu perfil. Você pode mudar depois.</p>
                        <SegmentPicker
                          value={form.__segment}
                          otherText={form.__segmentOutro}
                          onChange={(id) => set('__segment', id)}
                          onOtherTextChange={(t) => set('__segmentOutro', t)}
                        />
                        {!form.__segment && (
                          <p role="status" className="mt-3 text-[11px] font-medium text-orange-300">Escolha um ramo para continuar. Se não encontrar o seu, selecione “Outro segmento”.</p>
                        )}
                      </div>
                    )}
                    <input className={field} style={inpStyle} placeholder={namePh} aria-label={namePh} value={form[nameField] || ''} onChange={e => set(nameField, e.target.value)} />
                    <div>
                      <label htmlFor="act-slug" className="mb-1.5 block text-xs font-medium text-zinc-400">Link da sua página</label>
                      <div className={`flex items-center overflow-hidden rounded-2xl border bg-white/[0.05] transition focus-within:ring-4 focus-within:ring-white/10 ${slugCheck === 'ok' ? 'border-emerald-400/40' : 'border-white/10 focus-within:border-white/30'}`}>
                        <span className="shrink-0 pl-4 text-sm text-zinc-500">airnext.com.br/u/</span>
                        <input id="act-slug" className="h-14 min-w-0 flex-1 bg-transparent pr-4 text-base text-white outline-none placeholder:text-zinc-600" style={inpStyle} placeholder="seunegocio" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby="act-slug-status" value={slug} onChange={e => setSlug(sanitizeSlug(e.target.value))} />
                        {slugCheck === 'ok' && <CheckCircle className="mr-4 h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />}
                      </div>
                      <p id="act-slug-status" role="status" className={`mt-1.5 min-h-[18px] text-xs ${slugCheck === 'ok' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {slugCheck === 'ok' ? 'Disponível. Esse link é seu.' : slugCheck === 'checking' ? 'Verificando…' : slugReason}
                      </p>
                    </div>
                  </div>
                )}

                {wizStep === 2 && needsContact && (
                  <div className="fade-up space-y-4">
                    <div className="mb-1">
                      <h1 className="text-xl font-semibold tracking-tight text-white">Contato</h1>
                      <p className="mt-1 text-xs text-zinc-400">Quem encontrar precisa conseguir falar com você.</p>
                    </div>
                    {(STEP2[category] || []).map(([k, ph]) =>
                      <input key={k} className={field} style={inpStyle} placeholder={ph} aria-label={ph} value={form[k] || ''} onChange={e => set(k, e.target.value)} />
                    )}
                  </div>
                )}

                {error && <div className="mt-4">{errBox(error)}</div>}

                <div className="mt-6 flex gap-3">
                  <button onClick={() => wizStep === 1 ? setPhase('category') : setWizStep(wizStep - 1)} disabled={busy} className={btnSecondary}>
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />Voltar
                  </button>
                  <button onClick={() => {
                    if (wizStep < totalSteps) setWizStep(wizStep + 1);
                    else handleFinish();
                  }} disabled={busy || (wizStep === 1 && (slugBlocked || !(form[nameField] || '').trim())) || (wizStep === 1 && category === 'BUSINESS' && !form.__segment)}
                    className={btnPrimary + ' flex-1'}>
                    {busy ? <><Loader2 className="h-5 w-5 animate-spin" />Ativando…</>
                      : wizStep < totalSteps ? <>Continuar<ArrowRight className="h-5 w-5" /></>
                      : <><CheckCircle className="h-5 w-5" />Ativar e criar minha página</>}
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {photoEditor && (
        <ImageUploadEditor
          initialImage={form[photoEditor] || ''}
          aspect={photoEditor === 'foto' ? 1 : 3}
          title={photoEditor === 'foto' ? 'Foto de Perfil' : 'Foto de Capa'}
          helperText={photoEditor === 'foto' ? 'Formato quadrado · recomendado 1080×1080px' : 'Formato largo (3:1) · recomendado 1200×400px'}
          onUploaded={(url) => { set(photoEditor, url); setPhotoEditor(null); }}
          onCancel={() => setPhotoEditor(null)}
        />
      )}

      {user?.id && (
        <ConsentModal
          isOpen={consentModalOpen}
          userId={user.id}
          onAccepted={handleConsentAccepted}
          onClose={() => {
            setConsentModalOpen(false);
            setPendingActivate(false);
          }}
        />
      )}

    </div>
  );
}
