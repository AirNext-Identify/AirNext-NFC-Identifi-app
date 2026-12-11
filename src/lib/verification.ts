import { supabase } from './supabase';

/**
 * Verificação de contas (selo azul) — sql/34_verificacao_contas.sql.
 * O selo vive em products.verified e só muda pelas RPCs verification_* (admin). Nada aqui concede selo.
 */

/* ─── Tipos ─────────────────────────────────────────────── */
/** Estado mostrado ao cliente. */
export type VerificationUiStatus = 'none' | 'pending' | 'approved' | 'rejected';
export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'revoked';
export type DocumentType = 'CPF' | 'CNPJ';

export interface VerificationDoc { path: string; name: string; size: number; mime: string }

export interface VerificationRequest {
  id: string;
  product_id: string;
  user_id: string;
  status: RequestStatus;
  legal_name: string;
  document_type: DocumentType;
  document_number: string;
  account_category: string;
  website: string | null;
  social_links: string | null;
  message: string | null;
  documents: VerificationDoc[];
  decision_reason: string | null;
  decided_by_name: string | null;
  decided_at: string | null;
  created_at: string;
}

export type VerificationAction =
  | 'requested' | 'cancelled' | 'approved' | 'rejected' | 'granted_manual' | 'removed_manual' | 'removed_on_transfer';

export interface VerificationEvent {
  id: string;
  product_id: string;
  request_id: string | null;
  product_slug: string | null;
  profile_name: string | null;
  action: VerificationAction;
  actor_id: string | null;
  actor_name: string | null;
  actor_role: 'user' | 'admin' | 'system';
  reason: string | null;
  created_at: string;
}

/* ─── Rótulos ───────────────────────────────────────────── */
export const UI_STATUS_LABEL: Record<VerificationUiStatus, string> = {
  none: 'Não solicitada',
  pending: 'Em análise',
  approved: 'Aprovada',
  rejected: 'Recusada',
};

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  pending: 'Em análise',
  approved: 'Aprovada',
  rejected: 'Recusada',
  cancelled: 'Cancelada',
  revoked: 'Selo removido',
};

export const ACTION_LABEL: Record<VerificationAction, string> = {
  requested: 'Solicitação enviada',
  cancelled: 'Solicitação cancelada',
  approved: 'Solicitação aprovada',
  rejected: 'Solicitação recusada',
  granted_manual: 'Selo concedido manualmente',
  removed_manual: 'Selo removido manualmente',
  removed_on_transfer: 'Selo removido (troca de dono)',
};

export const ACCOUNT_CATEGORIES: { id: string; label: string; hint: string }[] = [
  { id: 'empresa', label: 'Empresa', hint: 'Negócio com CNPJ' },
  { id: 'profissional', label: 'Profissional autônomo', hint: 'Médico, advogado, designer, etc.' },
  { id: 'criador', label: 'Criador de conteúdo', hint: 'Influenciador, artista, streamer' },
  { id: 'marca', label: 'Marca', hint: 'Marca própria ou produto' },
  { id: 'organizacao', label: 'Organização', hint: 'ONG, associação, instituição' },
  { id: 'figura_publica', label: 'Figura pública', hint: 'Pessoa de interesse público' },
  { id: 'outro', label: 'Outro', hint: 'Explique na mensagem' },
];
export const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(ACCOUNT_CATEGORIES.map(c => [c.id, c.label]));

/* ─── Limites (iguais ao bucket e às RPCs) ──────────────── */
export const DOC_MAX_FILES = 5;
export const DOC_MAX_MB = 10;
export const DOC_MIMES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const DOC_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp';
export const MESSAGE_MAX = 1000;

/* ─── CPF / CNPJ ────────────────────────────────────────── */
export const onlyDigits = (v: string) => (v || '').replace(/\D/g, '');

export function isValidCpf(v: string): boolean {
  const d = onlyDigits(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number) => {
    let s = 0;
    for (let i = 0; i < len; i++) s += Number(d[i]) * (len + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

export function isValidCnpj(v: string): boolean {
  const d = onlyDigits(v);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const dv = (w: number[]) => {
    const s = w.reduce((a, x, i) => a + Number(d[i]) * x, 0);
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(w1) === Number(d[12]) && dv(w2) === Number(d[13]);
}

export const isValidDocument = (type: DocumentType, v: string) => (type === 'CPF' ? isValidCpf(v) : isValidCnpj(v));

/** Máscara enquanto digita. */
export function formatDocument(type: DocumentType, v: string): string {
  const d = onlyDigits(v).slice(0, type === 'CPF' ? 11 : 14);
  if (type === 'CPF') {
    return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2');
  }
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
}

/** Exibição com máscara a partir dos dígitos guardados. */
export const showDocument = (type: DocumentType, digits: string) => formatDocument(type, digits);

/** Para telas do cliente: esconde o miolo (***.123.456-**). */
export function maskDocument(type: DocumentType, digits: string): string {
  const f = formatDocument(type, digits);
  return type === 'CPF' ? f.replace(/^\d{3}\.(\d{3})\.(\d{3})-\d{2}$/, '•••.$1.$2-••') : f.replace(/^\d{2}\.(\d{3})\.(\d{3})\/\d{4}-\d{2}$/, '••.$1.$2/••••-••');
}

/* ─── Estado derivado ───────────────────────────────────── */
/**
 * Fonte de verdade do selo = products.verified. O último pedido só explica o resto:
 * pendente → Em análise; recusado → Recusada; qualquer outro caso → Não solicitada.
 */
export function deriveStatus(verified: boolean, latest?: VerificationRequest | null): VerificationUiStatus {
  if (verified) return 'approved';
  if (latest?.status === 'pending') return 'pending';
  if (latest?.status === 'rejected') return 'rejected';
  return 'none';
}

/* ─── Erros amigáveis ───────────────────────────────────── */
const ERR: Record<string, string> = {
  not_authenticated: 'Sua sessão expirou. Entre novamente.',
  product_not_found: 'Perfil não encontrado nesta conta.',
  product_not_active: 'Só perfis ativos podem ser verificados.',
  product_not_eligible: 'Este tipo de produto não tem perfil para verificar.',
  already_verified: 'Este perfil já é verificado.',
  already_pending: 'Já existe uma solicitação em análise para este perfil.',
  invalid_legal_name: 'Informe o nome completo ou a razão social (mínimo 3 letras).',
  invalid_document_type: 'Escolha CPF ou CNPJ.',
  invalid_document: 'CPF/CNPJ inválido. Confira os números.',
  invalid_category: 'Escolha a categoria da conta.',
  invalid_website: 'O endereço do site está longo demais.',
  invalid_socials: 'O texto das redes sociais está longo demais.',
  invalid_message: 'A mensagem passou do limite de caracteres.',
  missing_online_presence: 'Informe um site ou pelo menos uma rede social.',
  invalid_documents: 'Anexe de 1 a 5 documentos válidos (PDF, JPG, PNG ou WebP).',
  forbidden: 'Somente administradores podem fazer isso.',
  reason_required: 'Escreva uma justificativa (mínimo 5 caracteres).',
  reason_too_long: 'A justificativa passou de 600 caracteres.',
  request_not_found: 'Solicitação não encontrada.',
  not_pending: 'Esta solicitação já foi resolvida.',
  owner_changed: 'O produto mudou de dono. Peça uma nova solicitação.',
};

export function friendlyError(e: unknown): string {
  const msg = String((e as any)?.message ?? e ?? '');
  const key = Object.keys(ERR).find(k => msg.includes(k));
  if (key) return ERR[key];
  if (/function .*verification_|relation .*verification_|does not exist|schema cache/i.test(msg)) {
    return 'O recurso ainda não foi ativado no banco. Rode sql/34_verificacao_contas.sql no Supabase.';
  }
  if (/row-level security|violates row-level/i.test(msg)) return 'Sem permissão para enviar este arquivo.';
  return 'Não foi possível concluir. Tente novamente em instantes.';
}

/* ─── Arquivos ──────────────────────────────────────────── */
const BUCKET = 'verification-docs';

export function validateDocFile(file: File): string | null {
  const okType = DOC_MIMES.includes(file.type) || /\.(pdf|jpe?g|png|webp)$/i.test(file.name);
  if (!okType) return 'Formato não aceito. Use PDF, JPG, PNG ou WebP.';
  if (file.size > DOC_MAX_MB * 1024 * 1024) return `O arquivo passa de ${DOC_MAX_MB} MB.`;
  if (file.size === 0) return 'O arquivo está vazio.';
  return null;
}

const extOf = (f: File) => {
  const fromName = (f.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(fromName)) return fromName === 'jpeg' ? 'jpg' : fromName;
  return f.type === 'application/pdf' ? 'pdf' : f.type === 'image/png' ? 'png' : f.type === 'image/webp' ? 'webp' : 'jpg';
};
const mimeOf = (f: File, ext: string) =>
  DOC_MIMES.includes(f.type) ? f.type : ({ pdf: 'application/pdf', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' } as Record<string, string>)[ext];

/** Envia um documento ao bucket PRIVADO. O nome real nunca vira caminho (evita colisão e caracteres estranhos). */
export async function uploadVerificationDoc(file: File, userId: string, productId: string): Promise<{ doc?: VerificationDoc; error?: string }> {
  const invalid = validateDocFile(file);
  if (invalid) return { error: invalid };
  const ext = extOf(file);
  const mime = mimeOf(file, ext);
  const rand = Math.random().toString(36).slice(2, 8);
  const path = `${userId}/${productId}/${Date.now()}-${rand}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: mime, upsert: false, cacheControl: '0' });
  if (error) return { error: friendlyError(error) };
  return { doc: { path, name: file.name.slice(0, 120), size: file.size, mime } };
}

/** Remove um arquivo ainda não enviado em solicitação (o banco impede apagar o que já está em análise/aprovado). */
export async function removeVerificationDoc(path: string): Promise<void> {
  await supabase.storage.from(BUCKET).remove([path]);
}

/** Link temporário (2 min) para o admin abrir um documento. */
export async function signedDocUrl(path: string, seconds = 120): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, seconds);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

/* ─── Cliente ───────────────────────────────────────────── */
export interface SubmitInput {
  productId: string;
  legalName: string;
  documentType: DocumentType;
  documentNumber: string;
  category: string;
  website: string;
  socials: string;
  message: string;
  documents: VerificationDoc[];
}

export async function submitVerification(i: SubmitInput): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('verification_submit', {
    p_product_id: i.productId,
    p_legal_name: i.legalName.trim(),
    p_doc_type: i.documentType,
    p_doc_number: onlyDigits(i.documentNumber),
    p_category: i.category,
    p_website: i.website.trim(),
    p_socials: i.socials.trim(),
    p_message: i.message.trim(),
    p_documents: i.documents,
  });
  return error ? { ok: false, error: friendlyError(error) } : { ok: true };
}

export async function cancelVerification(requestId: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('verification_cancel', { p_request_id: requestId });
  return error ? { ok: false, error: friendlyError(error) } : { ok: true };
}

export async function fetchMyRequests(productId: string): Promise<{ items: VerificationRequest[]; error?: string }> {
  const { data, error } = await supabase
    .from('verification_requests')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) return { items: [], error: friendlyError(error) };
  return { items: (data ?? []) as VerificationRequest[] };
}

/* ─── Admin ─────────────────────────────────────────────── */
export async function decideVerification(requestId: string, approve: boolean, reason: string) {
  const { error } = await supabase.rpc('verification_decide', { p_request_id: requestId, p_approve: approve, p_reason: reason.trim() || null });
  return error ? { ok: false as const, error: friendlyError(error) } : { ok: true as const };
}

export async function setManualVerification(productId: string, verified: boolean, reason: string) {
  const { error } = await supabase.rpc('verification_set_manual', { p_product_id: productId, p_verified: verified, p_reason: reason.trim() || null });
  return error ? { ok: false as const, error: friendlyError(error) } : { ok: true as const };
}
