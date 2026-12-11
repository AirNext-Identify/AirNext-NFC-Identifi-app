import type { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from './supabase';

export const ACCOUNT_NOT_FOUND_MESSAGE = 'Essa conta não existe. Faça um novo cadastro para continuar.';

const GOOGLE_INTENT_KEY = 'airnext:google_intent';
const NEW_ACCOUNT_WINDOW_MS = 10_000;

/** Só responde true quando o banco confirma que o e-mail não tem conta (sql/40_conta_existe.sql). */
export async function accountIsMissing(email: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('account_exists', { p_email: email.trim() });
  return !error && data === false;
}

export function setGoogleIntent(intent: 'login' | 'register') {
  try {
    sessionStorage.setItem(GOOGLE_INTENT_KEY, intent);
  } catch {
    /* sem sessionStorage */
  }
}

export function clearGoogleIntent() {
  try {
    sessionStorage.removeItem(GOOGLE_INTENT_KEY);
  } catch {
    /* sem sessionStorage */
  }
}

export function isGoogleLoginAttempt(): boolean {
  try {
    return sessionStorage.getItem(GOOGLE_INTENT_KEY) === 'login';
  } catch {
    return false;
  }
}

/** O Google cria a conta no próprio login: nesse caso a criação e o primeiro acesso têm o mesmo horário. */
export function wasJustCreatedByGoogle(user: SupabaseUser): boolean {
  if (user.app_metadata?.provider !== 'google' || !user.last_sign_in_at) return false;
  return Math.abs(Date.parse(user.last_sign_in_at) - Date.parse(user.created_at)) < NEW_ACCOUNT_WINDOW_MS;
}
