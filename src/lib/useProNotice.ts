import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { markProNotificationsSeen, type ProRequest } from './proSubscription';
import { notifySystem, playAlert } from './alertSound';

/** Mantido por compatibilidade: agora toca o som oficial do AirNext (/sounds/notificacao.mp3). */
export const playProChime = () => playAlert();

/** Avisos do Pro do cliente: pedidos aprovados/recusados que ele ainda não viu. Atualiza em tempo real + a cada 20 s. */
export function useProNotice(userId?: string | null) {
  const [items, setItems] = useState<ProRequest[]>([]);
  const played = useRef<Set<string>>(new Set());

  const refresh = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase.from('pro_requests').select('*').eq('user_id', userId).is('user_seen_at', null).in('status', ['approved', 'rejected']).order('decided_at', { ascending: false });
    if (error) return;
    const rows = (data ?? []) as ProRequest[];
    setItems(rows);
    // Esquece o que já saiu da lista: se o admin reenviar o aviso, ele toca de novo.
    const ids = new Set(rows.map(r => r.id));
    played.current.forEach(id => { if (!ids.has(id)) played.current.delete(id); });
    const fresh = rows.filter(r => !played.current.has(r.id));
    if (fresh.length) {
      fresh.forEach(r => played.current.add(r.id));
      const f = fresh[0];
      playAlert({ kind: 'success' }); // som do painel do cliente (cha-ching)
      notifySystem(f.status === 'approved' ? 'AirNext Pro ativado' : 'Pedido do Pro não aprovado', f.profile_label || (f.status === 'approved' ? 'Seu perfil agora é Pro.' : 'Veja o motivo no painel.'), `pro-${f.id}`);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    void refresh();
    const ch = supabase.channel(`pro-notice-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_requests', filter: `user_id=eq.${userId}` }, () => { void refresh(); })
      .subscribe((status: string) => { if (status === 'SUBSCRIBED') void refresh(); });
    const t = window.setInterval(() => { void refresh(); }, 20000);
    const vis = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('online', vis);
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', vis); window.removeEventListener('online', vis); void supabase.removeChannel(ch); };
  }, [userId, refresh]);

  const dismiss = useCallback(async () => { setItems([]); await markProNotificationsSeen(); }, []);
  return { items, dismiss };
}
