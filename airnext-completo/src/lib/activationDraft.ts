/**
 * Rascunho da ativação, guardado SÓ no navegador do cliente.
 *
 * Serve para quem recarregar a página ou voltar um passo não digitar tudo de
 * novo. Nada disso é gravado no produto: o produto só vira ATIVO no último
 * passo, em uma única operação (ver sql/29_ativacao_atomica.sql).
 *
 * Fica preso ao usuário logado e expira em 2 horas.
 */
const KEY = 'airnext:activation_draft';
const TTL_MS = 2 * 60 * 60 * 1000;

export interface ActivationDraft {
  userId: string;
  code: string;
  category: string;
  wizStep: number;
  slug: string;
  theme: string;
  form: Record<string, any>;
}

export function saveActivationDraft(draft: ActivationDraft): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...draft, t: Date.now() }));
  } catch {
    /* storage indisponível: só perde a retomada */
  }
}

export function loadActivationDraft(userId: string): ActivationDraft | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as ActivationDraft & { t: number };
    if (d.userId !== userId || !d.code || Date.now() - d.t > TTL_MS) {
      localStorage.removeItem(KEY);
      return null;
    }
    return d;
  } catch {
    return null;
  }
}

export function clearActivationDraft(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
