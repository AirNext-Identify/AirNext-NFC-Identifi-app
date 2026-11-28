import { useState, useEffect } from 'react';

import { useParams, useNavigate } from 'react-router-dom';
import { useAuth, Category, ProfileTheme } from '../contexts/AuthContext';
import { Zap, CheckCircle, Loader2, UserCheck, Briefcase, PawPrint, Baby, Heart, Brain, ChevronLeft, Camera, Phone, Share2, Palette, PartyPopper, ArrowRight, X, QrCode, Nfc, AlertTriangle, Star, ExternalLink, Link2, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo';
import { ConsentModal } from '../components/legal/ConsentModal';
import { hasCurrentRequiredConsents } from '../lib/consents';
import { getPendingActivationCode, setPendingActivationCode, clearPendingActivationCode } from '../lib/pendingActivation';
import { GOOGLE_URL_HELP, isValidGoogleReviewUrl, normalizeGoogleReviewUrl } from '../lib/googleReview';
import { linkChipToProduct, type ChipLinkResult } from '../lib/chipLink';
import { getWantedSlug } from '../lib/wantedSlug';
import { loadActivationDraft, saveActivationDraft, clearActivationDraft } from '../lib/activationDraft';
import { SegmentPicker } from '../components/business/SegmentPicker';
import ImageUploadEditor from '../components/upload/ImageUploadEditor';
import { getSegment, getSegmentDisplayName } from '../config/businessSegments';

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
  // AirNext Google
  const [googleCode, setGoogleCode] = useState('');
  const [googleUrl, setGoogleUrl] = useState('');
  const [googleResult, setGoogleResult] = useState<{ url: string; productId: string } | null>(null);

  const inp = "w-full bg-white/10 border border-white/15 rounded-2xl px-4 h-14 text-white placeholder:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-white/40 text-base transition-all";
  const inpStyle: React.CSSProperties = { color: '#ffffff' };
  // Botões grandes, brancos, estilo Apple
  const btnPrimary = "w-full h-14 flex items-center justify-center gap-2 rounded-full bg-white text-black text-base font-semibold shadow-[0_8px_30px_rgba(255,255,255,0.14)] transition-all hover:bg-zinc-100 active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100";
  const btnSecondary = "h-14 flex items-center justify-center gap-1.5 px-6 rounded-full border border-white/15 text-white text-base font-medium transition-all hover:bg-white/5 active:scale-[0.98] disabled:opacity-40";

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
    setWizStep(draft.wizStep);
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

  // Step labels for wizard
  const wizLabels = ['Identidade','Contato','Detalhes','Tema','Finalizar'];
  const wizNext = ['A seguir: seus contatos','A seguir: redes e detalhes','A seguir: o tema do perfil','A seguir: revisar tudo','Ao tocar em “Gerar Perfil”, seu produto é ativado'];
  const wizIcons = [Camera, Phone, Share2, Palette, CheckCircle];

  // The description fields for step 1 by category
  const nameField = category === 'BUSINESS' ? 'nomeEmpresa' : 'nome';
  const namePh = category === 'BUSINESS' ? 'Nome da empresa' : category === 'PET' ? 'Nome do pet' : category === 'KIDS' ? 'Nome da criança' : 'Nome completo';
  const descField = category === 'BUSINESS' ? 'descricao' : category === 'PET' ? 'raca' : category === 'KIDS' ? 'escola' : category === 'SENIOR' ? 'planoSaude' : category === 'TEA' ? 'preferenciaComunicacao' : 'cargo';
  const descPh = category === 'BUSINESS' ? 'Descrição da empresa' : category === 'PET' ? 'Raça' : category === 'KIDS' ? 'Escola' : category === 'SENIOR' ? 'Plano de Saúde' : category === 'TEA' ? 'Como se comunica' : 'Cargo / Profissão';
  const bioField = category === 'BUSINESS' ? 'endereco' : 'bio';
  const bioPh = category === 'BUSINESS' ? 'Endereço' : category === 'PET' ? 'Idade e observações' : category === 'KIDS' ? 'Observações' : category === 'SENIOR' ? 'Observações' : category === 'TEA' ? 'Informações importantes' : 'Bio / Sobre você';

  return (
    <div className="min-h-screen apple-bg flex items-center justify-center p-4 pt-24 pb-8 relative overflow-hidden">
      {/* Discreet Apple-style back button */}
      <button onClick={() => nav('/dashboard')} className="fixed top-5 left-5 z-50 flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full glass text-zinc-300 hover:text-white hover:scale-105 active:scale-95 transition-all text-xs font-medium">
        <ChevronLeft className="h-4 w-4" /> Voltar
      </button>
      {/* Cancel option top-right */}
      <button onClick={() => nav('/dashboard')} className="fixed top-5 right-5 z-50 flex h-11 w-11 items-center justify-center rounded-full glass text-zinc-300 hover:text-white hover:scale-105 active:scale-95 transition-all">
        <X className="h-5 w-5" />
      </button>

      {/* Fundo preto com brilho azul — visual Apple */}
      <div className="apple-glow" aria-hidden />

      <div className="relative w-full max-w-lg">
        {/* Banner / Logo */}
        <div className="flex flex-col items-center text-center mb-6 fade-up">
          <Logo to="/dashboard" size="md" withTouchGlow />
          <div
            className="inline-flex items-center gap-1.5 mt-4 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest"
            style={{
              background: 'rgba(77,181,255,0.16)',
              border: '1px solid rgba(77,181,255,0.35)',
              color: '#9ccbff',
            }}
          >
            <Zap className="h-3 w-3 text-[#7CC8FF]" /> Ativação de Produto
          </div>
        </div>

        <div className="auth-card slide-up overflow-hidden relative">
          {/* ═══ PHASE: CODE ═══ */}
          {phase === 'code' && (
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#4DB5FF]/20 mb-4"><Zap className="h-7 w-7 text-[#7CC8FF]" /></div>
                <h2 className="text-xl font-bold text-white">Possui um código AirNext?</h2>
                <p className="mt-1.5 text-sm text-zinc-300">Insira o código de ativação que acompanha seu produto</p>
              </div>
              {error && <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400 mb-4">{error}</div>}
              <input type="text" inputMode="text" autoCapitalize="characters" value={code} onChange={e=>setCode(formatActivationCode(e.target.value))}
                maxLength={12}
                className="w-full bg-white/10 border border-white/15 rounded-xl px-4 py-4 text-center text-lg font-mono tracking-[.2em] text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#4DB5FF]/50 mb-1.5"
                style={{ color: '#ffffff' }}
                placeholder="AIR-XXXXXXXX" />
              <p className="text-center text-[11px] text-zinc-500 mb-4">Digite só as letras e números — os traços são adicionados automaticamente</p>
              <button onClick={() => handleActivate()} disabled={!code.trim() || busy}
                className={btnPrimary}>
                {busy ? <><Loader2 className="h-4 w-4 animate-spin" />Validando...</> : <><Zap className="h-4 w-4" />Ativar Produto</>}
              </button>

              {/* O código é obrigatório: aproximar ou escanear a placa NÃO ativa. */}
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/5 p-3.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7CC8FF]" />
                <p className="text-[12px] leading-relaxed text-zinc-400">
                  O código de ativação acompanha o seu produto. Mesmo com a placa em mãos, o QR Code e o chip
                  <span className="text-zinc-200"> não ativam sozinhos</span> — isso protege você contra ativações indevidas.
                </p>
              </div>
            </div>
          )}

          {/* ═══ PHASE: GOOGLE (AirNext Google — só o link de avaliações) ═══ */}
          {phase === 'google' && (
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-400/15 mb-4"><Star className="h-7 w-7 text-orange-300" /></div>
                <h2 className="text-xl font-bold text-white">Plaquinha AirNext Google</h2>
                <p className="mt-1.5 text-sm text-zinc-300">Código <span className="font-mono text-white">{googleCode}</span> reconhecido. Informe o link de avaliações do seu estabelecimento.</p>
              </div>
              {error && <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400 mb-4">{error}</div>}

              <label className="text-xs font-medium text-zinc-400 mb-1.5 block">Link de avaliações do Google</label>
              <div className="relative">
                <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <input type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                  value={googleUrl} onChange={e => { setGoogleUrl(e.target.value); if (error) setError(''); }}
                  placeholder="https://g.page/r/..../review"
                  className="w-full bg-white/10 border border-white/15 rounded-xl pl-10 pr-4 py-3.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#4DB5FF]/50"
                  style={{ color: '#ffffff' }} />
              </div>
              {googleUrl.trim() && !isValidGoogleReviewUrl(normalizeGoogleReviewUrl(googleUrl)) && (
                <p className="text-[11px] text-orange-300 mt-1.5">{GOOGLE_URL_HELP}</p>
              )}

              <details className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300">
                <summary className="cursor-pointer font-medium text-zinc-200">Como encontrar meu link?</summary>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] text-zinc-400">
                  <li>Abra o Google Maps e procure o nome do seu estabelecimento.</li>
                  <li>Na sua ficha, toque em <b>Compartilhar</b> ou em <b>Pedir avaliações</b>.</li>
                  <li>Copie o link e cole aqui.</li>
                </ol>
              </details>

              <button onClick={handleGoogleSubmit} disabled={!isValidGoogleReviewUrl(normalizeGoogleReviewUrl(googleUrl)) || busy}
                className={btnPrimary + ' mt-5'}>
                {busy ? <><Loader2 className="h-4 w-4 animate-spin" />Ativando...</> : <><Zap className="h-4 w-4" />Ativar plaquinha</>}
              </button>
              <button onClick={() => { setPhase('code'); setError(''); setGoogleUrl(''); }} disabled={busy}
                className={btnSecondary + ' w-full mt-3'}>
                Voltar
              </button>
              <p className="text-center text-[11px] text-zinc-500 mt-3">Esta plaquinha só direciona para as suas avaliações — não cria perfil público.</p>
            </div>
          )}

          {/* ═══ PHASE: GOOGLE DONE ═══ */}
          {phase === 'google_done' && (
            <div className="p-8 text-center space-y-5">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20">
                <CheckCircle className="h-10 w-10 text-emerald-400" />
              </div>
              <h2 className="text-2xl font-bold text-white">Plaquinha ativada!</h2>
              <p className="text-zinc-300 text-sm">A partir de agora, quem escanear o QR Code vai direto para as suas avaliações no Google.</p>
              <div className="glass rounded-2xl p-4 space-y-1 text-left">
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Destino do QR Code</p>
                <p className="font-mono text-neon-400 text-xs break-all">{googleResult?.url}</p>
              </div>
              <p className="text-xs text-zinc-500">Você pode trocar o link quando quiser, sem precisar imprimir outra plaquinha.</p>
              {googleResult?.url && (
                <a href={googleResult.url} target="_blank" rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-white/10 font-semibold text-zinc-200 hover:bg-white/5 text-sm transition-all">
                  <ExternalLink className="h-4 w-4" /> Testar o link
                </a>
              )}
              <button onClick={() => nav('/dashboard/google')} className={btnPrimary}>
                Gerenciar minhas plaquinhas
              </button>
            </div>
          )}

          {/* ═══ PHASE: CATEGORY ═══ */}
          {phase === 'category' && (
            <div className="p-8">
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold text-white">Escolha a categoria</h2>
                <p className="mt-1 text-sm text-zinc-300">O que deseja compartilhar com este produto?</p>
                <span className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-full bg-white/10 text-zinc-200 text-[11px] font-semibold">
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />Código confirmado · o produto só é ativado no último passo
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {CATS.map(c => (
                  <button key={c.id} onClick={() => { setCategory(c.id); setForm({[c.id==='BUSINESS'?'nomeEmpresa':'nome']: user?.name||''}); setPhase('wizard'); setWizStep(1); }}
                    className="flex flex-col items-center gap-2 p-4 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.06] hover:border-white/10 transition-all group text-center">
                    <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${c.color} flex items-center justify-center text-white group-hover:scale-110 transition-transform`}><c.icon className="h-5 w-5" /></div>
                    <div><p className="font-semibold text-white text-sm">{c.label}</p><p className="text-[10px] text-zinc-600">{c.desc}</p></div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ═══ PHASE: WIZARD ═══ */}
          {phase === 'wizard' && (
            <div>
              {/* Indicador de progresso */}
              <div className="px-6 sm:px-8 pt-6">
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-semibold text-white shrink-0">Passo {wizStep} de {wizLabels.length} · {wizLabels[wizStep - 1]}</span>
                  <span className="text-zinc-400 text-right">{wizNext[wizStep - 1]}</span>
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuemin={1} aria-valuemax={wizLabels.length} aria-valuenow={wizStep}>
                  <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${(wizStep / wizLabels.length) * 100}%` }} />
                </div>
              </div>

              <div className="p-6 sm:p-8">
                {/* Step 1: Identity */}
                {wizStep === 1 && (
                  <div className="space-y-4 fade-up">
                    <div className="text-center mb-2">
                      <h3 className="text-lg font-bold text-white">Identidade</h3>
                      <p className="text-xs text-zinc-300">Foto, nome e descrição</p>
                    </div>
                    {/* Foto de perfil — sobe pro Storage e é salva em profile_data.foto */}
                    <div className="flex flex-col items-center gap-2">
                      <button type="button" onClick={() => setPhotoEditor('foto')} aria-label="Escolher foto de perfil"
                        className="relative h-24 w-24 rounded-full overflow-hidden bg-white/5 border-2 border-dashed border-white/20 flex items-center justify-center hover:bg-white/10 transition-colors group">
                        {form.foto
                          ? <img src={form.foto} alt="Foto de perfil" className="h-full w-full object-cover" />
                          : <Camera className="h-6 w-6 text-zinc-400" />}
                        {form.foto && <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"><Camera className="h-5 w-5 text-white" /></span>}
                      </button>
                      <div className="flex items-center gap-3 text-[11px]">
                        <button type="button" onClick={() => setPhotoEditor('foto')} className="min-h-[44px] font-semibold text-[#7CC8FF] hover:underline">{form.foto ? 'Trocar foto' : 'Adicionar foto'}</button>
                        {form.foto && <button type="button" onClick={() => set('foto', '')} className="min-h-[44px] px-2 text-zinc-400 hover:text-red-400">Remover</button>}
                      </div>
                      <button type="button" onClick={() => setPhotoEditor('capa')} className="min-h-[44px] text-xs text-zinc-300 hover:text-white transition-colors">
                        {form.capa ? '✓ Capa adicionada — trocar' : '+ Adicionar foto de capa (opcional)'}
                      </button>
                    </div>
                    {category === 'BUSINESS' && (
                      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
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
                    <input className={inp} style={inpStyle} placeholder={namePh} value={form[nameField]||''} onChange={e=>set(nameField,e.target.value)} />
                    <input className={inp} style={inpStyle} placeholder={descPh} value={form[descField]||''} onChange={e=>set(descField,e.target.value)} />
                    <textarea className={inp+' resize-none'} style={inpStyle} rows={2} placeholder={bioPh} value={form[bioField]||''} onChange={e=>set(bioField,e.target.value)} />
                    {/* Slug */}
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-300 mb-1">Endereço do perfil</label>
                      <div className="flex items-center gap-1">
                        <span className="text-zinc-300 text-xs shrink-0">airnext.com.br/u/</span>
                        <input className={inp} style={inpStyle} placeholder="joao-silva" value={slug} onChange={e=>setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,''))} />
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Contact */}
                {wizStep === 2 && (
                  <div className="space-y-4 fade-up">
                    <div className="text-center mb-2">
                      <h3 className="text-lg font-bold text-white">Contato</h3>
                      <p className="text-xs text-zinc-300">Como as pessoas falam com você</p>
                    </div>
                    {(STEP2[category]||[]).map(([k,ph]) =>
                      <input key={k} className={inp} style={inpStyle} placeholder={ph} value={form[k]||''} onChange={e=>set(k,e.target.value)} />
                    )}
                  </div>
                )}

                {/* Step 3: Details */}
                {wizStep === 3 && (
                  <div className="space-y-4 fade-up">
                    <div className="text-center mb-2">
                      <h3 className="text-lg font-bold text-white">
                        {['PET','KIDS','SENIOR','TEA'].includes(category) ? 'Informações' : 'Redes Sociais'}
                      </h3>
                      <p className="text-xs text-zinc-300">Preencha o que desejar</p>
                    </div>
                    {(STEP3[category]||[]).map(([k,ph]) =>
                      ['medicacoes','preferenciaComunicacao','sensibilidades','comoAjudar','descricao'].includes(k) ?
                        <textarea key={k} className={inp+' resize-none'} style={inpStyle} rows={2} placeholder={ph} value={form[k]||''} onChange={e=>set(k,e.target.value)} /> :
                        <input key={k} className={inp} style={inpStyle} placeholder={ph} value={form[k]||''} onChange={e=>set(k,e.target.value)} />
                    )}
                  </div>
                )}

                {/* Step 4: Theme */}
                {wizStep === 4 && (
                  <div className="space-y-4 fade-up">
                    <div className="text-center mb-2">
                      <h3 className="text-lg font-bold text-white">Tema</h3>
                      <p className="text-xs text-zinc-300">Escolha a aparência do seu perfil</p>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {THEMES.map(t => (
                        <button key={t.id} onClick={()=>setTheme(t.id)}
                          className={`rounded-xl border-2 p-2.5 transition-all ${theme===t.id ? 'border-[#4DB5FF] ring-1 ring-[#4DB5FF]/30' : 'border-white/5 hover:border-white/15'}`}>
                          <div className={`h-14 rounded-lg ${t.bg} mb-2`} />
                          <p className="text-[10px] font-medium text-zinc-300 text-center">{t.label}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 5: Finish */}
                {wizStep === 5 && (
                  <div className="space-y-4 fade-up text-center">
                    <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 mb-2">
                      <PartyPopper className="h-7 w-7 text-emerald-400" />
                    </div>
                    <h3 className="text-lg font-bold text-white">Tudo pronto!</h3>
                    <p className="text-sm text-zinc-300">Revise e finalize seu perfil</p>
                    {form.foto && <img src={form.foto} alt="" className="mx-auto h-16 w-16 rounded-full object-cover border border-white/15" />}
                    <div className="glass rounded-xl p-4 text-left space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-zinc-300">Nome</span><span className="text-white font-medium">{form[nameField]||'—'}</span></div>
                      <div className="flex justify-between"><span className="text-zinc-300">Categoria</span><span className="text-[#7CC8FF] font-medium">{CATS.find(c=>c.id===category)?.label}</span></div>
                      {category === 'BUSINESS' && getSegment(form.__segment) && (
                        <div className="flex justify-between gap-3"><span className="text-zinc-300">Ramo</span><span className="text-white font-medium text-right">{getSegmentDisplayName(getSegment(form.__segment), form.__segmentOutro) || getSegment(form.__segment)?.label}</span></div>
                      )}
                      <div className="flex justify-between"><span className="text-zinc-300">URL</span><span className="text-white font-mono text-xs">/u/{slug||'...'}</span></div>
                      <div className="flex justify-between"><span className="text-zinc-300">Tema</span><span className="text-white font-medium">{THEMES.find(t=>t.id===theme)?.label}</span></div>
                    </div>
                  </div>
                )}

                {error && <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400 mt-4">{error}</div>}

                {/* Navigation */}
                <div className="flex gap-3 mt-6">
                  <button onClick={() => wizStep === 1 ? setPhase('category') : setWizStep(wizStep - 1)} disabled={busy}
                    className={btnSecondary}>
                    <ChevronLeft className="h-5 w-5" />Voltar
                  </button>
                  <button onClick={() => {
                    if (wizStep < 5) setWizStep(wizStep + 1);
                    else handleFinish();
                  }} disabled={busy || (wizStep === 5 && !slug.trim()) || (wizStep === 1 && category === 'BUSINESS' && !form.__segment)}
                    className={btnPrimary + ' flex-1'}>
                    {busy ? <><Loader2 className="h-5 w-5 animate-spin" />Ativando...</>
                      : wizStep === 5 ? <><CheckCircle className="h-5 w-5" />Gerar Perfil</> : <>Próximo<ArrowRight className="h-5 w-5" /></>}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ═══ PHASE: DONE ═══ */}
          {phase === 'done' && (
            <div className="p-8 text-center space-y-5">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20">
                <CheckCircle className="h-10 w-10 text-emerald-400" />
              </div>
              <h2 className="text-2xl font-bold text-white">Produto ativado! 🎉</h2>
              <p className="text-zinc-300">Seu perfil digital está no ar</p>

              {/* Profile URL card */}
              <div className="glass rounded-2xl p-4 space-y-1">
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Link do seu perfil</p>
                <p className="font-mono text-neon-400 text-sm font-bold">airnext.com.br/u/{slug}</p>
              </div>

              {/* Inline preview */}
              <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-zinc-950 max-h-72 overflow-y-auto hide-scrollbar text-left">
                <div className="absolute top-0 inset-x-0 h-6 bg-zinc-800 flex items-center gap-1.5 px-3 z-10 shrink-0">
                  <div className="h-2 w-2 rounded-full bg-red-500/60"/><div className="h-2 w-2 rounded-full bg-orange-500/60"/><div className="h-2 w-2 rounded-full bg-emerald-500/60"/>
                  <span className="text-[9px] text-zinc-500 ml-1 truncate">airnext.com.br/u/{slug}</span>
                </div>
                <iframe src={`/u/${slug}`} className="w-full h-72 border-none mt-6 block" title="Pré-visualização" />
              </div>

              {/* Teste do chip */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-black"><Nfc className="h-5 w-5" /></div>
                  <div>
                    <p className="text-base font-semibold text-white">Agora, teste!</p>
                    <p className="text-sm text-zinc-300">Aproxime o celular do chip da placa. Seu perfil deve abrir na hora.</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-300"><QrCode className="h-3.5 w-3.5" />QR Code ativo</span>
                  <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${chipLinked ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/10 text-zinc-300'}`}><Nfc className="h-3.5 w-3.5" />{chipLinked ? 'Chip vinculado' : 'Chip pendente'}</span>
                </div>
                {chipMsg && (
                  <div className={`mt-3 rounded-xl p-3 text-sm flex gap-2 items-start border ${chipMsg.type === 'ok' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : chipMsg.type === 'warn' ? 'bg-orange-500/10 border-orange-500/20 text-orange-300' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                    {chipMsg.type === 'ok' ? <CheckCircle className="h-4 w-4 mt-0.5 shrink-0" /> : <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />}
                    <span>{chipMsg.text}</span>
                  </div>
                )}
                {!chipLinked && (
                  <button onClick={handleLinkChip} disabled={chipBusy} className={btnPrimary + ' mt-4'}>
                    {chipBusy ? <><Loader2 className="h-5 w-5 animate-spin" />Encoste a placa e aguarde...</> : <><Nfc className="h-5 w-5" />Vincular chip NFC desta placa</>}
                  </button>
                )}
              </div>

              {/* CTA principal: Editar Perfil */}
              <button onClick={() => nav(`/dashboard/perfil/${activated?.id || ''}?tab=visual`)} className={btnPrimary}>
                ✏️ Editar Perfil Agora
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button onClick={() => nav(`/dashboard/perfil/${activated?.id || ''}`)} className="min-h-[72px] py-3 rounded-2xl border border-white/10 font-semibold text-zinc-200 hover:bg-white/5 text-sm active:scale-[0.97] transition-all flex flex-col items-center gap-1">
                  <span className="text-base">👁️</span> Ver
                </button>
                <button onClick={() => {navigator.clipboard.writeText(`${window.location.origin}/u/${slug}`);}} className="min-h-[72px] py-3 rounded-2xl border border-white/10 font-semibold text-zinc-200 hover:bg-white/5 text-sm active:scale-[0.97] transition-all flex flex-col items-center gap-1">
                  <span className="text-base">🔗</span> Copiar
                </button>
                <button onClick={() => nav('/dashboard')} className="min-h-[72px] py-3 rounded-2xl border border-white/10 font-semibold text-zinc-200 hover:bg-white/5 text-sm active:scale-[0.97] transition-all flex flex-col items-center gap-1">
                  <span className="text-base">🏠</span> Home
                </button>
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
