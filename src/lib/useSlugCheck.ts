import { useEffect, useRef, useState } from 'react';

import { supabase } from './supabase';
import { SLUG_ERRORS, isValidSlug } from './freeBio';

export type SlugCheck = 'idle' | 'checking' | 'ok' | 'bad';

/** Confere em tempo real se o endereço (link) da página está livre. Mesma regra do banco (`check_slug_available`). */
export function useSlugCheck(slug: string): { check: SlugCheck; reason: string } {
  const [check, setCheck] = useState<SlugCheck>('idle');
  const [reason, setReason] = useState('');
  const seq = useRef(0);

  useEffect(() => {
    if (!slug) { setCheck('idle'); setReason(''); return; }
    if (!isValidSlug(slug)) { setCheck('bad'); setReason(slug.length < 3 ? 'Use pelo menos 3 caracteres.' : SLUG_ERRORS.INVALID_SLUG); return; }
    setCheck('checking');
    setReason('');
    const my = ++seq.current;
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc('check_slug_available', { p_slug: slug });
      if (my !== seq.current) return;
      if (error) { setCheck('idle'); setReason(''); return; } // sem a função no banco: valida na hora de criar
      if (data?.available) { setCheck('ok'); setReason(''); }
      else { setCheck('bad'); setReason(SLUG_ERRORS[data?.reason as string] || SLUG_ERRORS.SLUG_TAKEN); }
    }, 400);
    return () => clearTimeout(t);
  }, [slug]);

  return { check, reason };
}
