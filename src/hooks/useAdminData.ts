import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { GOOGLE_CODE_PREFIX, GOOGLE_URL_HELP, isValidGoogleReviewUrl, normalizeGoogleReviewUrl } from '@/lib/googleReview';
import {
  generateUUID,
  generateActivationCode,
  generateInternalCode,
  generateUnique,
  addYears,
  differenceInDays,
} from '@/lib/adminUtils';
import type {
  Customer,
  Product,
  Lot,
  Notification,
  Renewal,
  LogEntry,
  NFCProgrammingRecord,
  CustomerStatus,
  ProductStatus,
  Toast,
  Address,
} from '@/types/admin';

// =============================================================================
// useAdminData — hook REAL (Supabase) do painel administrativo AirNext.
//
// Mantém EXATAMENTE a mesma interface pública que o antigo hook de mock
// (useAdminStore), então todos os módulos do painel (Dashboard, Clientes,
// Produtos, Lotes, Programador NFC, Validade, Notificações, Analytics,
// Manual e Configurações) funcionam sem nenhuma alteração — só o "motor"
// por trás mudou de arrays em memória para o Supabase real.
//
// Tabelas usadas (ver supabase/admin_panel.sql):
//   - products            (já existia — ganhou colunas novas, aditivas)
//   - profiles            (já existia — nome/e-mail do cartão do cliente)
//   - lots                (novo)
//   - nfc_programming_records (novo)
//   - renewals            (novo)
//   - admin_logs          (novo)
//   - admin_notifications (novo)
//   - customer_profiles   (novo — CRM/cobrança por conta)
// =============================================================================

interface ProductRow {
  id: string;
  code: string | null;
  nfc_uuid: string | null;
  internal_code: string | null;
  user_id: string | null;
  status: string;
  category: string | null;
  slug: string | null;
  theme: string | null;
  visibility: string | null;
  lote_name: string | null;
  lot_id: string | null;
  product_type: string | null;
  activated_at: string | null;
  expires_at: string | null;
  created_at: string;
  programmed_at: string | null;
  programmed_by: string | null;
  programmed_by_name: string | null;
  chip_serial_number: string | null;
  /** 'GOOGLE' = plaquinha de avaliações (sem perfil). Definido no banco, pelo lote. */
  product_line?: string | null;
  redirect_url?: string | null;
  /** Produto principal ao qual este está vinculado (sql/29_vincular_produtos.sql). */
  linked_to?: string | null;
}

// Lê todas as linhas em páginas: o Supabase limita cada consulta (1000 por padrão).
async function fetchAll(page: (from: number, to: number) => PromiseLike<{ data: any; error: any }>) {
  const all: any[] = [];
  for (;;) {
    const { data, error } = await page(all.length, all.length + 999);
    if (error) return { data: null, error };
    if (!data?.length) return { data: all, error: null };
    all.push(...data);
  }
}

const PRODUCT_SELECT_LEGACY =
  'id, code, nfc_uuid, internal_code, user_id, status, category, slug, theme, visibility, lote_name, lot_id, product_type, activated_at, expires_at, created_at, programmed_at, programmed_by, programmed_by_name, chip_serial_number';
const PRODUCT_SELECT = `${PRODUCT_SELECT_LEGACY}, product_line, redirect_url`;
// Usado só nas cargas (reloadAll / refreshProducts), com fallback sem a coluna se a migração 29 ainda não rodou.
const PRODUCT_SELECT_LINK = `${PRODUCT_SELECT}, linked_to`;

// URL pública usada para montar os links gravados nos chips NFC e nos QR
// Codes. Ordem de prioridade:
//   1) app_settings.nfc_base_url — configurável em Configurações, no painel,
//      sem precisar mexer em código. É o que vale para os chips gravados a
//      partir de agora, mesmo se o domínio mudar no futuro.
//   2) VITE_PUBLIC_APP_URL (definida no .env) — usada apenas como valor
//      inicial/fallback antes da config carregar do banco.
//   3) window.location.origin, se não for localhost.
//   4) domínio de produção fixo, como último recurso.
function envOrFallbackUrl(): string {
  const envUrl = (import.meta as any).env?.VITE_PUBLIC_APP_URL;
  if (envUrl) return String(envUrl).replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location?.origin && !window.location.origin.includes('localhost')) {
    return window.location.origin;
  }
  return 'https://airnext.com.br';
}

/** DB (NAO_PROGRAMADO/DISPONIVEL/ATIVO/EXPIRADO/BLOQUEADO/CANCELADO) → rótulo da UI do painel. */
function mapDbStatusToUi(row: ProductRow, recentlyRenewed: boolean): ProductStatus {
  switch (row.status) {
    case 'NAO_PROGRAMADO':
      return 'Não programado';
    case 'DISPONIVEL':
      return 'Disponível para ativação';
    case 'BLOQUEADO':
      return 'Bloqueado';
    case 'CANCELADO':
      return 'Cancelado';
    case 'EXPIRADO':
      return 'Expirado';
    case 'ATIVO': {
      // AirNext Google: o QR é permanente, não há validade/renovação.
      if (row.product_line === 'GOOGLE') return 'Ativado';
      if (recentlyRenewed) return 'Renovado';
      if (!row.expires_at) return 'Ativado';
      const days = differenceInDays(new Date(row.expires_at), new Date());
      if (days <= 0) return 'Expirado';
      if (days <= 180) return 'Expirando';
      return 'Ativado';
    }
    default:
      return 'Não programado';
  }
}

function mapAdminProduct(row: ProductRow, renewedRecently: Set<string>, baseUrl: string): Product {
  const uuid = row.nfc_uuid || '';
  return {
    id: row.id,
    uuid,
    activationCode: row.code || '',
    type: (row.product_type as Product['type']) || undefined,
    customerId: row.user_id || undefined,
    status: mapDbStatusToUi(row, renewedRecently.has(row.id)),
    createdAt: row.created_at,
    internalCode: row.internal_code || '—',
    activatedAt: row.activated_at || undefined,
    expiresAt: row.expires_at || undefined,
    daysRemaining: row.expires_at ? differenceInDays(new Date(row.expires_at), new Date()) : undefined,
    lotId: row.lot_id || '',
    programmedAt: row.programmed_at || undefined,
    programmedBy: row.programmed_by_name || undefined,
    nfcUrl: uuid ? `${baseUrl}/n/${uuid}` : '',
    productLine: row.product_line === 'GOOGLE' ? 'GOOGLE' : 'STANDARD',
    redirectUrl: row.redirect_url || undefined,
    linkedTo: row.linked_to || undefined,
  };
}

function mapLot(row: any): Lot {
  return {
    id: row.id,
    code: row.code,
    description: row.description || undefined,
    quantity: row.quantity,
    usedQuantity: row.used_quantity,
    availableQuantity: row.available_quantity,
    supplier: row.supplier || undefined,
    createdAt: row.created_at,
    notes: row.notes || undefined,
    productLine: row.product_line === 'GOOGLE' ? 'GOOGLE' : 'STANDARD',
  };
}

function mapNfcRecord(row: any): NFCProgrammingRecord {
  return {
    id: row.id,
    productId: row.product_id,
    uuid: row.nfc_uuid,
    programmedAt: row.programmed_at,
    programmedBy: row.programmed_by_name || row.programmed_by || 'Admin',
    status: row.status,
    lotId: row.lot_id || undefined,
    chipSerialNumber: row.chip_serial_number || undefined,
    verified: row.verified,
  };
}

function mapRenewal(row: any): Renewal {
  return {
    id: row.id,
    productId: row.product_id,
    customerId: row.user_id || '',
    renewedAt: row.renewed_at,
    previousExpiresAt: row.previous_expires_at || undefined,
    newExpiresAt: row.new_expires_at,
    periodYears: row.period_years,
    amount: Number(row.amount) || 0,
  };
}

function mapLog(row: any): LogEntry {
  return {
    id: row.id,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id || '',
    performedBy: row.performed_by_name || 'Admin',
    performedAt: row.performed_at,
    details: row.details || '',
  };
}

function mapNotification(row: any): Notification {
  return {
    id: row.id,
    customerId: row.user_id || undefined,
    productId: row.product_id || undefined,
    title: row.title,
    message: row.message,
    channel: row.channel,
    sentAt: row.sent_at,
    openedAt: row.opened_at || undefined,
    resolvedAt: row.resolved_at || undefined,
    status: row.status,
    trigger: row.trigger || 'manual',
  };
}

const emptyAddress: Address = { street: '', city: '', state: '', zipCode: '', country: 'Brasil' };

export function useAdminData() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profileRows, setProfileRows] = useState<any[]>([]);
  const [customerProfileRows, setCustomerProfileRows] = useState<any[]>([]);
  // Contas cadastradas (auth.users) via RPC admin_list_users — inclui quem ainda não criou cartão.
  const [authUserRows, setAuthUserRows] = useState<any[]>([]);
  const [productRows, setProductRows] = useState<ProductRow[]>([]);
  const [lotRows, setLotRows] = useState<any[]>([]);
  const [nfcRows, setNfcRows] = useState<any[]>([]);
  const [renewalRows, setRenewalRows] = useState<any[]>([]);
  const [logRows, setLogRows] = useState<any[]>([]);
  const [notifRows, setNotifRows] = useState<any[]>([]);
  const [visitRows, setVisitRows] = useState<any[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  // URL base gravada nos chips/QR codes. Começa com o fallback (env/origin)
  // e é substituída pelo valor salvo em app_settings assim que carrega —
  // assim a tela nunca fica "em branco" enquanto o Supabase responde.
  const [appUrl, setAppUrl] = useState<string>(() => envOrFallbackUrl());

  // Sets de valores já usados, para nunca gerar UUID/código de ativação/
  // código interno/código de lote duplicado — populados a partir dos dados
  // reais carregados do Supabase (e não apenas de um seed local).
  const usedNfcUuids = useRef<Set<string>>(new Set());
  const usedActivationCodes = useRef<Set<string>>(new Set());
  const usedInternalCodes = useRef<Set<string>>(new Set());
  const usedLotCodes = useRef<Set<string>>(new Set());

  const addToast = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = generateUUID();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addLog = useCallback(
    async (action: LogEntry['action'], entityType: LogEntry['entityType'], entityId: string, details: string) => {
      const row = {
        action,
        entity_type: entityType,
        entity_id: entityId,
        performed_by: user?.id || null,
        performed_by_name: user?.name || 'Admin',
        performed_at: new Date().toISOString(),
        details,
      };
      // Otimista: aparece na tela imediatamente, sem esperar o round-trip.
      setLogRows((prev) => [{ ...row, id: `local-${generateUUID()}` }, ...prev].slice(0, 300));
      const { error } = await supabase.from('admin_logs').insert(row);
      if (error) console.error('Falha ao gravar log de auditoria:', error);
    },
    [user]
  );

  const reloadAll = useCallback(async () => {
    setLoading(true);
    const [profilesRes, custProfRes, productsRes, lotsRes, nfcRes, renewalsRes, logsRes, notifRes, settingsRes, visitsRes, authUsersRes] = await Promise.all([
      fetchAll((a, b) => supabase.from('profiles').select('user_id, name, email, created_at').order('user_id').range(a, b)),
      supabase.from('customer_profiles').select('*'),
      fetchAll((a, b) => supabase.from('products').select(PRODUCT_SELECT_LINK).order('created_at', { ascending: false }).order('id').range(a, b)),
      supabase.from('lots').select('*').order('created_at', { ascending: false }),
      supabase.from('nfc_programming_records').select('*').order('programmed_at', { ascending: false }).limit(500),
      supabase.from('renewals').select('*').order('renewed_at', { ascending: false }),
      supabase.from('admin_logs').select('*').order('performed_at', { ascending: false }).limit(300),
      supabase.from('admin_notifications').select('*').order('sent_at', { ascending: false }),
      supabase.from('app_settings').select('key, value').eq('key', 'nfc_base_url').maybeSingle(),
      supabase.from('visits').select('id, product_id, type, action, city, device, created_at').order('created_at', { ascending: false }).limit(5000),
      fetchAll((a, b) => supabase.rpc('admin_list_users').range(a, b)),
    ]);

    // Banco ainda sem a migração sql/10_airnext_google.sql (colunas product_line /
    // redirect_url ausentes): recarrega sem elas para não derrubar o painel inteiro.
    let productsData = productsRes.data as ProductRow[] | null;
    let productsError = productsRes.error;
    if (productsError) {
      // Sem a coluna linked_to (migração 29 não rodada): tenta sem ela antes de cair no legado.
      const noLink = await fetchAll((a, b) => supabase.from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false }).order('id').range(a, b));
      if (!noLink.error) {
        productsData = noLink.data as ProductRow[] | null;
        productsError = null;
      }
    }
    if (productsError) {
      const legacy = await fetchAll((a, b) => supabase.from('products').select(PRODUCT_SELECT_LEGACY).order('created_at', { ascending: false }).order('id').range(a, b));
      if (!legacy.error) {
        productsData = legacy.data as ProductRow[] | null;
        productsError = null;
      }
    }

    const loadErrors: string[] = [];
    if (profilesRes.error) { console.error('Falha ao carregar profiles:', profilesRes.error); loadErrors.push(`profiles: ${profilesRes.error.message}`); }
    if (custProfRes.error) { console.error('Falha ao carregar customer_profiles:', custProfRes.error); loadErrors.push(`customer_profiles: ${custProfRes.error.message}`); }
    if (productsError) { console.error('Falha ao carregar products:', productsError); loadErrors.push(`products: ${productsError.message}`); }
    if (lotsRes.error) { console.error('Falha ao carregar lots:', lotsRes.error); loadErrors.push(`lots: ${lotsRes.error.message}`); }
    if (nfcRes.error) { console.error('Falha ao carregar nfc_programming_records:', nfcRes.error); loadErrors.push(`nfc_programming_records: ${nfcRes.error.message}`); }
    if (renewalsRes.error) { console.error('Falha ao carregar renewals:', renewalsRes.error); loadErrors.push(`renewals: ${renewalsRes.error.message}`); }
    if (logsRes.error) { console.error('Falha ao carregar admin_logs:', logsRes.error); loadErrors.push(`admin_logs: ${logsRes.error.message}`); }
    if (notifRes.error) { console.error('Falha ao carregar admin_notifications:', notifRes.error); loadErrors.push(`admin_notifications: ${notifRes.error.message}`); }
    if (visitsRes.error) { console.error('Falha ao carregar visits:', visitsRes.error); loadErrors.push(`visits: ${visitsRes.error.message}`); }
    // app_settings é opcional: se a tabela ainda não existir (script SQL
    // delta não rodado), não trava o resto do painel — só mantém o fallback.
    if (settingsRes.error) {
      console.warn('Configuração de URL (app_settings) indisponível, usando fallback:', settingsRes.error.message);
    } else if (settingsRes.data?.value) {
      setAppUrl(String(settingsRes.data.value).replace(/\/$/, ''));
    }

    // admin_list_users vem de sql/21_admin_clientes_e_etiquetas.sql. Sem ela o painel
    // continua funcionando, mas só enxerga clientes que já têm cartão/CRM.
    if (authUsersRes.error) {
      console.warn('admin_list_users indisponível (rode sql/21_admin_clientes_e_etiquetas.sql):', authUsersRes.error.message);
      addToast('Lista completa de clientes indisponível: rode o script sql/21_admin_clientes_e_etiquetas.sql no Supabase.', 'error');
    }

    if (loadErrors.length > 0) {
      addToast(`Falha ao carregar dados do painel (${loadErrors.length} tabela(s)). Veja o console para detalhes.`, 'error');
    }

    const products = productsData || [];
    const lots = lotsRes.data || [];

    setProfileRows(profilesRes.data || []);
    setCustomerProfileRows(custProfRes.data || []);
    setAuthUserRows(authUsersRes.error ? [] : ((authUsersRes.data as any[]) || []));
    setProductRows(products);
    setLotRows(lots);
    setNfcRows(nfcRes.data || []);
    setRenewalRows(renewalsRes.data || []);
    setLogRows(logsRes.data || []);
    setNotifRows(notifRes.data || []);
    setVisitRows(visitsRes.data || []);

    usedNfcUuids.current = new Set(products.map((p) => p.nfc_uuid).filter(Boolean) as string[]);
    usedActivationCodes.current = new Set(products.map((p) => p.code).filter(Boolean) as string[]);
    usedInternalCodes.current = new Set(products.map((p) => p.internal_code).filter(Boolean) as string[]);
    usedLotCodes.current = new Set(lots.map((l: any) => (l.code || '').toUpperCase()));

    setLoading(false);
  }, [addToast]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  // ─── Produtos recentemente renovados (últimas 72h) — usados só para
  // exibir o rótulo "Renovado" em vez de "Ativado", sem nunca gravar esse
  // rótulo como status real no banco (o status real continua ATIVO, que é
  // o único valor que o resto do app — NfcRedirect, ativação, etc — entende).
  const renewedRecentlySet = useMemo(() => {
    const set = new Set<string>();
    const cutoff = Date.now() - 72 * 60 * 60 * 1000;
    for (const r of renewalRows) {
      if (new Date(r.renewed_at).getTime() >= cutoff) set.add(r.product_id);
    }
    return set;
  }, [renewalRows]);

  const products: Product[] = useMemo(
    () => productRows.map((row) => mapAdminProduct(row, renewedRecentlySet, appUrl)),
    [productRows, renewedRecentlySet, appUrl]
  );

  const lots: Lot[] = useMemo(() => lotRows.map(mapLot), [lotRows]);
  const nfcRecords: NFCProgrammingRecord[] = useMemo(() => nfcRows.map(mapNfcRecord), [nfcRows]);
  const renewals: Renewal[] = useMemo(() => renewalRows.map(mapRenewal), [renewalRows]);
  const logs: LogEntry[] = useMemo(() => logRows.map(mapLog), [logRows]);
  const notifications: Notification[] = useMemo(() => notifRows.map(mapNotification), [notifRows]);

  // ─── Visitas/acessos reais, já ligadas ao cliente dono do produto ───────
  // Usado pela aba "Acessos" em CustomerDetailView. Antes essa aba nunca
  // buscava dado nenhum (sempre mostrava "Sem registros"), mesmo havendo
  // acessos reais registrados na tabela `visits`.
  const visits = useMemo(() => {
    const ownerByProduct = new Map<string, string | undefined>();
    for (const p of productRows) ownerByProduct.set(p.id, p.user_id || undefined);
    return visitRows.map((v: any) => ({
      id: v.id,
      productId: v.product_id as string | undefined,
      customerId: v.product_id ? ownerByProduct.get(v.product_id) : undefined,
      type: v.type as 'nfc' | 'qr' | 'link' | undefined,
      action: v.action as string | undefined,
      city: v.city as string | undefined,
      device: v.device as string | undefined,
      createdAt: v.created_at as string,
    }));
  }, [visitRows, productRows]);

  // ─── Clientes: junta profiles (nome/e-mail do cartão) + customer_profiles
  // (CRM/cobrança) + agregados calculados a partir dos produtos já carregados.
  const customers: Customer[] = useMemo(() => {
    const byUser = new Map<string, any>();
    for (const p of profileRows) {
      if (!p.user_id || byUser.has(p.user_id)) continue;
      byUser.set(p.user_id, p);
    }
    const crmByUser = new Map<string, any>();
    for (const c of customerProfileRows) crmByUser.set(c.user_id, c);

    const productsByUser = new Map<string, ProductRow[]>();
    for (const p of productRows) {
      if (!p.user_id) continue;
      const arr = productsByUser.get(p.user_id) || [];
      arr.push(p);
      productsByUser.set(p.user_id, arr);
    }

    // Garante que todo usuário com CRM cadastrado apareça mesmo que ainda
    // não tenha nenhum produto/perfil público (ex.: cliente recém-criado).
    for (const userId of crmByUser.keys()) {
      if (!byUser.has(userId)) byUser.set(userId, { user_id: userId, name: '', email: crmByUser.get(userId)?.email || '', created_at: crmByUser.get(userId)?.created_at });
    }

    // Contas cadastradas (auth.users): entram mesmo sem cartão público nem CRM, e
    // completam nome/e-mail/telefone/data de cadastro de quem já está na lista.
    const authByUser = new Map<string, any>();
    for (const a of authUserRows) {
      if (!a.user_id) continue;
      authByUser.set(a.user_id, a);
      const existing = byUser.get(a.user_id);
      if (!existing) {
        byUser.set(a.user_id, { user_id: a.user_id, name: a.name || '', email: a.email || '', created_at: a.created_at });
      } else {
        byUser.set(a.user_id, {
          ...existing,
          name: existing.name || a.name || '',
          email: existing.email || a.email || '',
          created_at: a.created_at || existing.created_at,
        });
      }
    }

    const list: Customer[] = [];
    for (const [userId, profile] of byUser.entries()) {
      const crm = crmByUser.get(userId);
      const authInfo = authByUser.get(userId);
      const ownProducts = productsByUser.get(userId) || [];
      const activatedProducts = ownProducts.filter((p) => p.status === 'ATIVO');
      const firstActivationAt = activatedProducts
        .map((p) => p.activated_at)
        .filter(Boolean)
        .sort()[0];
      const upcomingExpiries = activatedProducts
        .map((p) => p.expires_at)
        .filter(Boolean)
        .sort();
      const nextRenewalDate = upcomingExpiries[0] || '';
      const daysRemaining = nextRenewalDate ? differenceInDays(new Date(nextRenewalDate), new Date()) : 0;
      const lastAccessAt =
        ownProducts
          .map((p) => p.activated_at || p.created_at)
          .filter(Boolean)
          .sort()
          .slice(-1)[0] || profile.created_at || '';

      list.push({
        id: userId,
        name: profile.name || crm?.company || 'Cliente sem nome',
        company: crm?.company || '',
        phone: crm?.phone || authInfo?.phone || '',
        email: profile.email || crm?.email || authInfo?.email || '',
        document: crm?.document || '',
        address: crm?.address && Object.keys(crm.address).length ? { ...emptyAddress, ...crm.address } : emptyAddress,
        plan: crm?.plan || 'Starter',
        planValue: Number(crm?.plan_value) || 0,
        registeredAt: profile.created_at || '',
        status: (crm?.status as CustomerStatus) || 'Ativo',
        productCount: ownProducts.length,
        firstActivationAt: firstActivationAt || undefined,
        nextRenewalDate,
        daysRemaining,
        lastAccessAt,
        avatarUrl: undefined,
        internalNotes: crm?.internal_notes || '',
      });
    }

    return list.sort((a, b) => (b.registeredAt || '').localeCompare(a.registeredAt || ''));
  }, [profileRows, customerProfileRows, authUserRows, productRows]);

  // ─── Estatísticas do Dashboard ──────────────────────────────────────────
  // Plaquinhas AirNext Google têm gestão própria (aba "AirNext Google"): ficam de fora
  // dos números gerais para não distorcer ativações/validade dos produtos padrão.
  const stdProducts = useMemo(() => products.filter((p) => p.productLine !== 'GOOGLE'), [products]);
  const stdRows = useMemo(() => productRows.filter((r) => r.product_line !== 'GOOGLE'), [productRows]);

  const stats = useMemo(() => {
    const totalCustomers = customers.length;
    const activeCustomers = customers.filter((c) => c.status === 'Ativo').length;
    const blockedCustomers = customers.filter((c) => c.status === 'Bloqueado').length;
    const expiringCustomers = customers.filter((c) => c.daysRemaining <= 180 && c.daysRemaining > 0).length;
    const expiredCustomers = customers.filter((c) => c.daysRemaining <= 0 && c.productCount > 0).length;
    const availableProducts = stdProducts.filter((p) => p.status === 'Disponível para ativação').length;
    const activatedProducts = products.filter((p) => p.status === 'Ativado' || p.status === 'Renovado' || p.status === 'Expirando').length;
    const notActivatedProducts = stdProducts.filter((p) => p.status === 'Não programado').length;
    const now = new Date();
    const activationsToday = stdProducts.filter((p) => p.activatedAt && new Date(p.activatedAt).toDateString() === now.toDateString()).length;
    const activationsThisMonth = stdProducts.filter((p) => {
      if (!p.activatedAt) return false;
      const d = new Date(p.activatedAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const renewalsThisMonth = renewals.filter((r) => {
      const d = new Date(r.renewedAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;

    return {
      totalCustomers,
      activeCustomers,
      blockedCustomers,
      expiringCustomers,
      expiredCustomers,
      availableProducts,
      activatedProducts,
      notActivatedProducts,
      activationsToday,
      activationsThisMonth,
      renewalsThisMonth,
    };
  }, [customers, stdProducts, renewals]);

  // ─── Gráficos reais (substituem os dados fixos de mockData.ts) ──────────
  const monthlyStats = useMemo(() => {
    const months: { key: string; month: string }[] = [];
    const now = new Date();
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, month: monthNames[d.getMonth()] });
    }
    const firstSeenUser = new Map<string, string>();
    const sortedProducts = [...stdRows].sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
    for (const p of sortedProducts) {
      if (p.user_id && !firstSeenUser.has(p.user_id)) firstSeenUser.set(p.user_id, p.created_at);
    }

    return months.map(({ key, month }) => {
      const [y, m] = key.split('-').map(Number);
      const inMonth = (iso: string | null) => {
        if (!iso) return false;
        const d = new Date(iso);
        return d.getFullYear() === y && d.getMonth() === m;
      };
      const activations = stdRows.filter((p) => inMonth(p.activated_at)).length;
      const available = stdRows.filter((p) => p.status === 'DISPONIVEL' && new Date(p.created_at) <= new Date(y, m + 1, 0)).length;
      const activated = stdRows.filter((p) => p.status === 'ATIVO' && p.activated_at && new Date(p.activated_at) <= new Date(y, m + 1, 0)).length;
      const expiring = stdRows.filter((p) => {
        if (!p.expires_at) return false;
        const days = differenceInDays(new Date(p.expires_at), new Date(y, m + 1, 0));
        return days > 0 && days <= 180 && new Date(p.expires_at) >= new Date(y, m, 1);
      }).length;
      const expired = stdRows.filter((p) => p.status === 'EXPIRADO' && p.expires_at && inMonth(p.expires_at)).length;
      const newCustomers = Array.from(firstSeenUser.entries()).filter(([, createdAt]) => inMonth(createdAt)).length;
      return { month, activations, available, activated, expiring, expired, newCustomers };
    });
  }, [stdRows]);

  const growthMapData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of customerProfileRows) {
      const state = (c.address?.state || '').toString().trim().toUpperCase();
      if (!state) continue;
      counts.set(state, (counts.get(state) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([state, value]) => ({ state, value }))
      .sort((a, b) => b.value - a.value);
  }, [customerProfileRows]);

  // ═══════════════════════════════════════════════════════════════════════
  // CRUD — CLIENTES
  // ═══════════════════════════════════════════════════════════════════════
  const upsertCustomerProfile = useCallback(async (id: string, patch: Record<string, any>) => {
    const existing = customerProfileRows.find((c) => c.user_id === id);
    const payload = { user_id: id, ...existing, ...patch };
    const { error } = await supabase.from('customer_profiles').upsert(payload, { onConflict: 'user_id' });
    if (error) {
      console.error('Falha ao salvar CRM do cliente:', error);
      addToast(`Não foi possível salvar os dados do cliente: ${error?.message || 'erro desconhecido'}`, 'error');
      return false;
    }
    setCustomerProfileRows((prev) => {
      const idx = prev.findIndex((c) => c.user_id === id);
      if (idx === -1) return [...prev, payload];
      const next = [...prev];
      next[idx] = payload;
      return next;
    });
    return true;
  }, [customerProfileRows, addToast]);

  const updateCustomer = useCallback(
    async (id: string, data: Partial<Customer>) => {
      const patch: Record<string, any> = {};
      if (data.company !== undefined) patch.company = data.company;
      if (data.phone !== undefined) patch.phone = data.phone;
      if (data.document !== undefined) patch.document = data.document;
      if (data.address !== undefined) patch.address = data.address;
      if (data.plan !== undefined) patch.plan = data.plan;
      if (data.planValue !== undefined) patch.plan_value = data.planValue;
      if (data.internalNotes !== undefined) patch.internal_notes = data.internalNotes;

      const ok = await upsertCustomerProfile(id, patch);
      if (!ok) return;

      // Nome/e-mail exibidos vêm de `profiles` (cartão público) — atualiza lá
      // também quando o admin edita esses campos, para manter consistência.
      if (data.name !== undefined || data.email !== undefined) {
        const profilePatch: Record<string, any> = {};
        if (data.name !== undefined) profilePatch.name = data.name;
        if (data.email !== undefined) profilePatch.email = data.email;
        const { error } = await supabase.from('profiles').update(profilePatch).eq('user_id', id);
        if (error) console.error('Falha ao atualizar profiles:', error);
        else setProfileRows((prev) => prev.map((p) => (p.user_id === id ? { ...p, ...profilePatch } : p)));
      }

      await addLog('Edição', 'Customer', id, 'Dados do cliente atualizados.');
      addToast('Cliente atualizado com sucesso.', 'success');
    },
    [upsertCustomerProfile, addLog, addToast]
  );

  const changeCustomerStatus = useCallback(
    async (id: string, status: CustomerStatus) => {
      const ok = await upsertCustomerProfile(id, { status });
      if (!ok) return;
      await addLog('Mudança de status', 'Customer', id, `Status alterado para ${status}.`);
      addToast(`Cliente ${status.toLowerCase()} com sucesso.`, 'success');
      if (status === 'Bloqueado') {
        addToast(
          'Lembrete: bloquear aqui impede o cliente na plataforma, mas para bloquear também o LOGIN é necessário publicar a Edge Function admin-block-user (ver supabase/admin_panel.sql).',
          'info'
        );
      }
    },
    [upsertCustomerProfile, addLog, addToast]
  );

  // Exclusão REAL do usuário: chama a função admin_delete_user (sql/13) que apaga
  // a conta de login (auth.users) e os dados dela. Antes só removia a ficha de
  // CRM (customer_profiles) — o usuário continuava existindo em `profiles` e
  // por isso "voltava" para a lista, parecendo que o botão não funcionava.
  const deleteCustomer = useCallback(
    async (id: string, opts?: { deleteProducts?: boolean }): Promise<boolean> => {
      const deleteProducts = !!opts?.deleteProducts;
      const target = customers.find((c) => c.id === id);
      if (user?.id && id === user.id) {
        addToast('Você não pode excluir a própria conta de administrador.', 'error');
        return false;
      }

      const { error } = await supabase.rpc('admin_delete_user', { p_user_id: id, p_delete_products: deleteProducts });
      if (error) {
        console.error('Falha ao excluir usuário:', error);
        const missing = error.code === 'PGRST202' || /admin_delete_user/i.test(error.message || '') && /could not find|does not exist|schema cache/i.test(error.message || '');
        addToast(
          missing
            ? 'Função de exclusão não instalada no banco. Rode o arquivo sql/13_admin_excluir_usuario.sql no SQL Editor do Supabase.'
            : `Não foi possível excluir o usuário: ${error.message || 'erro desconhecido'}`,
          'error'
        );
        return false;
      }

      // Espelha no estado local o que o banco acabou de fazer.
      setProfileRows((prev) => prev.filter((c) => c.user_id !== id));
      setCustomerProfileRows((prev) => prev.filter((c) => c.user_id !== id));
      setNotifRows((prev) => prev.filter((n) => n.customer_id !== id));
      setRenewalRows((prev) => prev.filter((r) => r.customer_id !== id));
      setProductRows((prev) =>
        deleteProducts
          ? prev.filter((p) => p.user_id !== id)
          : prev.map((p) => (p.user_id === id ? { ...p, user_id: null, status: 'DISPONIVEL', activated_at: null, expires_at: null, slug: null } : p))
      );

      await addLog(
        'Exclusão',
        'Customer',
        id,
        `Usuário ${target?.email || id} excluído (conta de login + dados). Produtos: ${deleteProducts ? 'apagados' : 'liberados para nova ativação'}.`
      );
      addToast('Usuário excluído com sucesso.', 'success');
      return true;
    },
    [customers, user, addLog, addToast]
  );

  const addCustomerNote = useCallback(
    async (id: string, note: string) => {
      const existing = customerProfileRows.find((c) => c.user_id === id);
      const current = existing?.internal_notes || '';
      const updated = `${current}\n${new Date().toLocaleString('pt-BR')}: ${note}`.trim();
      const ok = await upsertCustomerProfile(id, { internal_notes: updated });
      if (!ok) return;
      await addLog('Edição', 'Customer', id, 'Observação interna adicionada.');
      addToast('Observação adicionada.', 'success');
    },
    [customerProfileRows, upsertCustomerProfile, addLog, addToast]
  );

  // ═══════════════════════════════════════════════════════════════════════
  // CRUD — PRODUTOS
  // ═══════════════════════════════════════════════════════════════════════
  const generateProductIdentity = useCallback(() => {
    const nfc_uuid = generateUnique(generateUUID, usedNfcUuids.current);
    const code = generateUnique(generateActivationCode, usedActivationCodes.current);
    const internal_code = generateUnique(() => generateInternalCode('AIR', 1), usedInternalCodes.current);
    return { nfc_uuid, code, internal_code };
  }, []);

  const createProduct = useCallback(
    async (data: Partial<Product>) => {
      const { nfc_uuid, code, internal_code } = generateProductIdentity();
      const row = {
        code,
        nfc_uuid,
        internal_code,
        status: 'NAO_PROGRAMADO',
        lot_id: data.lotId || null,
        product_type: data.type || null,
        created_at: new Date().toISOString(),
      };
      const { data: inserted, error } = await supabase.from('products').insert(row).select(PRODUCT_SELECT).single();
      if (error || !inserted) {
        console.error('Falha ao criar produto:', error);
        addToast(`Não foi possível criar o produto: ${error?.message || 'erro desconhecido'}`, 'error');
        return;
      }
      setProductRows((prev) => [inserted as ProductRow, ...prev]);
      await addLog('Cadastro', 'Product', inserted.id, `Produto ${internal_code} criado com UUID único ${nfc_uuid}.`);
      addToast('Produto criado com sucesso — UUID e código únicos gerados.', 'success');
    },
    [generateProductIdentity, addLog, addToast]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      const product = productRows.find((p) => p.id === id);
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) {
        console.error('Falha ao excluir produto:', error);
        addToast(`Não foi possível excluir o produto: ${error?.message || 'erro desconhecido'}`, 'error');
        return;
      }
      setProductRows((prev) => prev.filter((p) => p.id !== id));

      // Mantém used_quantity/available_quantity do lote batendo com a
      // realidade: sem isto, apagar um produto gerado a partir de um lote
      // deixava o lote "mentindo" sobre quantos produtos ainda restam para
      // programar/já foram programados. `quantity` (total histórico gerado)
      // é mantido como está de propósito — é o registro de quantos produtos
      // aquele lote efetivamente encomendou/gerou, e a tabela não permite
      // quantity <= 0, então não faz sentido decrementá-lo aqui.
      if (product?.lot_id) {
        const lot = lotRows.find((l) => l.id === product.lot_id);
        if (lot) {
          const wasProgrammed = product.status !== 'NAO_PROGRAMADO';
          const nextUsed = wasProgrammed ? Math.max(0, (lot.used_quantity || 0) - 1) : (lot.used_quantity || 0);
          const nextAvailable = wasProgrammed ? (lot.available_quantity || 0) : Math.max(0, (lot.available_quantity || 0) - 1);
          const { error: lotError } = await supabase
            .from('lots')
            .update({ used_quantity: nextUsed, available_quantity: nextAvailable })
            .eq('id', lot.id);
          if (lotError) {
            console.error('Falha ao atualizar contadores do lote após exclusão:', lotError);
          } else {
            setLotRows((prev) => prev.map((l) => (l.id === lot.id ? { ...l, used_quantity: nextUsed, available_quantity: nextAvailable } : l)));
          }
        }
      }

      await addLog('Exclusão', 'Product', id, 'Produto removido permanentemente (chip/cartão físico deve ser descartado ou reaproveitado com nova gravação).');
      addToast('Produto excluído com sucesso.', 'success');
    },
    [productRows, lotRows, addLog, addToast]
  );

  const duplicateProduct = useCallback(
    async (id: string) => {
      const source = productRows.find((p) => p.id === id);
      if (!source) return;
      const { nfc_uuid, code, internal_code } = generateProductIdentity();
      const row = {
        code,
        nfc_uuid,
        internal_code,
        status: 'NAO_PROGRAMADO',
        lot_id: source.lot_id,
        product_type: source.product_type,
        lote_name: source.lote_name,
        created_at: new Date().toISOString(),
      };
      const { data: inserted, error } = await supabase.from('products').insert(row).select(PRODUCT_SELECT).single();
      if (error || !inserted) {
        console.error('Falha ao duplicar produto:', error);
        addToast(`Não foi possível duplicar o produto: ${error?.message || 'erro desconhecido'}`, 'error');
        return;
      }
      setProductRows((prev) => [inserted as ProductRow, ...prev]);

      // Produto duplicado nasce NAO_PROGRAMADO e conta como "disponível" (a
      // programar) no lote de origem, se houver — sem isto o contador do
      // lote ficava desatualizado assim que a duplicata era criada.
      if (source.lot_id) {
        const lot = lotRows.find((l) => l.id === source.lot_id);
        if (lot) {
          const nextAvailable = (lot.available_quantity || 0) + 1;
          const { error: lotError } = await supabase.from('lots').update({ available_quantity: nextAvailable }).eq('id', lot.id);
          if (!lotError) setLotRows((prev) => prev.map((l) => (l.id === lot.id ? { ...l, available_quantity: nextAvailable } : l)));
        }
      }

      await addLog('Cadastro', 'Product', inserted.id, `Produto duplicado a partir de ${source.id} com novo UUID único — precisa ser gravado no Programador NFC antes de ficar disponível.`);
      addToast('Produto duplicado com sucesso — novo UUID gerado.', 'success');
    },
    [productRows, lotRows, generateProductIdentity, addLog, addToast]
  );

  // Suporte/atendimento: atribui (ou remove) manualmente um produto DISPONÍVEL
  // à conta de um cliente — equivalente a ativar em nome dele. Não existe no
  // fluxo real um estado "reservado, mas não ativado" por cliente específico
  // (o cliente ativa sozinho digitando o código), então transferir para um
  // cliente já ativa o produto; remover a transferência desfaz a ativação
  // (uso pontual de suporte, ex.: ativação feita por engano).
  const transferProduct = useCallback(
    async (productId: string, customerId: string | undefined) => {
      const product = productRows.find((p) => p.id === productId);
      if (!product) return;

      if (customerId) {
        const activatedAt = product.activated_at || new Date().toISOString();
        const { error } = await supabase
          .from('products')
          .update({ user_id: customerId, status: 'ATIVO', activated_at: activatedAt })
          .eq('id', productId);
        if (error) {
          console.error('Falha ao transferir produto:', error);
          addToast(`Não foi possível transferir o produto: ${error?.message || 'erro desconhecido'}`, 'error');
          return;
        }
        setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, user_id: customerId, status: 'ATIVO', activated_at: activatedAt } : p)));
      } else {
        const { error } = await supabase
          .from('products')
          .update({ user_id: null, status: 'DISPONIVEL', activated_at: null, expires_at: null })
          .eq('id', productId);
        if (error) {
          console.error('Falha ao remover transferência do produto:', error);
          addToast(`Não foi possível remover a transferência: ${error?.message || 'erro desconhecido'}`, 'error');
          return;
        }
        setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, user_id: null, status: 'DISPONIVEL', activated_at: null, expires_at: null } : p)));
      }

      await addLog('Troca de cliente', 'Product', productId, `Produto ${product.code} ${customerId ? `transferido para o cliente ${customerId}` : 'desvinculado do cliente (voltou para Disponível)'}.`);
      addToast(customerId ? 'Produto transferido com sucesso.' : 'Produto desvinculado: voltou para Disponível.', 'success');
    },
    [productRows, addLog, addToast]
  );

  const renewProduct = useCallback(
    async (productId: string, customerId: string, years: number) => {
      const product = productRows.find((p) => p.id === productId);
      if (!product) return;
      const resolvedCustomerId = customerId || product.user_id || undefined;
      const previousExpiresAt = product.expires_at || undefined;
      const base = previousExpiresAt && new Date(previousExpiresAt) > new Date() ? new Date(previousExpiresAt) : new Date();
      const newExpiresAt = addYears(base, years).toISOString();

      const { error: updateError } = await supabase
        .from('products')
        .update({ expires_at: newExpiresAt, status: 'ATIVO' })
        .eq('id', productId);
      if (updateError) {
        console.error('Falha ao renovar produto:', updateError);
        addToast(`Não foi possível renovar o produto: ${updateError?.message || 'erro desconhecido'}`, 'error');
        return;
      }
      setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, expires_at: newExpiresAt, status: 'ATIVO' } : p)));

      const renewalRow = {
        product_id: productId,
        user_id: resolvedCustomerId || null,
        renewed_at: new Date().toISOString(),
        previous_expires_at: previousExpiresAt || null,
        new_expires_at: newExpiresAt,
        period_years: years,
        amount: 59.9 * years,
        renewed_by: user?.id || null,
        renewed_by_name: user?.name || 'Admin',
      };
      const { data: insertedRenewal, error: renewalError } = await supabase.from('renewals').insert(renewalRow).select().single();
      if (renewalError) console.error('Falha ao registrar renovação:', renewalError);
      else setRenewalRows((prev) => [insertedRenewal, ...prev]);

      await addLog('Renovação', 'Product', productId, `Renovação de ${years} ano(s) aplicada.`);
      addToast(`Produto renovado por ${years} ano(s).`, 'success');
    },
    [productRows, user, addLog, addToast]
  );

  const blockProduct = useCallback(
    async (productId: string, blocked: boolean) => {
      const product = productRows.find((p) => p.id === productId);
      if (!product) return;
      // Ao desbloquear, volta para o estado condizente com o histórico real:
      // se já tinha sido ativado (activated_at preenchido), volta a ATIVO;
      // senão, volta a DISPONIVEL (nunca reaparece como "não programado",
      // já que o chip já foi gravado nesse momento).
      const restoredStatus = product.activated_at ? 'ATIVO' : 'DISPONIVEL';
      const nextStatus = blocked ? 'BLOQUEADO' : restoredStatus;
      const { error } = await supabase.from('products').update({ status: nextStatus }).eq('id', productId);
      if (error) {
        console.error('Falha ao alterar bloqueio do produto:', error);
        addToast(`Não foi possível alterar o bloqueio do produto: ${error?.message || 'erro desconhecido'}`, 'error');
        return;
      }
      setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, status: nextStatus } : p)));
      await addLog('Mudança de status', 'Product', productId, blocked ? 'Produto bloqueado.' : 'Produto desbloqueado.');
      addToast(blocked ? 'Produto bloqueado.' : 'Produto desbloqueado.', 'success');
    },
    [productRows, addLog, addToast]
  );

  // ═══════════════════════════════════════════════════════════════════════
  // CRUD — LOTES (gera N produtos "Não programado" vinculados ao lote)
  // ═══════════════════════════════════════════════════════════════════════
  const createLot = useCallback(
    async (data: Omit<Lot, 'id' | 'usedQuantity' | 'availableQuantity'>) => {
      let finalCode = data.code.trim().toUpperCase();
      if (usedLotCodes.current.has(finalCode)) {
        let suffix = 2;
        while (usedLotCodes.current.has(`${finalCode}-${suffix}`)) suffix++;
        addToast(`Código "${finalCode}" já existe. Usando "${finalCode}-${suffix}" para evitar conflito.`, 'warning');
        finalCode = `${finalCode}-${suffix}`;
      }
      usedLotCodes.current.add(finalCode);

      const lotRow = {
        code: finalCode,
        description: data.description || null,
        quantity: data.quantity,
        used_quantity: 0,
        available_quantity: data.quantity,
        supplier: data.supplier || null,
        notes: data.notes || null,
        created_by: user?.id || null,
        created_at: data.createdAt || new Date().toISOString(),
      };
      const { data: insertedLot, error: lotError } = await supabase.from('lots').insert(lotRow).select().single();
      if (lotError || !insertedLot) {
        console.error('Falha ao criar lote:', lotError);
        addToast(`Não foi possível criar o lote: ${lotError?.message || 'erro desconhecido'}`, 'error');
        return;
      }
      setLotRows((prev) => [insertedLot, ...prev]);

      // Gera os N produtos do lote — todos "NAO_PROGRAMADO" (precisam passar
      // pelo Programador NFC antes de poderem ser vendidos/ativados).
      const newRows = [];
      for (let i = 0; i < data.quantity; i++) {
        const { nfc_uuid, code, internal_code } = generateProductIdentity();
        newRows.push({
          code,
          nfc_uuid,
          internal_code,
          status: 'NAO_PROGRAMADO',
          lot_id: insertedLot.id,
          lote_name: finalCode,
          created_at: insertedLot.created_at,
        });
      }
      const { data: insertedProducts, error: productsError } = await supabase.from('products').insert(newRows).select(PRODUCT_SELECT);
      if (productsError) {
        console.error('Falha ao gerar produtos do lote:', productsError);
        addToast(`Lote criado, mas houve falha ao gerar os produtos: ${productsError.message}`, 'error');
      } else {
        setProductRows((prev) => [...((insertedProducts as ProductRow[]) || []), ...prev]);
      }

      await addLog('Criação de lote', 'Product', insertedLot.id, `Lote ${finalCode} criado com ${data.quantity} unidades — todos os UUIDs e códigos são únicos e não sequenciais.`);
      addToast(`Lote ${finalCode} criado com ${data.quantity} produtos únicos. Clique em "Ver códigos de ativação" no card do lote pra conferir cada código.`, 'success');
    },
    [generateProductIdentity, user, addLog, addToast]
  );

  // ═══════════════════════════════════════════════════════════════════════
  // AIRNEXT GOOGLE — lotes de plaquinhas de avaliação
  //
  // O TIPO do produto é gravado aqui, no banco, na criação do lote
  // (product_line = 'GOOGLE'): o cliente nunca escolhe. Os códigos recebem o
  // prefixo ANG- e nascem DISPONIVEIS (o QR é impresso e já pode ser ativado,
  // sem passar pelo Programador NFC). Sem perfil público: visibility 'hidden'.
  // ═══════════════════════════════════════════════════════════════════════
  const createGoogleLot = useCallback(
    async (data: { code: string; description?: string; quantity: number; notes?: string; withChip?: boolean }): Promise<boolean> => {
      let finalCode = data.code.trim().toUpperCase();
      if (usedLotCodes.current.has(finalCode)) {
        let suffix = 2;
        while (usedLotCodes.current.has(`${finalCode}-${suffix}`)) suffix++;
        addToast(`Código "${finalCode}" já existe. Usando "${finalCode}-${suffix}" para evitar conflito.`, 'warning');
        finalCode = `${finalCode}-${suffix}`;
      }

      const createdAt = new Date().toISOString();
      const { data: insertedLot, error: lotError } = await supabase
        .from('lots')
        .insert({
          code: finalCode,
          description: data.description || null,
          quantity: data.quantity,
          used_quantity: 0,
          available_quantity: data.quantity,
          notes: data.notes || null,
          product_line: 'GOOGLE',
          created_by: user?.id || null,
          created_at: createdAt,
        })
        .select()
        .single();
      if (lotError || !insertedLot) {
        console.error('Falha ao criar lote Google:', lotError);
        const missing = /product_line/.test(lotError?.message || '');
        addToast(
          missing
            ? 'O banco ainda não tem a estrutura do AirNext Google. Rode o arquivo sql/10_airnext_google.sql no Supabase e tente de novo.'
            : `Não foi possível criar o lote: ${lotError?.message || 'erro desconhecido'}`,
          'error'
        );
        return false;
      }
      usedLotCodes.current.add(finalCode);
      setLotRows((prev) => [insertedLot, ...prev]);

      const newRows = [];
      for (let i = 0; i < data.quantity; i++) {
        newRows.push({
          code: generateUnique(() => generateActivationCode(GOOGLE_CODE_PREFIX), usedActivationCodes.current),
          nfc_uuid: generateUnique(generateUUID, usedNfcUuids.current),
          internal_code: generateUnique(() => generateInternalCode(GOOGLE_CODE_PREFIX, 1), usedInternalCodes.current),
          // Com chip NFC: nasce "Não programado" e só fica disponível depois de gravado e
          // validado no Programador NFC. Só QR: nasce disponível, pronto para imprimir.
          status: data.withChip ? 'NAO_PROGRAMADO' : 'DISPONIVEL',
          product_line: 'GOOGLE',
          visibility: 'hidden',
          lot_id: insertedLot.id,
          lote_name: finalCode,
          created_at: createdAt,
        });
      }

      // Em blocos, para lotes grandes não estourarem o tamanho da requisição.
      const inserted: ProductRow[] = [];
      let failed: string | null = null;
      for (let i = 0; i < newRows.length; i += 250) {
        const { data: chunk, error: chunkError } = await supabase
          .from('products')
          .insert(newRows.slice(i, i + 250))
          .select(PRODUCT_SELECT);
        if (chunkError) { failed = chunkError.message; break; }
        inserted.push(...((chunk as ProductRow[]) || []));
      }
      if (inserted.length) setProductRows((prev) => [...inserted, ...prev]);
      if (failed) {
        console.error('Falha ao gerar plaquinhas do lote Google:', failed);
        addToast(`Lote criado, mas só ${inserted.length} de ${data.quantity} códigos foram gerados: ${failed}`, 'error');
      } else {
        addToast(
          data.withChip
            ? `Lote ${finalCode} criado com ${data.quantity} códigos AirNext Google. Agora grave os chips no Programador NFC.`
            : `Lote ${finalCode} criado com ${data.quantity} códigos AirNext Google (${GOOGLE_CODE_PREFIX}-…) prontos para imprimir.`,
          'success'
        );
      }

      await addLog('Criação de lote', 'Product', insertedLot.id, `Lote AirNext Google ${finalCode} criado com ${inserted.length} códigos exclusivos (${GOOGLE_CODE_PREFIX}-…)${data.withChip ? ' — com chip NFC (passa pelo Programador)' : ' — só QR Code'}.`);
      return !failed;
    },
    [user, addLog, addToast]
  );

  // Exclui um lote AirNext Google. Plaquinhas JÁ ATIVADAS por um cliente
  // (user_id preenchido) nunca são apagadas: continuam funcionando e só perdem
  // o vínculo com o lote (lot_id = null via ON DELETE SET NULL). Com
  // `deletePlates`, as plaquinhas ainda não ativadas também são apagadas — os
  // códigos/QRs impressos delas deixam de valer.
  const deleteGoogleLot = useCallback(
    async (id: string, deletePlates: boolean): Promise<boolean> => {
      const lot = lotRows.find((l) => l.id === id);
      if (!lot) return false;

      let removedPlates = 0;
      if (deletePlates) {
        const { data: removed, error: platesError } = await supabase
          .from('products')
          .delete()
          .eq('lot_id', id)
          .is('user_id', null)
          .select('id');
        if (platesError) {
          console.error('Falha ao excluir plaquinhas do lote Google:', platesError);
          addToast(`Não foi possível excluir as plaquinhas do lote: ${platesError.message}`, 'error');
          return false;
        }
        const removedIds = new Set(((removed as { id: string }[]) || []).map((r) => r.id));
        removedPlates = removedIds.size;
        setProductRows((prev) => prev.filter((p) => !removedIds.has(p.id)));
      }

      const { error } = await supabase.from('lots').delete().eq('id', id);
      if (error) {
        console.error('Falha ao excluir lote Google:', error);
        addToast(`Não foi possível excluir o lote: ${error.message}`, 'error');
        return false;
      }
      setLotRows((prev) => prev.filter((l) => l.id !== id));
      setProductRows((prev) => prev.map((p) => (p.lot_id === id ? { ...p, lot_id: null } : p)));
      usedLotCodes.current.delete(lot.code);

      await addLog(
        'Exclusão',
        'Product',
        id,
        `Lote AirNext Google ${lot.code} excluído${deletePlates ? ` junto com ${removedPlates} plaquinha(s) não ativada(s)` : ''}. Plaquinhas já ativadas por clientes foram mantidas.`
      );
      addToast(
        deletePlates
          ? `Lote ${lot.code} excluído (${removedPlates} plaquinha(s) não ativada(s) removida(s)).`
          : `Lote ${lot.code} excluído.`,
        'success'
      );
      return true;
    },
    [lotRows, addLog, addToast]
  );

  // Troca o destino do QR de uma plaquinha Google SEM reimprimir. Passa pela
  // função do banco (set_google_redirect), que só aceita links do Google.
  const setGoogleRedirect = useCallback(
    async (productId: string, url: string): Promise<boolean> => {
      const clean = normalizeGoogleReviewUrl(url);
      if (!isValidGoogleReviewUrl(clean)) {
        addToast(GOOGLE_URL_HELP, 'error');
        return false;
      }
      const { data, error } = await supabase.rpc('set_google_redirect', { p_product_id: productId, p_url: clean });
      if (error || !data?.ok) {
        const reasons: Record<string, string> = {
          invalid_url: GOOGLE_URL_HELP,
          not_activated: 'Esta plaquinha ainda não foi ativada por um cliente.',
          not_google: 'Este produto não é uma plaquinha AirNext Google.',
          not_found: 'Plaquinha não encontrada.',
          forbidden: 'Sem permissão para alterar esta plaquinha.',
        };
        addToast(error?.message || reasons[data?.reason as string] || 'Não foi possível salvar o link.', 'error');
        return false;
      }
      setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, redirect_url: clean } : p)));
      await addLog('Edição', 'Product', productId, `Destino da plaquinha Google alterado para ${clean}.`);
      addToast('Link atualizado — o mesmo QR Code já aponta para o novo destino.', 'success');
      return true;
    },
    [addLog, addToast]
  );

  // ═══════════════════════════════════════════════════════════════════════
  // AIRNEXT GOOGLE — edição completa de uma plaquinha (mesmo modelo da seção
  // Produtos: duplicar, transferir cliente, mover de lote / converter linha).
  // ═══════════════════════════════════════════════════════════════════════

  /** Soma/subtrai os contadores de um lote mantendo-os coerentes (nunca negativos). */
  const adjustLotCounters = useCallback(
    async (lotId: string | null | undefined, delta: { used?: number; available?: number; quantity?: number }) => {
      if (!lotId) return;
      const lot = lotRows.find((l) => l.id === lotId);
      if (!lot) return;
      const patch = {
        used_quantity: Math.max(0, (lot.used_quantity || 0) + (delta.used || 0)),
        available_quantity: Math.max(0, (lot.available_quantity || 0) + (delta.available || 0)),
        quantity: Math.max(1, (lot.quantity || 0) + (delta.quantity || 0)),
      };
      const { error } = await supabase.from('lots').update(patch).eq('id', lotId);
      if (error) {
        console.error('Falha ao atualizar contadores do lote:', error);
        return;
      }
      setLotRows((prev) => prev.map((l) => (l.id === lotId ? { ...l, ...patch } : l)));
    },
    [lotRows]
  );

  // Duplica uma plaquinha Google: novo UUID (QR) e novo código ANG-…, no mesmo lote.
  const duplicateGoogleProduct = useCallback(
    async (id: string) => {
      const source = productRows.find((p) => p.id === id);
      if (!source) return;
      const chipExpected = !!source.programmed_at || source.status === 'NAO_PROGRAMADO';
      const row = {
        code: generateUnique(() => generateActivationCode(GOOGLE_CODE_PREFIX), usedActivationCodes.current),
        nfc_uuid: generateUnique(generateUUID, usedNfcUuids.current),
        internal_code: generateUnique(() => generateInternalCode(GOOGLE_CODE_PREFIX, 1), usedInternalCodes.current),
        status: chipExpected ? 'NAO_PROGRAMADO' : 'DISPONIVEL',
        product_line: 'GOOGLE',
        visibility: 'hidden',
        lot_id: source.lot_id,
        lote_name: source.lote_name,
        created_at: new Date().toISOString(),
      };
      const { data: inserted, error } = await supabase.from('products').insert(row).select(PRODUCT_SELECT).single();
      if (error || !inserted) {
        console.error('Falha ao duplicar plaquinha Google:', error);
        addToast(`Não foi possível duplicar a plaquinha: ${error?.message || 'erro desconhecido'}`, 'error');
        return;
      }
      setProductRows((prev) => [inserted as ProductRow, ...prev]);
      await adjustLotCounters(source.lot_id, { available: 1, quantity: 1 });
      await addLog('Cadastro', 'Product', inserted.id, `Plaquinha Google duplicada a partir de ${source.code} — novo código ${row.code} e novo QR.`);
      addToast(`Plaquinha duplicada — novo código ${row.code}.`, 'success');
    },
    [productRows, adjustLotCounters, addLog, addToast]
  );

  // Transfere (ou desvincula) uma plaquinha Google de um cliente. Para ativar em
  // nome do cliente é obrigatório um link de avaliações do Google válido —
  // o mesmo que o cliente informaria na ativação.
  const transferGoogleProduct = useCallback(
    async (productId: string, customerId: string | undefined, url?: string): Promise<boolean> => {
      const product = productRows.find((p) => p.id === productId);
      if (!product) return false;

      if (customerId) {
        const clean = normalizeGoogleReviewUrl(url || product.redirect_url || '');
        if (!isValidGoogleReviewUrl(clean)) {
          addToast(GOOGLE_URL_HELP, 'error');
          return false;
        }
        const activatedAt = product.activated_at || new Date().toISOString();
        const { error } = await supabase
          .from('products')
          .update({ user_id: customerId, status: 'ATIVO', activated_at: activatedAt, redirect_url: clean })
          .eq('id', productId);
        if (error) {
          console.error('Falha ao transferir plaquinha Google:', error);
          addToast(`Não foi possível transferir a plaquinha: ${error.message}`, 'error');
          return false;
        }
        setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, user_id: customerId, status: 'ATIVO', activated_at: activatedAt, redirect_url: clean } : p)));
      } else {
        const { error } = await supabase
          .from('products')
          .update({ user_id: null, status: 'DISPONIVEL', activated_at: null, expires_at: null, redirect_url: null })
          .eq('id', productId);
        if (error) {
          console.error('Falha ao desvincular plaquinha Google:', error);
          addToast(`Não foi possível desvincular a plaquinha: ${error.message}`, 'error');
          return false;
        }
        setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, user_id: null, status: 'DISPONIVEL', activated_at: null, expires_at: null, redirect_url: null } : p)));
      }

      await addLog('Troca de cliente', 'Product', productId, `Plaquinha Google ${product.code} ${customerId ? `transferida para o cliente ${customerId}` : 'desvinculada do cliente'}.`);
      addToast(customerId ? 'Plaquinha transferida com sucesso.' : 'Plaquinha desvinculada do cliente.', 'success');
      return true;
    },
    [productRows, addLog, addToast]
  );

  // ---------------------------------------------------------------------------
  // MOVER PRODUTO — um único fluxo para qualquer produto, qualquer lote e qualquer cliente.
  //
  //  • Lote padrão  → lote padrão   : só troca o lote.
  //  • Lote Google  → lote Google   : só troca o lote.
  //  • Padrão       → Google        : vira plaquinha de avaliações (product_line = GOOGLE).
  //        Se tiver cliente, precisa de um link de avaliações do Google válido (o mesmo que
  //        o cliente informaria na ativação). O PERFIL (profile_data, categoria, slug, tema)
  //        NÃO é apagado: fica guardado e a página pública é ocultada enquanto for Google.
  //        Google não tem validade, então expires_at é zerado.
  //  • Google       → Padrão        : vira produto padrão (product_line = STANDARD).
  //        O link de avaliações é apagado (o banco só aceita link em produto Google). O cliente
  //        é mantido, com o mesmo QR e código, e o perfil guardado volta a aparecer.
  //  • Cliente (opcional): manter (padrão), trocar por outro cliente ou desvincular.
  //  • Produto SEM cliente pode, se quiser, receber novo QR/código no formato do lote de destino.
  //    Produto COM cliente nunca troca QR/código (a peça física já está com ele).
  // ---------------------------------------------------------------------------
  const moveProductToLot = useCallback(
    async (
      productId: string,
      targetLotId: string,
      opts: {
        /** undefined = mantém o cliente atual · null = desvincula · string = transfere p/ esse cliente */
        customerId?: string | null;
        /** Link de avaliações do Google (obrigatório quando o produto vai ficar com cliente em lote Google). */
        redirectUrl?: string;
        /** Só para produto sem cliente que muda de linha: gera novo QR Code e novo código. */
        newIdentity?: boolean;
      } = {}
    ): Promise<boolean> => {
      const product = productRows.find((p) => p.id === productId);
      const target = lotRows.find((l) => l.id === targetLotId);
      if (!product || !target) {
        addToast('Produto ou lote de destino não encontrado.', 'error');
        return false;
      }

      const fromGoogle = product.product_line === 'GOOGLE';
      const toGoogle = target.product_line === 'GOOGLE';
      const lineChanged = fromGoogle !== toGoogle;

      // Cliente final
      let finalUser: string | null = product.user_id;
      if (opts.customerId === null) finalUser = null;
      else if (typeof opts.customerId === 'string' && opts.customerId) finalUser = opts.customerId;
      const customerChanged = finalUser !== product.user_id;

      if (product.lot_id === target.id && !customerChanged) {
        addToast('O produto já está nesse lote.', 'info');
        return false;
      }

      const oldCode = product.code || '';
      const oldLotCode = lotRows.find((l) => l.id === product.lot_id)?.code || 'sem lote';
      const hadChip = !!product.programmed_at;
      const patch: Record<string, any> = { lot_id: target.id, lote_name: target.code };

      // 1) Cliente ---------------------------------------------------------------
      if (customerChanged) {
        if (finalUser) {
          patch.user_id = finalUser;
          patch.status = 'ATIVO';
          patch.activated_at = product.activated_at || new Date().toISOString();
        } else {
          patch.user_id = null;
          patch.status = 'DISPONIVEL';
          patch.activated_at = null;
          patch.expires_at = null;
        }
      }

      // 2) Linha (Google ⇄ padrão) ----------------------------------------------
      if (lineChanged) {
        if (toGoogle) {
          patch.product_line = 'GOOGLE';
          patch.visibility = 'hidden'; // a página de perfil não pode aparecer enquanto for plaquinha Google
          patch.expires_at = null; // QR Google é permanente
          if (finalUser && (patch.status ?? product.status) === 'EXPIRADO') patch.status = 'ATIVO';
        } else {
          patch.product_line = 'STANDARD';
          patch.redirect_url = null; // o banco só aceita redirect_url em produto Google
          patch.visibility = 'public';
        }

        // Novo QR/código: só para produto que nenhum cliente tem.
        if (opts.newIdentity && !finalUser) {
          patch.nfc_uuid = generateUnique(generateUUID, usedNfcUuids.current);
          patch.code = generateUnique(
            () => (toGoogle ? generateActivationCode(GOOGLE_CODE_PREFIX) : generateActivationCode()),
            usedActivationCodes.current
          );
          patch.internal_code = generateUnique(
            () => generateInternalCode(toGoogle ? GOOGLE_CODE_PREFIX : 'AIR', 1),
            usedInternalCodes.current
          );
          if (hadChip) {
            patch.programmed_at = null;
            patch.programmed_by = null;
            patch.programmed_by_name = null;
            patch.chip_serial_number = null;
            patch.status = 'NAO_PROGRAMADO';
          }
        }
      }

      // 3) Destino Google com cliente → link de avaliações válido é obrigatório ------
      if (toGoogle) {
        if (!finalUser) {
          patch.redirect_url = null;
        } else if (lineChanged || customerChanged) {
          const clean = normalizeGoogleReviewUrl(opts.redirectUrl || product.redirect_url || '');
          if (!isValidGoogleReviewUrl(clean)) {
            addToast(GOOGLE_URL_HELP, 'error');
            return false;
          }
          patch.redirect_url = clean;
        }
      }

      const { error } = await supabase.from('products').update(patch).eq('id', productId);
      if (error) {
        console.error('Falha ao mover produto:', error);
        addToast(`Não foi possível mover o produto: ${error.message}`, 'error');
        return false;
      }
      setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, ...patch } : p)));

      // Contadores: sai do lote antigo, entra no novo.
      const wasUsed = product.status !== 'NAO_PROGRAMADO';
      const isUsed = (patch.status ?? product.status) !== 'NAO_PROGRAMADO';
      if (product.lot_id !== target.id) {
        await adjustLotCounters(product.lot_id, wasUsed ? { used: -1, quantity: -1 } : { available: -1, quantity: -1 });
        await adjustLotCounters(target.id, isUsed ? { used: 1, quantity: 1 } : { available: 1, quantity: 1 });
      }

      const kind = lineChanged ? (toGoogle ? 'passou a ser AirNext Google' : 'passou a ser produto padrão') : 'mudou de lote';
      const idNote = patch.nfc_uuid ? ` Novo código ${patch.code} e novo QR Code.${hadChip ? ' Gravação do chip zerada.' : ''}` : ' Mesmo QR Code e mesmo código.';
      const profileNote = product.slug || product.category ? ' Perfil preservado.' : '';
      await addLog('Edição', 'Product', productId, `Produto ${oldCode} ${kind}: lote ${oldLotCode} → ${target.code}.${lineChanged ? idNote : ''}${profileNote}`);
      if (customerChanged) {
        await addLog('Troca de cliente', 'Product', productId, `Produto ${oldCode} ${finalUser ? `transferido para o cliente ${finalUser}` : 'desvinculado do cliente'} ao mover para o lote ${target.code}.`);
      }
      addToast(`Produto ${lineChanged ? (toGoogle ? 'convertido para AirNext Google' : 'convertido para produto padrão') : 'movido'} — lote ${target.code}.`, 'success');
      return true;
    },
    [productRows, lotRows, adjustLotCounters, addLog, addToast]
  );

  // Compatibilidade com as telas antigas (Produtos / Google): ambas agora usam o fluxo único acima.
  const moveProduct = useCallback(
    (productId: string, targetLotId: string) => moveProductToLot(productId, targetLotId),
    [moveProductToLot]
  );
  const moveGoogleProduct = useCallback(
    (productId: string, targetLotId: string, _toStandard?: boolean, keepIdentity = true) =>
      moveProductToLot(productId, targetLotId, { newIdentity: !keepIdentity }),
    [moveProductToLot]
  );

  // Edita metadados do lote (código, descrição, fornecedor, observações).
  // A quantidade NÃO é editável aqui de propósito: ela é o resultado de já
  // ter gerado N produtos reais no banco — mudar o número não apagaria nem
  // criaria produtos sozinho. Para adicionar mais unidades, crie um novo
  // lote; para remover, exclua os produtos individualmente em Produtos.
  const updateLot = useCallback(
    async (id: string, data: Partial<Pick<Lot, 'code' | 'description' | 'supplier' | 'notes'>>) => {
      const lot = lotRows.find((l) => l.id === id);
      if (!lot) return;

      const patch: Record<string, any> = {};
      if (data.code !== undefined) {
        const normalized = data.code.trim().toUpperCase();
        if (!normalized) {
          addToast('O código do lote não pode ficar vazio.', 'error');
          return;
        }
        if (normalized !== lot.code && usedLotCodes.current.has(normalized)) {
          addToast(`Já existe um lote com o código "${normalized}".`, 'error');
          return;
        }
        patch.code = normalized;
      }
      if (data.description !== undefined) patch.description = data.description || null;
      if (data.supplier !== undefined) patch.supplier = data.supplier || null;
      if (data.notes !== undefined) patch.notes = data.notes || null;

      if (Object.keys(patch).length === 0) return;

      const { data: updated, error } = await supabase.from('lots').update(patch).eq('id', id).select().single();
      if (error || !updated) {
        console.error('Falha ao editar lote:', error);
        addToast(`Não foi possível salvar as alterações do lote: ${error?.message || 'erro desconhecido'}`, 'error');
        return;
      }

      if (patch.code) {
        usedLotCodes.current.delete(lot.code);
        usedLotCodes.current.add(patch.code);
        // Mantém `lote_name` (rótulo legado exibido em produtos) sincronizado
        // com o novo código do lote, para não ficar desatualizado.
        const { error: syncError } = await supabase.from('products').update({ lote_name: patch.code }).eq('lot_id', id);
        if (!syncError) {
          setProductRows((prev) => prev.map((p) => (p.lot_id === id ? { ...p, lote_name: patch.code } : p)));
        }
      }

      setLotRows((prev) => prev.map((l) => (l.id === id ? { ...l, ...updated } : l)));
      await addLog('Edição', 'Product', id, `Lote atualizado (${Object.keys(patch).join(', ')}).`);
      addToast('Lote atualizado com sucesso.', 'success');
    },
    [lotRows, addLog, addToast]
  );

  // Exclui o lote. Os produtos já gerados a partir dele NÃO são apagados —
  // eles ficam "órfãos" (lot_id = null via ON DELETE SET NULL no banco),
  // continuam existindo normalmente (podem ter sido programados/ativados/
  // vendidos) e seguem visíveis em Produtos, só perdem o vínculo com o lote
  // excluído. Isso evita apagar acidentalmente produtos já em uso.
  const deleteLot = useCallback(
    async (id: string) => {
      const lot = lotRows.find((l) => l.id === id);
      const { error } = await supabase.from('lots').delete().eq('id', id);
      if (error) {
        console.error('Falha ao excluir lote:', error);
        addToast(`Não foi possível excluir o lote: ${error.message}`, 'error');
        return;
      }
      setLotRows((prev) => prev.filter((l) => l.id !== id));
      setProductRows((prev) => prev.map((p) => (p.lot_id === id ? { ...p, lot_id: null } : p)));
      if (lot) usedLotCodes.current.delete(lot.code);
      await addLog('Exclusão', 'Product', id, `Lote ${lot?.code || id} excluído. Produtos já gerados a partir dele foram mantidos, apenas desvinculados do lote.`);
      addToast('Lote excluído com sucesso.', 'success');
    },
    [lotRows, addLog, addToast]
  );

  // ═══════════════════════════════════════════════════════════════════════
  // Apagar dados de gravação — devolve o produto para "Não programado",
  // limpa serial/operador/data do chip e apaga o histórico de gravação dele,
  // para poder gravar de novo do zero. Bloqueado para produtos já ativados
  // por um cliente (isso quebraria o vínculo do perfil com o chip).
  // ═══════════════════════════════════════════════════════════════════════
  const resetProductProgramming = useCallback(
    async (productId: string): Promise<boolean> => {
      const product = productRows.find((p) => p.id === productId);
      if (!product) return false;
      if (product.status === 'ATIVO' || product.user_id) {
        addToast('Este produto já foi ativado por um cliente — não é possível apagar a gravação.', 'error');
        return false;
      }

      const patch = {
        status: 'NAO_PROGRAMADO',
        programmed_at: null,
        programmed_by: null,
        programmed_by_name: null,
        chip_serial_number: null,
      };
      const { error: updateError } = await supabase.from('products').update(patch).eq('id', productId);
      if (updateError) {
        console.error('Falha ao apagar dados de gravação:', updateError);
        addToast('Não foi possível apagar os dados deste produto.', 'error');
        return false;
      }
      setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, ...patch } : p)));

      // Histórico de gravação (nfc_programming_records) do produto.
      const { error: recordsError } = await supabase.from('nfc_programming_records').delete().eq('product_id', productId);
      if (recordsError) {
        console.error('Falha ao apagar histórico de gravação:', recordsError);
        addToast('Produto reiniciado, mas o histórico de gravação não pôde ser apagado (permissão no banco).', 'info');
      } else {
        setNfcRows((prev) => prev.filter((r) => r.product_id !== productId));
      }

      // Devolve o produto ao saldo do lote (só se ele tinha sido contado como usado).
      if (product.lot_id && product.status === 'DISPONIVEL') {
        const lot = lotRows.find((l) => l.id === product.lot_id);
        if (lot) {
          const usedQuantity = Math.max(0, (lot.used_quantity || 0) - 1);
          const availableQuantity = (lot.available_quantity || 0) + 1;
          const { error: lotError } = await supabase
            .from('lots')
            .update({ used_quantity: usedQuantity, available_quantity: availableQuantity })
            .eq('id', lot.id);
          if (!lotError) {
            setLotRows((prev) => prev.map((l) => (l.id === lot.id ? { ...l, used_quantity: usedQuantity, available_quantity: availableQuantity } : l)));
          }
        }
      }

      await addLog('Edição', 'Product', productId, `Dados de gravação do produto ${product.internal_code} apagados — voltou para Não programado.`);
      addToast('Dados de gravação apagados. O produto voltou para "Não programado".', 'success');
      return true;
    },
    [productRows, lotRows, addLog, addToast]
  );

  // Apaga só o histórico de gravações que FALHARAM (não mexe em produtos).
  const clearFailedProgrammingRecords = useCallback(async (): Promise<boolean> => {
    const { error } = await supabase.from('nfc_programming_records').delete().eq('status', 'Falha');
    if (error) {
      console.error('Falha ao limpar histórico de falhas:', error);
      addToast('Não foi possível limpar o histórico de falhas (permissão no banco).', 'error');
      return false;
    }
    setNfcRows((prev) => prev.filter((r) => r.status !== 'Falha'));
    await addLog('Exclusão', 'NFCProgramming', 'falhas', 'Histórico de gravações com falha apagado.');
    addToast('Histórico de falhas apagado.', 'success');
    return true;
  }, [addLog, addToast]);

  // ═══════════════════════════════════════════════════════════════════════
  // NFC — registra a gravação (auditoria) e, quando o chip foi gravado com
  // sucesso, promove o produto de "Não programado" para "Disponível para
  // ativação". Falha de gravação mantém o produto "Não programado".
  // ═══════════════════════════════════════════════════════════════════════
  const programNFC = useCallback(
    async (productId: string, success: boolean, meta?: { serialNumber?: string }) => {
      const product = productRows.find((p) => p.id === productId);
      if (!product) return;

      const recordRow = {
        product_id: productId,
        nfc_uuid: product.nfc_uuid || '',
        programmed_at: new Date().toISOString(),
        programmed_by: user?.id || null,
        programmed_by_name: user?.name || 'Admin',
        status: success ? 'Sucesso' : 'Falha',
        lot_id: product.lot_id || null,
        chip_serial_number: meta?.serialNumber || null,
        verified: success,
      };
      const { data: insertedRecord, error: recordError } = await supabase
        .from('nfc_programming_records')
        .insert(recordRow)
        .select()
        .single();
      if (recordError) console.error('Falha ao registrar programação NFC:', recordError);
      else setNfcRows((prev) => [insertedRecord, ...prev]);

      let saved = success;
      if (success) {
        const patch = {
          status: 'DISPONIVEL',
          programmed_at: recordRow.programmed_at,
          programmed_by: recordRow.programmed_by,
          programmed_by_name: recordRow.programmed_by_name,
          chip_serial_number: recordRow.chip_serial_number,
        };
        const { error: updateError } = await supabase.from('products').update(patch).eq('id', productId);
        if (updateError) {
          saved = false;
          console.error('Falha ao atualizar status do produto após gravação NFC:', updateError);
          addToast(`Chip gravado, mas não foi possível atualizar o produto: ${updateError.message}`, 'error');
        } else {
          setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, ...patch } : p)));
          // Contadores do lote (usada/disponível) — só se o produto ainda estava
          // NAO_PROGRAMADO. Se já tinha sido liberado via QR Code, o contador
          // já foi descontado lá e não pode contar duas vezes.
          if (product.lot_id && product.status === 'NAO_PROGRAMADO') {
            const lot = lotRows.find((l) => l.id === product.lot_id);
            if (lot) {
              const usedQuantity = (lot.used_quantity || 0) + 1;
              const availableQuantity = Math.max(0, (lot.available_quantity || 0) - 1);
              const { error: lotUpdateError } = await supabase
                .from('lots')
                .update({ used_quantity: usedQuantity, available_quantity: availableQuantity })
                .eq('id', lot.id);
              if (!lotUpdateError) {
                setLotRows((prev) => prev.map((l) => (l.id === lot.id ? { ...l, used_quantity: usedQuantity, available_quantity: availableQuantity } : l)));
              }
            }
          }
        }
      }

      await addLog(
        'Programação NFC',
        'NFCProgramming',
        insertedRecord?.id || productId,
        `Chip ${product.nfc_uuid} ${success ? 'gravado' : 'falhou'}${meta?.serialNumber ? ` (serial do chip: ${meta.serialNumber})` : ''}${
          success ? ' — produto liberado para ativação' : ' — produto permanece Não programado'
        }.`
      );
      if (saved) addToast('Chip gravado com sucesso — produto liberado para ativação.', 'success');
      else if (!success) addToast('Falha na gravação do chip.', 'error');
    },
    [productRows, lotRows, user, addLog, addToast]
  );

  // ═══════════════════════════════════════════════════════════════════════
  // QR CODE — libera um produto para ativação SEM gravação de chip NFC.
  //
  // O código de ativação (`code`) e a URL permanente `/a/:code` já existem
  // desde a criação do produto (ver generateProductIdentity), então uma
  // placa que só terá QR Code impresso (sem chip físico) não precisa passar
  // pelo Programador NFC — ela só precisa do MESMO status final que a
  // gravação NFC produziria ('DISPONIVEL'), reaproveitando exatamente a
  // mesma máquina de estados e o mesmo fluxo de ativação do cliente
  // (/a/:code → ActivationPage → activateProduct). Nenhuma tabela nova,
  // nenhum campo novo — só pula a etapa física que o QR dispensa.
  // ═══════════════════════════════════════════════════════════════════════
  const activateProductForQr = useCallback(
    async (productId: string) => {
      const product = productRows.find((p) => p.id === productId);
      if (!product) return;
      if (product.status !== 'NAO_PROGRAMADO') {
        addToast('Este produto já está disponível ou ativado.', 'error');
        return;
      }

      const { error: updateError } = await supabase
        .from('products')
        .update({ status: 'DISPONIVEL' })
        .eq('id', productId);

      if (updateError) {
        console.error('Falha ao disponibilizar produto para QR Code:', updateError);
        addToast(`Não foi possível disponibilizar o produto: ${updateError.message}`, 'error');
        return;
      }

      setProductRows((prev) => prev.map((p) => (p.id === productId ? { ...p, status: 'DISPONIVEL' } : p)));

      // Mesma atualização de contadores do lote que a gravação NFC faz,
      // para que Lotes continue mostrando disponível/utilizada corretas
      // independente do produto ter sido liberado via chip ou via QR.
      if (product.lot_id) {
        const lot = lotRows.find((l) => l.id === product.lot_id);
        if (lot) {
          const usedQuantity = (lot.used_quantity || 0) + 1;
          const availableQuantity = Math.max(0, (lot.available_quantity || 0) - 1);
          const { error: lotUpdateError } = await supabase
            .from('lots')
            .update({ used_quantity: usedQuantity, available_quantity: availableQuantity })
            .eq('id', lot.id);
          if (!lotUpdateError) {
            setLotRows((prev) => prev.map((l) => (l.id === lot.id ? { ...l, used_quantity: usedQuantity, available_quantity: availableQuantity } : l)));
          }
        }
      }

      await addLog(
        'Edição',
        'Product',
        productId,
        `Produto ${product.internal_code} disponibilizado para ativação via QR Code (código ${product.code}), sem gravação de chip NFC.`
      );
      addToast('Produto disponibilizado — o QR Code já pode ser impresso e ativado.', 'success');
    },
    [productRows, lotRows, addLog, addToast]
  );

  // ═══════════════════════════════════════════════════════════════════════
  // CONFIGURAÇÕES — URL base gravada nos chips NFC / QR Codes
  // ═══════════════════════════════════════════════════════════════════════
  const updateAppUrl = useCallback(
    async (url: string) => {
      const normalized = url.trim().replace(/\/$/, '');
      if (!normalized) {
        addToast('Informe uma URL válida.', 'error');
        return;
      }
      try {
        // eslint-disable-next-line no-new
        new URL(normalized);
      } catch {
        addToast('URL inválida — use o formato https://seu-dominio.com', 'error');
        return;
      }
      const previous = appUrl;
      const { error } = await supabase
        .from('app_settings')
        .upsert({ key: 'nfc_base_url', value: normalized, updated_at: new Date().toISOString() }, { onConflict: 'key' });
      if (error) {
        console.error('Falha ao salvar URL de gravação:', error);
        addToast(`Não foi possível salvar a URL: ${error.message}`, 'error');
        return;
      }
      setAppUrl(normalized);
      await addLog(
        'Edição',
        'System',
        'app_settings',
        `URL de gravação dos chips NFC alterada de "${previous}" para "${normalized}". Produtos gravados a partir de agora usam a nova URL.`
      );
      addToast('URL de gravação atualizada com sucesso.', 'success');
    },
    [appUrl, addLog, addToast]
  );

  // ═══════════════════════════════════════════════════════════════════════
  // NOTIFICAÇÕES (admin → cliente)
  // ═══════════════════════════════════════════════════════════════════════
  const updateNotification = useCallback(
    async (id: string, data: Partial<Notification>) => {
      const patch: Record<string, any> = {};
      if (data.status !== undefined) patch.status = data.status;
      if (data.resolvedAt !== undefined) patch.resolved_at = data.resolvedAt;
      if (data.openedAt !== undefined) patch.opened_at = data.openedAt;
      const { error } = await supabase.from('admin_notifications').update(patch).eq('id', id);
      if (error) {
        console.error('Falha ao atualizar notificação:', error);
        return;
      }
      setNotifRows((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
    },
    []
  );

  const deleteNotification = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('admin_notifications').delete().eq('id', id);
      if (error) {
        console.error('Falha ao excluir notificação:', error);
        addToast(`Não foi possível excluir a notificação: ${error.message}`, 'error');
        return;
      }
      setNotifRows((prev) => prev.filter((n) => n.id !== id));
      await addLog('Exclusão', 'Notification', id, 'Notificação removida do painel.');
      addToast('Notificação excluída.', 'success');
    },
    [addLog, addToast]
  );

  const sendNotification = useCallback(
    async (title: string, message: string, channel: Notification['channel'], customerId?: string, productId?: string) => {
      const row = {
        user_id: customerId || null,
        product_id: productId || null,
        title,
        message,
        channel,
        sent_at: new Date().toISOString(),
        status: 'Enviado',
        trigger: 'manual',
      };
      const { data: inserted, error } = await supabase.from('admin_notifications').insert(row).select().single();
      if (error || !inserted) {
        console.error('Falha ao enviar notificação:', error);
        addToast(`Não foi possível enviar a notificação: ${error?.message || 'erro desconhecido'}`, 'error');
        return;
      }
      setNotifRows((prev) => [inserted, ...prev]);
      await addLog('Cadastro', 'Notification', inserted.id, `Notificação enviada via ${channel}.`);
      addToast('Notificação enviada com sucesso.', 'success');
    },
    [addLog, addToast]
  );

  // ═══════════════════════════════════════════════════════════════════════
  // AIRNEXT GOOGLE — escaneamentos (QR + NFC) por plaquinha
  // Vêm da função google_scan_stats (sql/11_google_escaneamentos.sql). Se o banco
  // ainda não tem a migração, fica tudo zerado sem derrubar o painel.
  // ═══════════════════════════════════════════════════════════════════════
  const [googleScanRows, setGoogleScanRows] = useState<{ product_id: string; total: number; last_7d: number; last_30d: number; nfc: number; qr: number; last_at: string | null }[]>([]);

  const reloadGoogleScans = useCallback(async () => {
    const { data, error } = await supabase.rpc('google_scan_stats', { p_daily: false });
    if (error) { console.warn('Escaneamentos Google indisponíveis (rode sql/11_google_escaneamentos.sql):', error.message); return; }
    setGoogleScanRows((data as any[]) ?? []);
  }, []);

  useEffect(() => {
    if (!user) return;
    reloadGoogleScans();
  }, [user, reloadGoogleScans]);

  // Atualização leve dos acessos (Analytics) — não dispara a tela de loading
  // global do painel como o reloadAll faz.
  const reloadVisits = useCallback(async () => {
    const { data, error } = await supabase
      .from('visits')
      .select('id, product_id, type, action, city, device, created_at')
      .order('created_at', { ascending: false })
      .limit(5000);
    if (error) { console.warn('Falha ao atualizar acessos:', error.message); return; }
    setVisitRows(data || []);
  }, []);

  // Atualização leve de produtos + lotes (sem a tela de loading global): usada quando
  // um cliente ativa um produto e o painel precisa mostrar o novo status na hora.

  // ---------------------------------------------------------------------------
  // VINCULAR PRODUTOS — une produtos entre si (não mexe no cliente).
  //
  //  • Principal: produto ATIVO, em nome de um cliente e que não esteja vinculado a outro.
  //  • Vinculado: produto livre (DISPONIVEL, sem cliente). Fica ATIVO sem dono e com linked_to = principal.
  //    Ao escanear/aproximar, a resolução pública passa pelo principal (ver sql/29_vincular_produtos.sql):
  //    perfil, link do Google, bloqueio e validade são sempre os do principal.
  //  • Sem dono, o vinculado não aparece na área do cliente nem pode ser ativado por código.
  //  • Desvincular devolve o produto para "Disponível" (mesmo estado de quando sai do cliente).
  // ---------------------------------------------------------------------------
  const linkProducts = useCallback(
    async (primaryId: string, childIds: string[]): Promise<boolean> => {
      const primary = productRows.find((p) => p.id === primaryId);
      if (!primary) {
        addToast('Produto principal não encontrado.', 'error');
        return false;
      }
      if (primary.status !== 'ATIVO' || !primary.user_id) {
        addToast('O produto principal precisa estar ativado em nome de um cliente.', 'error');
        return false;
      }
      if (primary.linked_to) {
        addToast('Esse produto já está vinculado a outro. Escolha o produto principal.', 'error');
        return false;
      }

      const hasChildren = (id: string) => productRows.some((p) => p.linked_to === id);
      const eligible = childIds
        .map((id) => productRows.find((p) => p.id === id))
        .filter(
          (p): p is ProductRow =>
            !!p && p.id !== primaryId && p.status === 'DISPONIVEL' && !p.user_id && !p.linked_to && !hasChildren(p.id)
        );
      if (eligible.length === 0) {
        addToast('Nenhum dos produtos escolhidos está livre para vincular.', 'error');
        return false;
      }

      const activatedAt = primary.activated_at || new Date().toISOString();
      const done: ProductRow[] = [];
      const failed: string[] = [];

      for (const child of eligible) {
        const patch: Record<string, any> = { linked_to: primaryId, status: 'ATIVO', user_id: null, activated_at: activatedAt, expires_at: null };
        if (child.product_line === 'GOOGLE' && primary.redirect_url) patch.redirect_url = primary.redirect_url;
        const { data, error } = await supabase
          .from('products')
          .update(patch)
          .eq('id', child.id)
          .eq('status', 'DISPONIVEL')
          .is('user_id', null)
          .is('linked_to', null)
          .select('id');
        if (error || !data || data.length === 0) {
          console.error('Falha ao vincular produto:', error);
          failed.push(`${child.code || child.id}${error ? ` (${error.message})` : ''}`);
          continue;
        }
        done.push(child);
        setProductRows((prev) => prev.map((p) => (p.id === child.id ? { ...p, ...patch } : p)));
      }

      // Contadores do lote: cada produto vinculado sai de "disponível" e passa a "usado".
      const perLot = new Map<string, number>();
      done.forEach((c) => c.lot_id && perLot.set(c.lot_id, (perLot.get(c.lot_id) || 0) + 1));
      for (const [lotId, n] of perLot) await adjustLotCounters(lotId, { used: n, available: -n });

      if (done.length > 0) {
        await addLog('Edição', 'Product', primaryId, `${done.length} produto(s) vinculado(s) a ${primary.code}: ${done.map((c) => c.code).join(', ')}.`);
      }
      if (failed.length > 0) addToast(`Não foi possível vincular: ${failed.join('; ')}`, 'error');
      if (done.length > 0) addToast(done.length === 1 ? 'Produto vinculado com sucesso.' : `${done.length} produtos vinculados com sucesso.`, 'success');
      return done.length > 0;
    },
    [productRows, adjustLotCounters, addLog, addToast]
  );

  const unlinkProduct = useCallback(
    async (childId: string): Promise<boolean> => {
      const child = productRows.find((p) => p.id === childId);
      if (!child || !child.linked_to) {
        addToast('Esse produto não está vinculado.', 'info');
        return false;
      }
      const patch: Record<string, any> = { linked_to: null, status: 'DISPONIVEL', user_id: null, activated_at: null, expires_at: null };
      if (child.product_line === 'GOOGLE') patch.redirect_url = null;

      const { error } = await supabase.from('products').update(patch).eq('id', childId);
      if (error) {
        console.error('Falha ao desvincular produto:', error);
        addToast(`Não foi possível desvincular o produto: ${error.message}`, 'error');
        return false;
      }
      setProductRows((prev) => prev.map((p) => (p.id === childId ? { ...p, ...patch } : p)));
      if (child.status !== 'DISPONIVEL') await adjustLotCounters(child.lot_id, { used: -1, available: 1 });

      await addLog('Edição', 'Product', childId, `Produto ${child.code} desvinculado do principal e devolvido para Disponível.`);
      addToast('Produto desvinculado: voltou para Disponível.', 'success');
      return true;
    },
    [productRows, adjustLotCounters, addLog, addToast]
  );

  const refreshProducts = useCallback(async () => {
    const [prodRes, lotRes] = await Promise.all([
      supabase.from('products').select(PRODUCT_SELECT_LINK).order('created_at', { ascending: false }),
      supabase.from('lots').select('*').order('created_at', { ascending: false }),
    ]);
    if (!prodRes.error && prodRes.data) setProductRows(prodRes.data as unknown as ProductRow[]);
    else if (prodRes.error) {
      const noLink = await supabase.from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false });
      if (!noLink.error && noLink.data) setProductRows(noLink.data as unknown as ProductRow[]);
    }
    if (!lotRes.error && lotRes.data) setLotRows(lotRes.data);
  }, []);

  const googleScans = useMemo(() => {
    const m: Record<string, { total: number; last7: number; last30: number; nfc: number; qr: number; lastAt?: string }> = {};
    googleScanRows.forEach((r) => {
      m[r.product_id] = { total: Number(r.total) || 0, last7: Number(r.last_7d) || 0, last30: Number(r.last_30d) || 0, nfc: Number(r.nfc) || 0, qr: Number(r.qr) || 0, lastAt: r.last_at || undefined };
    });
    return m;
  }, [googleScanRows]);

  return {
    user,
    loading,
    customers,
    products,
    lots,
    notifications,
    renewals,
    logs,
    nfcRecords,
    toasts,
    stats,
    monthlyStats,
    growthMapData,
    visits,
    updateCustomer,
    changeCustomerStatus,
    deleteCustomer,
    addCustomerNote,
    createProduct,
    deleteProduct,
    duplicateProduct,
    transferProduct,
    renewProduct,
    blockProduct,
    createLot,
    updateLot,
    deleteLot,
    programNFC,
    resetProductProgramming,
    clearFailedProgrammingRecords,
    activateProductForQr,
    createGoogleLot,
    deleteGoogleLot,
    setGoogleRedirect,
    duplicateGoogleProduct,
    transferGoogleProduct,
    moveGoogleProduct,
    moveProduct,
    moveProductToLot,
    linkProducts,
    unlinkProduct,
    googleScans,
    reloadGoogleScans,
    reloadVisits,
    refreshProducts,
    updateNotification,
    sendNotification,
    deleteNotification,
    appUrl,
    updateAppUrl,
    addLog,
    addToast,
    removeToast,
    reload: reloadAll,
  };
}
