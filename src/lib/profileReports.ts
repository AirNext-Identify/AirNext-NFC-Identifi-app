import { supabase } from './supabase';

export type ReportReason =
  | 'golpe' | 'falso' | 'ofensivo' | 'adulto' | 'violencia'
  | 'menores' | 'spam' | 'direitos' | 'privacidade' | 'outro';

export type ReportStatus = 'pendente' | 'analise' | 'procedente' | 'improcedente';

export interface ReasonOption {
  id: ReportReason;
  label: string;
  hint: string;
  /** Texto de apoio do campo de descrição, específico do motivo. */
  placeholder: string;
  /** Frases rápidas que o visitante toca para montar a descrição. */
  quick: string[];
  /** Motivos que sobem a prioridade da análise no admin. */
  critical?: boolean;
}

export const REPORT_REASONS: ReasonOption[] = [
  { id: 'golpe', label: 'Golpe ou fraude', hint: 'Pedem dinheiro, Pix ou dados', critical: true,
    placeholder: 'Conte o que aconteceu: o que foi pedido, valores, links ou números usados.',
    quick: ['Pediram dinheiro ou Pix', 'Pediram dados pessoais', 'Prometem algo que não existe', 'Link suspeito'] },
  { id: 'falso', label: 'Perfil falso ou se passando por alguém', hint: 'Usa nome ou fotos de outra pessoa',
    placeholder: 'Quem está sendo imitado? Se puder, informe o perfil verdadeiro.',
    quick: ['Usa minha foto', 'Finge ser uma empresa', 'Finge ser outra pessoa'] },
  { id: 'menores', label: 'Risco para crianças ou adolescentes', hint: 'Conteúdo envolvendo menores', critical: true,
    placeholder: 'Descreva o que viu. Não precisa anexar nada, nossa equipe verifica o perfil.',
    quick: ['Imagem de menor exposta', 'Contato inadequado com menores'] },
  { id: 'violencia', label: 'Violência ou ameaça', hint: 'Ameaças, incentivo à violência', critical: true,
    placeholder: 'Descreva a ameaça ou o conteúdo violento.',
    quick: ['Ameaça direta', 'Incentivo à violência', 'Automutilação'] },
  { id: 'ofensivo', label: 'Ofensa, ódio ou assédio', hint: 'Discriminação, bullying, perseguição',
    placeholder: 'Qual conteúdo é ofensivo e a quem ele atinge?',
    quick: ['Discriminação', 'Assédio ou perseguição', 'Xingamentos'] },
  { id: 'adulto', label: 'Conteúdo adulto ou impróprio', hint: 'Nudez ou material sexual',
    placeholder: 'Em que parte do perfil está o conteúdo?',
    quick: ['Nudez', 'Conteúdo sexual explícito'] },
  { id: 'spam', label: 'Spam ou propaganda enganosa', hint: 'Links repetidos, promessas falsas',
    placeholder: 'Qual é o link ou a oferta enganosa?',
    quick: ['Links repetidos', 'Oferta falsa', 'Mensagens em massa'] },
  { id: 'direitos', label: 'Uso indevido de marca ou direitos autorais', hint: 'Copiaram minha marca ou conteúdo',
    placeholder: 'O que foi copiado e onde está o original?',
    quick: ['Copiaram minha marca', 'Copiaram minhas fotos ou textos'] },
  { id: 'privacidade', label: 'Dados pessoais expostos', hint: 'Telefone, endereço ou documentos meus',
    placeholder: 'Qual informação sua aparece sem autorização?',
    quick: ['Meu telefone', 'Meu endereço', 'Meus documentos'] },
  { id: 'outro', label: 'Outro motivo', hint: 'Explique com suas palavras',
    placeholder: 'Explique o motivo da denúncia com o máximo de detalhes que puder.',
    quick: [] },
];

export const REASON_BY_ID = Object.fromEntries(REPORT_REASONS.map(r => [r.id, r])) as Record<ReportReason, ReasonOption>;

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  pendente: 'Pendente',
  analise: 'Em análise',
  procedente: 'Procedente',
  improcedente: 'Improcedente',
};

export const REPORT_DETAILS_MAX = 600;
/** Em “Outro motivo” a descrição é obrigatória (mínimo de caracteres). */
export const REPORT_OTHER_MIN = 15;

export interface ProfileReport {
  id: string;
  product_id: string;
  slug: string | null;
  profile_name: string | null;
  category: string | null;
  reason: ReportReason;
  details: string | null;
  page_url: string | null;
  device: string | null;
  status: ReportStatus;
  seen: boolean;
  admin_notes: string | null;
  created_at: string;
  reviewed_at: string | null;
}

const KEY = (productId: string) => `airnext_reported_${productId}`;
const COOLDOWN_MS = 24 * 60 * 60 * 1000;

export type SubmitResult = 'ok' | 'duplicate' | 'error';

/**
 * Registra a denúncia no painel (sempre entra como “pendente”). Devolve 'error' de verdade quando o envio falha,
 * para a tela nunca mostrar “enviado” sem ter enviado. Um mesmo aparelho só denuncia o mesmo perfil 1x a cada 24 h.
 */
export async function submitProfileReport(input: {
  productId: string; slug?: string | null; profileName?: string | null; category?: string | null;
  reason: ReportReason; details?: string;
}): Promise<SubmitResult> {
  if (!input.productId) return 'error';
  try {
    const last = Number(localStorage.getItem(KEY(input.productId)) || 0);
    if (last && Date.now() - last < COOLDOWN_MS) return 'duplicate';
  } catch { /* sem armazenamento: segue */ }

  const device = /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
  const { error } = await supabase.from('profile_reports').insert({
    product_id: input.productId,
    slug: input.slug?.slice(0, 120) || null,
    profile_name: input.profileName?.trim().slice(0, 120) || null,
    category: input.category?.slice(0, 40) || null,
    reason: input.reason,
    details: input.details?.trim().slice(0, REPORT_DETAILS_MAX) || null,
    // Só o caminho do perfil: nada de parâmetros de consulta.
    page_url: `${window.location.origin}${window.location.pathname}`.slice(0, 300),
    device,
  });
  if (error) {
    console.warn('Denúncia não registrada:', error.message);
    return 'error';
  }
  try { localStorage.setItem(KEY(input.productId), String(Date.now())); } catch { /* ignora */ }
  return 'ok';
}
