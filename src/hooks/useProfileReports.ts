import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { ProfileReport, ReportStatus } from '@/lib/profileReports';

export type ReportPatch = Partial<Pick<ProfileReport, 'status' | 'admin_notes' | 'seen' | 'reviewed_at'>>;

/** Denúncias de perfis (admin), com tempo real: chama onNew quando chega uma nova. */
export function useProfileReports(onNew?: (r: ProfileReport) => void) {
  const [items, setItems] = useState<ProfileReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const known = useRef<Set<string>>(new Set());
  const cb = useRef(onNew); cb.current = onNew;

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from('profile_reports').select('*').order('created_at', { ascending: false }).limit(1000);
    if (err) { setError(err.message); setLoading(false); return; }
    setError(null);
    const list = (data ?? []) as ProfileReport[];
    list.forEach(r => known.current.add(r.id));
    setItems(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const ch = supabase.channel('admin-profile-reports')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profile_reports' }, (p) => {
        if (p.eventType === 'INSERT') {
          const r = p.new as ProfileReport;
          if (known.current.has(r.id)) return;
          known.current.add(r.id);
          setItems(prev => [r, ...prev]);
          cb.current?.(r);
        } else if (p.eventType === 'UPDATE') {
          const r = p.new as ProfileReport;
          setItems(prev => prev.map(x => (x.id === r.id ? r : x)));
        } else if (p.eventType === 'DELETE') {
          const id = (p.old as { id: string }).id;
          setItems(prev => prev.filter(x => x.id !== id));
        }
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load]);

  const update = useCallback(async (id: string, fields: ReportPatch) => {
    setItems(prev => prev.map(r => (r.id === id ? { ...r, ...fields } as ProfileReport : r)));
    const { error: err } = await supabase.from('profile_reports').update(fields).eq('id', id);
    if (err) { setError(err.message); load(); }
  }, [load]);

  const setStatus = useCallback((id: string, status: ReportStatus) =>
    update(id, { status, seen: true, reviewed_at: status === 'pendente' ? null : new Date().toISOString() }), [update]);

  const markSeen = useCallback(async (ids: string[]) => {
    if (!ids.length) return;
    setItems(prev => prev.map(r => (ids.includes(r.id) ? { ...r, seen: true } : r)));
    const { error: err } = await supabase.from('profile_reports').update({ seen: true }).in('id', ids);
    if (err) { setError(err.message); load(); }
  }, [load]);

  const remove = useCallback(async (id: string) => {
    setItems(prev => prev.filter(r => r.id !== id));
    const { error: err } = await supabase.from('profile_reports').delete().eq('id', id);
    if (err) { setError(err.message); load(); }
  }, [load]);

  const unseen = items.filter(r => !r.seen).length;
  return { items, loading, error, unseen, update, setStatus, markSeen, remove, reload: load };
}
