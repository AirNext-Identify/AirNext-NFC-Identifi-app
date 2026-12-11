import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { fetchMyProRequests, fetchProPlans, markProNotificationsSeen, syncMyPro, type ProPlan, type ProRequest } from '../lib/proSubscription';

/** Plano Pro de cada perfil do cliente + pedidos dele; atualiza sozinho quando o admin decide. */
export function useProPlans(userId?: string, productCount = 0) {
  const [plans, setPlans] = useState<Record<string, ProPlan>>({});
  const [requests, setRequests] = useState<ProRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  const reload = useCallback(async () => {
    if (!userId) return;
    const [p, r] = await Promise.all([fetchProPlans(), fetchMyProRequests()]);
    setPlans(p.plans); setMissing(p.missing); setRequests(r); setLoading(false);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let off = false;
    void (async () => { await syncMyPro(); if (!off) await reload(); })();
    const ch = supabase.channel(`pro-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_requests', filter: `user_id=eq.${userId}` }, () => { void reload(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_subscriptions', filter: `user_id=eq.${userId}` }, () => { void reload(); })
      .subscribe();
    return () => { off = true; void supabase.removeChannel(ch); };
  }, [userId, productCount, reload]);

  const markSeen = useCallback(async () => { await markProNotificationsSeen(); void reload(); }, [reload]);
  return { plans, requests, loading, missing, reload, markSeen };
}
