import { supabase } from './supabase';
import { PRO_PRICE_CENTS, PRO_WHATSAPP } from './freeBio';

/** Pro POR PERFIL: pedido → aprovação do admin → validade → renovação (ver sql/07_pro_por_perfil.sql). */
export interface ProPlan {
  productId: string;
  isPro: boolean;
  /** Pro antigo, sem assinatura (cortesia): sem vencimento. */
  legacy: boolean;
  startedAt: string | null;
  expiresAt: string | null;
  daysLeft: number | null;
  expired: boolean;
  expiringSoon: boolean;
  hasPending: boolean;
}

export type ProRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export interface ProRequest {
  id: string;
  product_id: string;
  user_id: string;
  kind: 'new' | 'renewal';
  months: number;
  profile_label: string | null;
  product_slug: string | null;
  contact_name: string | null;
  contact_whatsapp: string | null;
  note: string | null;
  status: ProRequestStatus;
  admin_note: string | null;
  decided_at: string | null;
  user_seen_at: string | null;
  granted_months: number | null;
  granted_until: string | null;
  created_at: string;
}

export const REQUEST_STATUS_LABEL: Record<ProRequestStatus, string> = {
  pending: 'Aguardando confirmação', approved: 'Aprovado', rejected: 'Não aprovado', cancelled: 'Cancelado',
};

export const proCode = (id: string) => id.replace(/-/g, '').slice(0, 6).toUpperCase();
export const proTotalLabel = (months: number) => `R$ ${((PRO_PRICE_CENTS * months) / 100).toFixed(2).replace('.', ',')}`;
export const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—');

export function friendlyProError(e: { message?: string } | null | undefined): string {
  const m = e?.message || '';
  if (/function .*(create_pro_request|decide_pro_request|pro_sync_mine)|profile_plan|pro_requests/i.test(m) && /does not exist|schema cache|not find/i.test(m)) return 'Recurso ainda não ativado no banco (rode sql/07_pro_por_perfil.sql).';
  if (/aguardando confirma/i.test(m)) return 'Já existe um pedido aguardando confirmação para este perfil.';
  if (/Sem permiss|42501|row-level/i.test(m)) return 'Sem permissão para esta ação.';
  return m || 'Não foi possível concluir. Tente de novo.';
}

export async function fetchProPlans(): Promise<{ plans: Record<string, ProPlan>; missing: boolean }> {
  const { data, error } = await supabase.from('profile_plan').select('*');
  if (error) return { plans: {}, missing: /profile_plan|schema cache|does not exist/i.test(error.message || '') };
  const plans: Record<string, ProPlan> = {};
  for (const r of (data ?? []) as any[]) {
    plans[r.product_id] = {
      productId: r.product_id, isPro: !!r.is_pro, legacy: !!r.legacy, startedAt: r.started_at ?? null, expiresAt: r.expires_at ?? null,
      daysLeft: r.days_left ?? null, expired: !!r.expired, expiringSoon: !!r.expiring_soon, hasPending: !!r.has_pending,
    };
  }
  return { plans, missing: false };
}

export async function fetchMyProRequests(): Promise<ProRequest[]> {
  const { data } = await supabase.from('pro_requests').select('*').order('created_at', { ascending: false }).limit(200);
  return (data ?? []) as ProRequest[];
}

export async function syncMyPro(): Promise<void> {
  try { await supabase.rpc('pro_sync_mine'); } catch { /* banco ainda sem a migração: segue sem sincronizar */ }
}

export async function createProRequest(i: { productId: string; months: number; label: string; name: string; whatsapp: string; note: string }): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const { data, error } = await supabase.rpc('create_pro_request', {
    p_product_id: i.productId, p_months: i.months, p_label: i.label, p_name: i.name.trim(), p_whatsapp: i.whatsapp.trim(), p_note: i.note.trim(),
  });
  return error ? { ok: false, error: friendlyProError(error) } : { ok: true, id: String(data) };
}

export async function cancelProRequest(id: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('cancel_pro_request', { p_request_id: id });
  return error ? { ok: false, error: friendlyProError(error) } : { ok: true };
}

export async function markProNotificationsSeen(): Promise<void> {
  try { await supabase.rpc('mark_pro_notifications_seen'); } catch { /* ignora */ }
}

/** Mensagem do pedido para o WhatsApp da AirNext (identifica o perfil e o código do pedido). */
export function proRequestWhatsappUrl(r: { id: string; label: string; slug?: string | null; months: number; kind: 'new' | 'renewal'; name?: string; email?: string }): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const text = [
    `Olá! Pedido AirNext Pro #${proCode(r.id)} (${r.kind === 'renewal' ? 'renovação' : 'novo'})`,
    `Perfil: ${r.label}`,
    r.slug ? `Link: ${origin}/u/${r.slug}` : '',
    `Período: ${r.months} ${r.months === 1 ? 'mês' : 'meses'} · ${proTotalLabel(r.months)}`,
    r.name ? `Nome: ${r.name}` : '',
    r.email ? `E-mail da conta: ${r.email}` : '',
  ].filter(Boolean).join('\n');
  return `https://wa.me/${PRO_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

/* ─── Admin ─── */
export async function decideProRequest(id: string, approve: boolean, note: string, expiresAt?: string | null) {
  const { error } = await supabase.rpc('decide_pro_request', {
    p_request_id: id, p_approve: approve, p_admin_note: note.trim() || null,
    ...(approve && expiresAt ? { p_expires_at: expiresAt } : {}),
  });
  return error ? { ok: false as const, error: friendlyProError(error) } : { ok: true as const };
}
export async function adminSetProExpiry(productId: string, expiresAt: string) {
  const { error } = await supabase.rpc('admin_set_pro_expiry', { p_product_id: productId, p_expires_at: expiresAt });
  return error ? { ok: false as const, error: friendlyProError(error) } : { ok: true as const };
}
export async function fetchAllProRequests(): Promise<{ rows: ProRequest[]; error: string | null }> {
  const { data, error } = await supabase.from('pro_requests').select('*').order('created_at', { ascending: false }).limit(500);
  return { rows: (data ?? []) as ProRequest[], error: error ? friendlyProError(error) : null };
}
export interface ProSubRow { product_id: string; user_id: string; started_at: string; expires_at: string }
export async function fetchAllProSubs(): Promise<{ rows: ProSubRow[]; error: string | null }> {
  const { data, error } = await supabase.from('pro_subscriptions').select('product_id, user_id, started_at, expires_at').order('expires_at', { ascending: true }).limit(1000);
  return { rows: (data ?? []) as ProSubRow[], error: error ? friendlyProError(error) : null };
}


/** Papel gravado no token de login (a regra de acesso do banco lê app_metadata.role = 'ADMIN'). */
export async function fetchJwtRole(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    const tok = data.session?.access_token;
    if (!tok) return null;
    const b64 = tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(decodeURIComponent(escape(atob(b64))));
    return json?.app_metadata?.role ?? null;
  } catch { return null; }
}

export interface ProProduct { id: string; slug: string | null; code: string | null; user_id: string | null; label: string; lote_name: string | null; phone: string | null }
const prodLabel = (p: any): string => {
  const d = (p?.profile_data && typeof p.profile_data === 'object') ? p.profile_data : {};
  return String(d.nomeEmpresa || d.nome || p?.slug || p?.code || 'Perfil');
};
const prodPhone = (p: any): string | null => { const d = (p?.profile_data && typeof p.profile_data === 'object') ? p.profile_data : {}; const v = d.whatsapp || d.telefone || d.ligar; return v ? String(v) : null; };
const toProProduct = (p: any): ProProduct => ({ id: p.id, slug: p.slug ?? null, code: p.code ?? null, user_id: p.user_id ?? null, label: prodLabel(p), lote_name: p.lote_name ?? null, phone: prodPhone(p) });

/** Busca perfis ativos por link, código, nome ou e-mail (para ativar o Pro na mão). */
export async function searchProProducts(q: string): Promise<ProProduct[]> {
  const t = q.trim().replace(/[,()%*]/g, ' ').trim();
  if (t.length < 2) return [];
  const { data } = await supabase.from('products')
    .select('id, slug, code, user_id, lote_name, profile_data')
    .eq('status', 'ATIVO')
    .or(`slug.ilike.%${t}%,code.ilike.%${t}%,profile_data->>nome.ilike.%${t}%,profile_data->>nomeEmpresa.ilike.%${t}%,profile_data->>email.ilike.%${t}%`)
    .limit(12);
  return ((data ?? []) as any[]).map(toProProduct);
}

export async function fetchProductsByIds(ids: string[]): Promise<Record<string, ProProduct>> {
  if (!ids.length) return {};
  const { data } = await supabase.from('products').select('id, slug, code, user_id, lote_name, profile_data').in('id', ids);
  const m: Record<string, ProProduct> = {};
  for (const p of (data ?? []) as any[]) m[p.id] = toProProduct(p);
  return m;
}


/** Ativação manual (sem pedido): grava a validade, cria o registro aprovado e avisa o cliente no painel. */
export async function adminActivateProManual(productId: string, expiresAt: string, label: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const { data, error } = await supabase.rpc('admin_activate_pro_manual', { p_product_id: productId, p_expires_at: expiresAt, p_label: label, p_name: label, p_note: null });
  return error ? { ok: false, error: friendlyProError(error) } : { ok: true, id: String(data) };
}
/** Faz o aviso de Pro ativado aparecer (e tocar) de novo no painel do cliente. */
export async function adminResendProNotice(requestId: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc('admin_resend_pro_notice', { p_request_id: requestId });
  return error ? { ok: false, error: friendlyProError(error) } : { ok: true };
}
/** Mensagem do comprovante para o WhatsApp do cliente. */
export function proReceiptWhatsappUrl(r: { id: string; label: string; months?: number | null; name?: string | null; whatsapp?: string | null; expiresAt: string }): string | null {
  const d = (r.whatsapp || '').replace(/\D/g, '');
  if (d.length < 10) return null;
  const text = [
    `Olá${r.name ? `, ${r.name}` : ''}! Seu AirNext Pro está ativo ✅`,
    `Perfil: ${r.label}`,
    r.months ? `Período: ${r.months} ${r.months === 1 ? 'mês' : 'meses'} · ${proTotalLabel(r.months)}` : '',
    `Válido até: ${fmtDate(r.expiresAt)}`,
    `Comprovante #${proCode(r.id)} disponível no seu painel AirNext.`,
  ].filter(Boolean).join('\n');
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}?text=${encodeURIComponent(text)}`;
}
/** Comprovante a partir do pedido aprovado (usado no painel do cliente). */
export function openReceiptForRequest(r: ProRequest, fallbackExpiresAt?: string | null): void {
  const until = r.granted_until || fallbackExpiresAt;
  if (r.status !== 'approved' || !until) return;
  openProReceipt({ id: r.id, label: r.profile_label || 'Perfil', slug: r.product_slug, months: r.granted_months || r.months, name: r.contact_name, whatsapp: r.contact_whatsapp, startedAt: r.decided_at, expiresAt: until, kind: r.kind });
}


/** Todos os perfis marcados como Pro (inclui o Pro antigo, sem assinatura/vencimento). */
export async function fetchLinkBioProProducts(): Promise<ProProduct[]> {
  const { data } = await supabase.from('products').select('id, slug, code, user_id, lote_name, profile_data').eq('lote_name', 'LINK_BIO_PRO').limit(1000);
  return ((data ?? []) as any[]).map(toProProduct);
}

/** Cobrança de renovação para o WhatsApp do cliente (vencendo ou vencido). */
export function proRenewalWhatsappUrl(r: { label: string; name?: string | null; whatsapp?: string | null; expiresAt: string }): string | null {
  const d = (r.whatsapp || '').replace(/\D/g, '');
  if (d.length < 10) return null;
  const days = Math.ceil((new Date(r.expiresAt).getTime() - Date.now()) / 86400000);
  const quando = days > 0 ? `vence em ${fmtDate(r.expiresAt)} (${days} ${days === 1 ? 'dia' : 'dias'})` : `venceu em ${fmtDate(r.expiresAt)}`;
  const text = [
    `Olá${r.name ? `, ${r.name}` : ''}! O AirNext Pro do perfil ${r.label} ${quando}.`,
    'Para renovar é só responder aqui com o período:',
    `• 1 mês: ${proTotalLabel(1)}`, `• 3 meses: ${proTotalLabel(3)}`, `• 6 meses: ${proTotalLabel(6)}`, `• 12 meses: ${proTotalLabel(12)}`,
  ].join('\n');
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}?text=${encodeURIComponent(text)}`;
}

/** Soma `months` meses a partir de `from` (ISO yyyy-mm-dd ou Date) e devolve yyyy-mm-dd. */
export function addMonthsISO(from: Date | string, months: number): string {
  const d = new Date(from); d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

/** Comprovante do Pro (abre em nova aba pronto para imprimir / salvar em PDF). */
export function openProReceipt(r: { id: string; label: string; slug?: string | null; months?: number | null; name?: string | null; whatsapp?: string | null; startedAt?: string | null; expiresAt: string; kind?: 'new' | 'renewal' | 'manual' }): void {
  const esc = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const start = new Date(r.startedAt || Date.now()).getTime();
  const end = new Date(r.expiresAt).getTime();
  const daysLeft = Math.max(0, Math.ceil((end - Date.now()) / 86400000));
  const pct = end > start ? Math.max(3, Math.min(100, ((end - Date.now()) / (end - start)) * 100)) : 100;
  const tipo = r.kind === 'renewal' ? 'Renovação' : r.kind === 'manual' ? 'Ativação manual' : 'Novo Pro';
  const cell = (k: string, v: string) => `<div class="cell"><span>${k}</span><b>${esc(v)}</b></div>`;
  const cells = [
    r.name ? cell('Cliente', r.name) : '',
    r.whatsapp ? cell('WhatsApp', r.whatsapp) : '',
    cell('Tipo', tipo),
    r.months ? cell('Período', `${r.months} ${r.months === 1 ? 'mês' : 'meses'}`) : '',
    r.slug ? cell('Link do perfil', `${origin.replace(/^https?:\/\//, '')}/u/${r.slug}`) : '',
    cell('Pedido', `#${proCode(r.id)}`),
  ].join('');
  const build = (standalone: boolean) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Comprovante AirNext Pro #${proCode(r.id)}</title>
<style>
*{box-sizing:border-box}@page{size:A4;margin:12mm}
body{margin:0;background:#eef2f7;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.wrap{max-width:640px;margin:28px auto;padding:0 16px}
.sheet{background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 24px 60px -24px rgba(15,23,42,.35),0 0 0 1px rgba(15,23,42,.06);position:relative}
.top{background:radial-gradient(120% 140% at 0% 0%,#1d4ed8 0%,#0b1220 55%,#05070d 100%);color:#fff;padding:26px 28px 56px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
.brand{font-size:24px;font-weight:800;letter-spacing:-.03em}.brand i{font-style:normal;color:#4DB5FF}
.tag{margin-top:6px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#9fb4d6}
.meta{text-align:right;font-size:12px;color:#b8c7e3;line-height:1.6}.meta b{display:block;color:#fff;font-size:15px;letter-spacing:.02em}
.badge{position:relative;margin:-32px auto 0;width:max-content;display:flex;align-items:center;gap:10px;background:#fff;border-radius:999px;padding:10px 20px 10px 12px;box-shadow:0 10px 30px -10px rgba(16,185,129,.55),0 0 0 1px rgba(16,185,129,.25)}
.badge svg{width:30px;height:30px;flex:none}.badge span{font-size:13px;font-weight:800;letter-spacing:.08em;color:#047857}
.body{padding:22px 28px 8px}
.hero{text-align:center;padding:8px 0 4px}
.hero small{font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:.12em}
.hero h1{margin:6px 0 2px;font-size:28px;line-height:1.15;letter-spacing:-.02em}
.hero p{margin:0;font-size:13px;color:#64748b;word-break:break-all}
.valid{margin:20px 0 6px;border-radius:18px;padding:18px 20px;background:linear-gradient(135deg,#eff8ff,#f5f3ff);border:1px solid #dbeafe}
.valid .row{display:flex;justify-content:space-between;align-items:flex-end;gap:12px}
.valid small{display:block;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.1em;margin-bottom:4px}
.valid strong{font-size:26px;letter-spacing:-.02em;color:#0b3b8c}.valid .d{font-size:13px;color:#334155;text-align:right}.valid .d b{display:block;font-size:22px;color:#0f172a}
.bar{margin-top:14px;height:8px;border-radius:99px;background:#dbe5f3;overflow:hidden}.bar div{height:100%;border-radius:99px;background:linear-gradient(90deg,#4DB5FF,#2563eb)}
.start{margin-top:8px;display:flex;justify-content:space-between;font-size:11px;color:#64748b}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}
.cell{border:1px solid #e5eaf2;border-radius:14px;padding:11px 14px;background:#fbfcfe}
.cell span{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.1em;color:#94a3b8;margin-bottom:3px}.cell b{font-size:14px;word-break:break-word}
.total{display:${r.months ? 'flex' : 'none'};justify-content:space-between;align-items:center;margin:6px 0 4px;padding:16px 20px;border-radius:16px;background:#0b1220;color:#fff}
.total span{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#9fb4d6}.total b{font-size:24px;letter-spacing:-.02em}
.foot{margin-top:18px;padding:16px 28px 22px;border-top:1px dashed #cbd5e1;text-align:center;font-size:11.5px;color:#64748b;line-height:1.7}
.foot b{color:#0f172a}
.actions{display:flex;gap:10px;justify-content:center;margin:18px 0 28px}
button{font:inherit;font-weight:700;font-size:14px;border:0;border-radius:12px;padding:13px 22px;cursor:pointer}
.p{background:#0b1220;color:#fff}.s{background:#fff;color:#0f172a;box-shadow:0 0 0 1px #cbd5e1}
@media(max-width:520px){.grid{grid-template-columns:1fr}.top{padding:22px 20px 52px}.body{padding:20px}.hero h1{font-size:24px}}
@media print{body{background:#fff}.wrap{margin:0;max-width:none;padding:0}.sheet{box-shadow:none;border-radius:0}.actions{display:none}}
</style></head><body><div class="wrap"><div class="sheet">
<div class="top"><div><div class="brand">Air<i>Next</i> <span style="color:#4DB5FF">Pro</span></div><div class="tag">Comprovante de ativação</div></div>
<div class="meta">Emitido em<b>${esc(new Date().toLocaleDateString('pt-BR'))}</b>${esc(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))}</div></div>
<div class="badge"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#10b981"/><path d="M9 16.5l4.5 4.5L23 11.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span>PRO ATIVO</span></div>
<div class="body">
<div class="hero"><small>Perfil</small><h1>${esc(r.label)}</h1>${r.slug ? `<p>${esc(origin)}/u/${esc(r.slug)}</p>` : ''}</div>
<div class="valid"><div class="row"><div><small>Válido até</small><strong>${esc(fmtDate(r.expiresAt))}</strong></div><div class="d"><b>${daysLeft}</b>${daysLeft === 1 ? 'dia restante' : 'dias restantes'}</div></div>
<div class="bar"><div style="width:${pct.toFixed(0)}%"></div></div><div class="start"><span>Início ${esc(fmtDate(r.startedAt || new Date().toISOString()))}</span><span>Vencimento ${esc(fmtDate(r.expiresAt))}</span></div></div>
<div class="grid">${cells}</div>
<div class="total"><span>Valor do período</span><b>${r.months ? esc(proTotalLabel(r.months)) : ''}</b></div>
</div>
<div class="foot"><b>Obrigado por usar a AirNext!</b><br>Guarde este comprovante. Dúvidas? Fale com a gente no WhatsApp <b>wa.me/${esc(PRO_WHATSAPP)}</b><br>Documento gerado automaticamente · Pedido #${proCode(r.id)}</div>
</div>
${standalone ? '<div class="actions"><button class="p" onclick="window.print()">Imprimir / Salvar em PDF</button><button class="s" onclick="window.close()">Fechar</button></div>' : ''}
</div></body></html>`;
  showReceiptOverlay(build(false), build(true), `Comprovante #${proCode(r.id)}`);
}

/** Mostra o comprovante DENTRO da tela (não depende de pop-up, que o navegador costuma bloquear). */
function showReceiptOverlay(embeddedHtml: string, standaloneHtml: string, title: string): void {
  if (typeof document === 'undefined') return;
  document.getElementById('airnext-receipt-overlay')?.remove();
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  const root = document.createElement('div');
  root.id = 'airnext-receipt-overlay';
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', title);
  root.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:rgba(2,6,23,.97);font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif';
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;justify-content:space-between;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));color:#fff';
  const ttl = document.createElement('b'); ttl.textContent = title; ttl.style.fontSize = '14px';
  const btns = document.createElement('div'); btns.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;order:3;width:100%';
  const frame = document.createElement('iframe');
  frame.title = title; frame.srcdoc = embeddedHtml;
  frame.style.cssText = 'flex:1;width:100%;border:0;background:#eef2f7';
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  function close() { document.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow; root.remove(); }
  const mk = (label: string, primary: boolean, fn: () => void) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = fn;
    b.style.cssText = `font:inherit;font-weight:700;font-size:13px;border:0;border-radius:10px;padding:10px 14px;cursor:pointer;${primary ? 'background:#4DB5FF;color:#04121f' : 'background:rgba(255,255,255,.16);color:#fff'}`;
    return b;
  };
  btns.append(
    mk('Imprimir / Salvar PDF', true, () => { try { frame.contentWindow?.focus(); frame.contentWindow?.print(); } catch { /* ignora */ } }),
    mk('Abrir em nova aba', false, () => { const url = URL.createObjectURL(new Blob([standaloneHtml], { type: 'text/html;charset=utf-8' })); window.open(url, '_blank'); window.setTimeout(() => URL.revokeObjectURL(url), 60000); }),
  );
  const x = mk('Fechar', false, close); x.style.order = '2';
  bar.append(ttl, x, btns); root.append(bar, frame); document.body.append(root);
  document.addEventListener('keydown', onKey);
}

/* ─── Detalhes e histórico (log) de um pedido, para o painel do cliente ─── */
export const fmtDateTime = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');

export interface ProOrderEvent { at: string | null; title: string; detail?: string; tone: 'info' | 'ok' | 'bad' | 'muted' | 'wait' }

/** Linha do tempo completa do pedido, montada com os registros que o banco guarda (criação, decisão, validade, visualização). */
export function buildProOrderLog(r: ProRequest): ProOrderEvent[] {
  const ev: ProOrderEvent[] = [];
  const kind = r.kind === 'renewal' ? 'Renovação' : 'Novo Pro';
  ev.push({ at: r.created_at, title: 'Pedido enviado', detail: `${kind} · ${r.months} ${r.months === 1 ? 'mês' : 'meses'} · ${proTotalLabel(r.months)}`, tone: 'info' });
  if (r.status === 'pending') {
    ev.push({ at: null, title: 'Aguardando confirmação da AirNext', detail: 'Assim que for confirmado você recebe um aviso com som aqui no painel.', tone: 'wait' });
  }
  if (r.status === 'approved') {
    ev.push({ at: r.decided_at, title: 'Pedido aprovado', detail: r.admin_note ? `Recado da AirNext: “${r.admin_note}”` : undefined, tone: 'ok' });
    if (r.granted_until) ev.push({ at: r.decided_at, title: 'Pro liberado no perfil', detail: `${r.granted_months || r.months} ${(r.granted_months || r.months) === 1 ? 'mês' : 'meses'} · válido até ${fmtDate(r.granted_until)}`, tone: 'ok' });
  }
  if (r.status === 'rejected') ev.push({ at: r.decided_at, title: 'Pedido não aprovado', detail: r.admin_note ? `Motivo: ${r.admin_note}` : 'Sem motivo informado. Fale com a AirNext para entender.', tone: 'bad' });
  if (r.status === 'cancelled') ev.push({ at: r.decided_at, title: 'Pedido cancelado', detail: 'Cancelado por você ou pela AirNext.', tone: 'muted' });
  if (r.user_seen_at && (r.status === 'approved' || r.status === 'rejected')) ev.push({ at: r.user_seen_at, title: 'Você visualizou o aviso', tone: 'muted' });
  return ev.sort((a, b) => (a.at === null ? 1 : b.at === null ? -1 : new Date(a.at).getTime() - new Date(b.at).getTime()));
}
