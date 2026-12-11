import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Clock, FileText, Loader2, Lock, ShieldCheck, Trash2, UploadCloud, XCircle } from 'lucide-react';
import { Modal } from '../Modal';
import { VerifiedBadge } from '../VerifiedBadge';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../Toast';
import { useMyVerification } from '../../hooks/useVerification';
import {
  ACCOUNT_CATEGORIES, CATEGORY_LABEL, DOC_ACCEPT, DOC_MAX_FILES, DOC_MAX_MB, MESSAGE_MAX, UI_STATUS_LABEL,
  cancelVerification, deriveStatus, formatDocument, isValidDocument, maskDocument, removeVerificationDoc,
  submitVerification, uploadVerificationDoc,
  type DocumentType, type VerificationDoc, type VerificationRequest, type VerificationUiStatus,
} from '../../lib/verification';

const PILL: Record<VerificationUiStatus, string> = {
  none: 'bg-white/5 text-zinc-400 border-white/10',
  pending: 'bg-orange-500/10 text-orange-300 border-orange-500/25',
  approved: 'bg-[#4DB5FF]/10 text-[#7CC8FF] border-[#4DB5FF]/30',
  rejected: 'bg-red-500/10 text-red-300 border-red-500/25',
};
const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : '');
const fmtSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

const inputCls = 'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-base sm:text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-[#4DB5FF] focus:ring-2 focus:ring-[#4DB5FF]/25';
const labelCls = 'mb-1.5 block text-xs font-semibold text-zinc-500';

/**
 * Verificação da conta — “painel de cada conta” (editor do perfil).
 * Mostra o estado (Não solicitada / Em análise / Aprovada / Recusada) e abre o formulário de solicitação.
 * O selo só aparece no perfil público depois que um administrador aprovar.
 */
export default function VerificationCard({ product }: { product: any }) {
  const { user, loadProducts } = useAuth();
  const toast = useToast();
  const { latest, loading, error, reload } = useMyVerification(product?.id);
  const [open, setOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  const verified = product?.verified === true;
  const status = deriveStatus(verified, latest);
  const eligible = product?.status === 'ATIVO' && product?.productLine !== 'GOOGLE';

  // Aprovado enquanto a tela está aberta: puxa o perfil de novo para o selo aparecer na hora.
  const lastStatus = useRef(latest?.status);
  useEffect(() => {
    if (latest?.status === 'approved' && lastStatus.current !== 'approved' && !verified && user) void loadProducts(user.id);
    lastStatus.current = latest?.status;
  }, [latest?.status, verified, user, loadProducts]);

  const cancel = async () => {
    if (!latest) return;
    setBusy(true);
    const res = await cancelVerification(latest.id);
    setBusy(false);
    setConfirmCancel(false);
    if (res.ok) { toast.show('Solicitação cancelada.', 'success'); void reload(); } else toast.show(res.error || 'Não foi possível cancelar.', 'error');
  };

  return (
    <section className="glass rounded-2xl p-4 sm:p-5" aria-labelledby={`verif-${product?.id}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.07]">
          {status === 'approved' ? <VerifiedBadge size={24} /> : <ShieldCheck className="h-5 w-5 text-zinc-300" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={`verif-${product?.id}`} className="text-sm font-bold text-white">Verificação da conta</h3>
            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${PILL[status]}`}>{UI_STATUS_LABEL[status]}</span>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">
            {status === 'approved' && `O selo azul aparece no seu perfil público${product?.verifiedAt ? ` desde ${fmtDate(product.verifiedAt)}` : ''}.`}
            {status === 'pending' && `Enviada em ${fmtDate(latest?.created_at)}. Nossa equipe analisa os documentos e você será avisado aqui.`}
            {status === 'rejected' && 'Sua solicitação não foi aprovada desta vez. Veja o motivo abaixo e envie novamente quando quiser.'}
            {status === 'none' && 'Mostre que você é quem diz ser. O selo azul é concedido pela equipe AirNext após analisar seus documentos.'}
          </p>
        </div>
      </div>

      {error && <p className="mt-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}

      {status === 'rejected' && latest && (
        <div className="mt-3 rounded-xl border border-red-500/20 bg-red-500/[0.07] p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-red-300"><XCircle className="h-3.5 w-3.5" /> Motivo da recusa</p>
          <p className="mt-1 whitespace-pre-line text-sm text-zinc-300">{latest.decision_reason || 'Não foi possível confirmar sua identidade com os documentos enviados.'}</p>
        </div>
      )}

      {status === 'none' && latest?.status === 'revoked' && (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-orange-500/20 bg-orange-500/10 p-3 text-xs text-orange-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> O selo deste perfil foi removido pela equipe. Você pode solicitar a verificação novamente.
        </p>
      )}

      {status === 'pending' && latest && <RequestSummary r={latest} />}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(status === 'none' || status === 'rejected') && (
          eligible ? (
            <button type="button" onClick={() => setOpen(true)} disabled={loading}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4DB5FF] px-4 text-sm font-bold text-zinc-900 transition hover:bg-[#7CC8FF] active:scale-[0.98] disabled:opacity-50">
              <ShieldCheck className="h-4 w-4" /> {status === 'rejected' ? 'Solicitar novamente' : 'Solicitar verificação'}
            </button>
          ) : (
            <p className="text-xs text-zinc-500">Só perfis ativos podem solicitar verificação.</p>
          )
        )}
        {status === 'pending' && (confirmCancel ? (
          <>
            <span className="text-xs text-zinc-400">Cancelar esta solicitação?</span>
            <button type="button" onClick={cancel} disabled={busy} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-red-500/90 px-3.5 text-xs font-bold text-[#ffffff] hover:bg-red-500 disabled:opacity-50">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Sim, cancelar
            </button>
            <button type="button" onClick={() => setConfirmCancel(false)} className="min-h-[40px] rounded-xl px-3 text-xs font-semibold text-zinc-400 hover:text-white">Voltar</button>
          </>
        ) : (
          <button type="button" onClick={() => setConfirmCancel(true)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 px-3.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/5">
            <Clock className="h-3.5 w-3.5" /> Cancelar solicitação
          </button>
        ))}
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-zinc-600">
        <Lock className="mt-0.5 h-3 w-3 shrink-0" />
        Seus documentos ficam em armazenamento privado: só você e a equipe de verificação têm acesso. Nada é exibido no perfil público.
      </p>

      {open && <RequestForm product={product} onClose={() => setOpen(false)} onDone={() => { setOpen(false); void reload(); }} />}
    </section>
  );
}

/* ─── Resumo do que foi enviado (CPF/CNPJ mascarado) ─────── */
function RequestSummary({ r }: { r: VerificationRequest }) {
  return (
    <dl className="mt-3 grid gap-x-4 gap-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs sm:grid-cols-2">
      <div><dt className="text-zinc-500">Nome / razão social</dt><dd className="font-semibold text-zinc-200">{r.legal_name}</dd></div>
      <div><dt className="text-zinc-500">{r.document_type}</dt><dd className="font-mono font-semibold text-zinc-200">{maskDocument(r.document_type, r.document_number)}</dd></div>
      <div><dt className="text-zinc-500">Categoria</dt><dd className="font-semibold text-zinc-200">{CATEGORY_LABEL[r.account_category] || r.account_category}</dd></div>
      <div><dt className="text-zinc-500">Documentos</dt><dd className="font-semibold text-zinc-200">{r.documents.length} {r.documents.length === 1 ? 'arquivo' : 'arquivos'}</dd></div>
    </dl>
  );
}

/* ─── Formulário ─────────────────────────────────────────── */
function RequestForm({ product, onClose, onDone }: { product: any; onClose: () => void; onDone: () => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const d: Record<string, any> = product?.profileData || {};

  const initialDocType: DocumentType = product?.category === 'BUSINESS' ? 'CNPJ' : 'CPF';
  const [legalName, setLegalName] = useState<string>(() => (product?.category === 'BUSINESS' ? d.razaoSocial || d.nomeEmpresa : d.nome) || '');
  const [docType, setDocType] = useState<DocumentType>(initialDocType);
  const [docNumber, setDocNumber] = useState<string>(() => (initialDocType === 'CNPJ' && d.cnpj ? formatDocument('CNPJ', String(d.cnpj)) : ''));
  const [category, setCategory] = useState<string>(product?.category === 'BUSINESS' ? 'empresa' : '');
  const [website, setWebsite] = useState<string>(typeof d.site === 'string' ? d.site : '');
  const [socials, setSocials] = useState<string>(() => ['instagram', 'linkedin', 'tiktok', 'youtube'].filter(k => d[k]).map(k => `${k}: ${d[k]}`).join('\n'));
  const [message, setMessage] = useState('');
  const [docs, setDocs] = useState<VerificationDoc[]>([]);
  const [uploading, setUploading] = useState(false);
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef(false);
  const docsRef = useRef<VerificationDoc[]>([]);
  docsRef.current = docs;

  // Fechou sem enviar: apaga do armazenamento o que foi anexado (não deixa documento pessoal órfão).
  useEffect(() => () => {
    if (!sentRef.current) docsRef.current.forEach(x => { void removeVerificationDoc(x.path); });
  }, []);

  const docValid = useMemo(() => isValidDocument(docType, docNumber), [docType, docNumber]);
  const problems = {
    name: legalName.trim().length < 3 ? 'Informe o nome completo ou a razão social.' : '',
    doc: !docValid ? `${docType} inválido. Confira os números.` : '',
    category: !category ? 'Escolha a categoria da conta.' : '',
    online: (website.trim() + socials.trim()).length < 3 ? 'Informe um site ou pelo menos uma rede social.' : '',
    docs: docs.length < 1 ? 'Anexe ao menos um documento.' : '',
    consent: !consent ? 'É preciso confirmar a declaração.' : '',
  };
  const hasProblems = Object.values(problems).some(Boolean);
  const show = (k: keyof typeof problems) => (touched && problems[k] ? <p role="alert" className="mt-1.5 text-xs text-red-400">{problems[k]}</p> : null);

  const pick = async (files: FileList | null) => {
    if (!files || !user) return;
    setError('');
    const list = Array.from(files);
    const room = DOC_MAX_FILES - docs.length;
    if (list.length > room) setError(`Você pode anexar até ${DOC_MAX_FILES} arquivos.`);
    setUploading(true);
    const added: VerificationDoc[] = [];
    for (const f of list.slice(0, Math.max(0, room))) {
      const res = await uploadVerificationDoc(f, user.id, product.id);
      if (res.doc) added.push(res.doc); else { setError(res.error || 'Falha no envio do arquivo.'); break; }
    }
    if (added.length) setDocs(prev => [...prev, ...added]);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const removeDoc = async (x: VerificationDoc) => {
    setDocs(prev => prev.filter(p => p.path !== x.path));
    await removeVerificationDoc(x.path);
  };

  const submit = async () => {
    setTouched(true);
    if (uploading || sending) return;
    if (hasProblems) {
      const first = (Object.keys(problems) as (keyof typeof problems)[]).find(k => problems[k]);
      requestAnimationFrame(() => {
        const el = first ? document.getElementById(`vf-field-${first}`) : null;
        el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el?.querySelector<HTMLElement>('input,textarea,button')?.focus({ preventScroll: true });
      });
      return;
    }
    setSending(true); setError('');
    const res = await submitVerification({ productId: product.id, legalName, documentType: docType, documentNumber: docNumber, category, website, socials, message, documents: docs });
    setSending(false);
    if (!res.ok) { setError(res.error || 'Não foi possível enviar.'); return; }
    sentRef.current = true;
    toast.show('Solicitação enviada! Você será avisado após a análise.', 'success');
    onDone();
  };

  return (
    <Modal isOpen onClose={onClose} title="Solicitar verificação" className="dash-light">
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-zinc-400">
          Preencha os dados de quem está por trás deste perfil. A equipe AirNext confere os documentos e decide. Nenhuma conta recebe o selo automaticamente.
        </p>

        <div id="vf-field-name">
          <label className={labelCls} htmlFor="vf-name">Nome completo ou razão social</label>
          <input id="vf-name" className={inputCls} value={legalName} maxLength={160} onChange={e => setLegalName(e.target.value)} placeholder="Como consta no documento" autoComplete="name" aria-invalid={touched && !!problems.name} />
          {show('name')}
        </div>

        <div id="vf-field-doc">
          <label className={labelCls}>Documento de identificação</label>
          <div className="mb-2 inline-flex rounded-xl bg-white/5 p-1" role="radiogroup" aria-label="Tipo de documento">
            {(['CPF', 'CNPJ'] as DocumentType[]).map(t => (
              <button key={t} type="button" role="radio" aria-checked={docType === t}
                onClick={() => { setDocType(t); setDocNumber(formatDocument(t, docNumber)); }}
                className={`min-h-[36px] rounded-lg px-4 text-xs font-bold transition ${docType === t ? 'bg-[#4DB5FF] text-zinc-900' : 'text-zinc-400 hover:text-white'}`}>{t}</button>
            ))}
          </div>
          <input className={`${inputCls} font-mono`} inputMode="numeric" value={docNumber} onChange={e => setDocNumber(formatDocument(docType, e.target.value))}
            placeholder={docType === 'CPF' ? '000.000.000-00' : '00.000.000/0000-00'} aria-label={`Número do ${docType}`} autoComplete="off" />
          {show('doc')}
        </div>

        <div id="vf-field-category">
          <label className={labelCls}>Categoria da conta</label>
          <div className="grid grid-cols-2 gap-2">
            {ACCOUNT_CATEGORIES.map(c => (
              <button key={c.id} type="button" onClick={() => setCategory(c.id)} aria-pressed={category === c.id}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${category === c.id ? 'border-[#4DB5FF] bg-[#4DB5FF]/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/5'}`}>
                <span className="block text-sm font-semibold text-white">{c.label}</span>
                <span className="block text-[11px] leading-snug text-zinc-500">{c.hint}</span>
              </button>
            ))}
          </div>
          {show('category')}
        </div>

        <div id="vf-field-online" className="space-y-3">
          <div>
            <label className={labelCls} htmlFor="vf-site">Site</label>
            <input id="vf-site" className={inputCls} value={website} maxLength={200} onChange={e => setWebsite(e.target.value)} placeholder="https://seusite.com.br" inputMode="url" autoCapitalize="none" autoCorrect="off" />
          </div>
          <div>
            <label className={labelCls} htmlFor="vf-soc">Redes sociais</label>
            <textarea id="vf-soc" className={`${inputCls} min-h-[84px] resize-y`} value={socials} maxLength={600} onChange={e => setSocials(e.target.value)} placeholder={'instagram.com/seuperfil\nlinkedin.com/in/seuperfil'} />
          </div>
          {show('online')}
        </div>

        <div id="vf-field-docs">
          <label className={labelCls}>Documentos comprobatórios</label>
          <p className="mb-2 text-xs leading-relaxed text-zinc-500">
            Pessoa física: documento com foto (RG ou CNH). Empresa: cartão CNPJ ou contrato social. Profissionais: registro no conselho, se houver. PDF, JPG, PNG ou WebP, até {DOC_MAX_MB} MB cada (máx. {DOC_MAX_FILES}).
          </p>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading || docs.length >= DOC_MAX_FILES}
            className="flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed border-white/20 bg-white/[0.03] px-4 py-5 text-center transition hover:border-[#4DB5FF]/60 hover:bg-white/5 disabled:opacity-50">
            {uploading ? <Loader2 className="h-5 w-5 animate-spin text-[#7CC8FF]" /> : <UploadCloud className="h-5 w-5 text-[#7CC8FF]" />}
            <span className="text-sm font-semibold text-white">{uploading ? 'Enviando…' : 'Anexar documentos'}</span>
            <span className="text-[11px] text-zinc-500">Toque para escolher os arquivos</span>
          </button>
          <input ref={fileRef} type="file" multiple accept={DOC_ACCEPT} className="hidden" onChange={e => void pick(e.target.files)} />
          {docs.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {docs.map(x => (
                <li key={x.path} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                  <FileText className="h-4 w-4 shrink-0 text-zinc-400" />
                  <span className="min-w-0 flex-1 truncate text-xs text-zinc-200">{x.name}</span>
                  <span className="shrink-0 text-[11px] text-zinc-500">{fmtSize(x.size)}</span>
                  <button type="button" onClick={() => void removeDoc(x)} aria-label={`Remover ${x.name}`} className="shrink-0 rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/10 hover:text-red-300"><Trash2 className="h-3.5 w-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
          {show('docs')}
        </div>

        <div>
          <label className={labelCls} htmlFor="vf-msg">Mensagem para a equipe <span className="font-normal normal-case text-zinc-600">(opcional)</span></label>
          <textarea id="vf-msg" className={`${inputCls} min-h-[72px] resize-y`} value={message} maxLength={MESSAGE_MAX} onChange={e => setMessage(e.target.value)} placeholder="Algo que ajude a confirmar quem você é." />
          <p className="mt-1 text-right text-[11px] text-zinc-600">{message.length}/{MESSAGE_MAX}</p>
        </div>

        <label id="vf-field-consent" className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#4DB5FF]" />
          <span className="text-xs leading-relaxed text-zinc-400">
            Declaro que as informações são verdadeiras e autorizo a AirNext a tratar estes dados e documentos apenas para analisar a verificação, conforme a{' '}
            <Link to="/politica-de-privacidade" target="_blank" className="text-[#7CC8FF] underline-offset-2 hover:underline">Política de Privacidade</Link>.
          </span>
        </label>
        {show('consent')}

        {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

        <button type="button" onClick={submit} disabled={sending || uploading}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#4DB5FF] font-bold text-zinc-900 transition hover:bg-[#7CC8FF] active:scale-[0.99] disabled:opacity-50">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          {sending ? 'Enviando…' : 'Enviar para análise'}
        </button>
      </div>
    </Modal>
  );
}
