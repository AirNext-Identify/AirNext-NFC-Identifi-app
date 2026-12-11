import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  fetchMyRequests, friendlyError,
  type VerificationEvent, type VerificationRequest,
} from '@/lib/verification';

/** Solicitações de UM perfil (lado do cliente). RLS só devolve as do próprio dono. */
export function useMyVerification(productId: string | undefined) {
  const [items, setItems] = useState<VerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!productId) { setItems([]); setLoading(false); return; }
    const res = await fetchMyRequests(productId);
    setItems(res.items);
    setError(res.error ?? null);
    setLoading(false);
  }, [productId]);

  useEffect(() => { setLoading(true); void load(); }, [load]);

  // Se o admin decidir enquanto a tela está aberta, atualiza sozinho.
  useEffect(() => {
    if (!productId) return;
    const ch = supabase.channel(`my-verification-${productId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'verification_requests', filter: `product_id=eq.${productId}` }, () => { void load(); })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [productId, load]);

  return { items, latest: items[0] ?? null, loading, error, reload: load };
}

/** Painel admin: todas as solicitações, histórico e perfis com selo, com tempo real. */
export function useVerificationAdmin(onNew?: (r: VerificationRequest) => void) {
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [events, setEvents] = useState<VerificationEvent[]>([]);
  const [verifiedIds, setVerifiedIds] = useState<Record<string, string | null>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const known = useRef<Set<string>>(new Set());
  const cb = useRef(onNew); cb.current = onNew;

  const load = useCallback(async () => {
    const [reqRes, evRes, verRes] = await Promise.all([
      supabase.from('verification_requests').select('*').order('created_at', { ascending: false }).limit(1000),
      supabase.from('verification_events').select('*').order('created_at', { ascending: false }).limit(1000),
      supabase.from('products').select('id, verified_at').eq('verified', true),
    ]);
    const err = reqRes.error || evRes.error || verRes.error;
    if (err) { setError(friendlyError(err)); setLoading(false); return; }
    setError(null);
    const list = (reqRes.data ?? []) as VerificationRequest[];
    list.forEach(r => known.current.add(r.id));
    setRequests(list);
    setEvents((evRes.data ?? []) as VerificationEvent[]);
    setVerifiedIds(Object.fromEntries((verRes.data ?? []).map((p: any) => [p.id, p.verified_at ?? null])));
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    const ch = supabase.channel('admin-verification-requests')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'verification_requests' }, (p) => {
        if (p.eventType === 'INSERT') {
          const r = p.new as VerificationRequest;
          if (!known.current.has(r.id)) { known.current.add(r.id); cb.current?.(r); }
        }
        void load();
      }).subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [load]);

  const pending = requests.filter(r => r.status === 'pending').length;
  return { requests, events, verifiedIds, loading, error, pending, reload: load };
}

/** Selo + histórico de UM perfil, para o painel do produto no admin. */
export function useProductVerificationAdmin(productId: string) {
  const [verified, setVerified] = useState(false);
  const [events, setEvents] = useState<VerificationEvent[]>([]);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [p, e, r] = await Promise.all([
      supabase.from('products').select('verified').eq('id', productId).maybeSingle(),
      supabase.from('verification_events').select('*').eq('product_id', productId).order('created_at', { ascending: false }).limit(30),
      supabase.from('verification_requests').select('id').eq('product_id', productId).eq('status', 'pending').maybeSingle(),
    ]);
    // Banco sem a migração 34: a coluna/tabela não existe.
    const err = p.error || e.error;
    if (err) { setError(friendlyError(err)); setLoading(false); return; }
    setError(null);
    setVerified(!!p.data?.verified);
    setEvents((e.data ?? []) as VerificationEvent[]);
    setPendingId((r.data as any)?.id ?? null);
    setLoading(false);
  }, [productId]);

  useEffect(() => { setLoading(true); void load(); }, [load]);
  return { verified, events, pendingId, loading, error, reload: load };
}
