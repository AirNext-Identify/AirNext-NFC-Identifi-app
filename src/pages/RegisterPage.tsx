import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, User, Loader2, ArrowRight, Eye, EyeOff } from 'lucide-react';
import GoogleButton from '../components/auth/GoogleButton';
import { AuthShell, AuthDivider, AuthError } from '../components/auth/AuthShell';
import AppleTermsDialog from '../components/legal/AppleTermsDialog';
import { recordConsents } from '../lib/consents';
import { supabase } from '../lib/supabase';
import { splitFullName } from '../lib/account';

/** Traduz o erro do Supabase Auth numa mensagem clara (antes todo erro virava "e-mail já cadastrado"). */
function registerErrorMessage(err: any): string {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  const low = msg.toLowerCase();
  if (code === 'user_already_exists' || low.includes('already registered'))
    return 'Este e-mail já está cadastrado. Entre na sua conta ou recupere a senha.';
  if (code === 'over_email_send_rate_limit' || low.includes('email rate limit'))
    return 'O limite de envio de e-mails foi atingido. Aguarde alguns minutos e tente de novo.';
  if (code === 'over_request_rate_limit' || err?.status === 429)
    return 'Muitas tentativas seguidas. Aguarde um pouco e tente novamente.';
  if (code === 'weak_password' || low.includes('password'))
    return 'A senha não atende às regras de segurança. Use uma senha mais forte (letras, números e símbolos).';
  if (code === 'email_address_invalid' || (low.includes('email') && low.includes('invalid')))
    return 'E-mail inválido. Confira o endereço digitado.';
  if (code === 'signup_disabled' || low.includes('signups not allowed'))
    return 'O cadastro por e-mail está desativado no momento. Use o Google ou fale com a AirNext.';
  if (low.includes('sending confirmation email') || low.includes('error sending'))
    return 'Não foi possível enviar o e-mail de confirmação. Tente de novo em alguns minutos.';
  if (low.includes('database error'))
    return 'Erro ao salvar a conta no servidor. Fale com a AirNext pelo WhatsApp.';
  return `Não foi possível criar a conta${msg ? ` (${msg})` : ''}.`;
}

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  // Depois do cadastro sem sessão (conta exige confirmar o e-mail): e-mail para onde o link foi enviado.
  const [sentTo, setSentTo] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  // Qual ação está esperando o "concordar" do balão de termos.
  const [askTerms, setAskTerms] = useState<null | 'google' | 'email'>(null);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const { register, loginWithGoogle } = useAuth();
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  // Preserva o "next" (ex.: /ativar/AIR-XXXXXXXX) vindo de /n/:uuid ou /a/:code.
  const next = searchParams.get('next');

  const pwStrength = pw.length === 0 ? 0 : pw.length < 6 ? 1 : pw.length < 10 ? 2 : 3;
  const strengthLabel = ['', 'Fraca', 'Boa', 'Forte'][pwStrength];
  const strengthColor = ['', 'bg-[#ff453a]', 'bg-[#FF8A1F]', 'bg-[#30d158]'][pwStrength];

  // Passo 1 do e-mail: confere os campos. Só depois abre o balão de termos.
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) return setError('Informe seu nome.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('E-mail inválido. Confira o endereço digitado.');
    if (pw.length < 6) return setError('A senha deve ter no mínimo 6 caracteres.');
    setAskTerms('email');
  };

  const createWithEmail = async (marketing: boolean) => {
    setBusy(true);
    try {
      const { first, last } = splitFullName(name);
      const data = await register(name.trim(), email.trim(), pw, {
        firstName: first, lastName: last, phone: '', age: null, managedBy: 'self', managerName: '',
      }, { marketing });
      // Com "confirmar e-mail" ligado, o Supabase não dá erro para e-mail já existente: devolve um usuário sem identidades.
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setError('Este e-mail já está cadastrado. Entre na sua conta ou recupere a senha.');
        return;
      }
      const userId = data?.user?.id;
      if (userId && data?.session) {
        await recordConsents(userId, [
          { type: 'privacy_policy', accepted: true },
          { type: 'terms_of_use', accepted: true },
          { type: 'marketing', accepted: marketing },
        ]);
        nav(next || '/comecar');
        return;
      }
      // Sem sessão = a conta exige confirmação por e-mail. Guarda o aceite para gravar no primeiro login.
      try {
        sessionStorage.setItem('airnext:pending_consents', JSON.stringify({ privacy: true, terms: true, marketing, at: Date.now() }));
      } catch { /* sem sessionStorage: o aceite será pedido de novo no primeiro login */ }
      setSentTo(email.trim());
      setCooldown(60);
      setResendMsg('');
    } catch (err) {
      console.error('[register]', err);
      setError(registerErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const continueWithGoogle = async (marketing: boolean) => {
    setGoogleBusy(true);
    try {
      sessionStorage.setItem('airnext:pending_consents', JSON.stringify({ privacy: true, terms: true, marketing, at: Date.now() }));
      await loginWithGoogle('register');
    } catch {
      setError('Não foi possível continuar com o Google. Tente novamente.');
      setGoogleBusy(false);
    }
  };

  // "concordar" no balão: executa a ação que estava esperando.
  const onAccept = async ({ marketing }: { marketing: boolean }) => {
    const what = askTerms;
    setAskTerms(null);
    if (what === 'google') await continueWithGoogle(marketing);
    else if (what === 'email') await createWithEmail(marketing);
  };

  const resend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setResendMsg('');
    try {
      const { error: resendErr } = await supabase.auth.resend({ type: 'signup', email: sentTo, options: { emailRedirectTo: `${window.location.origin}/confirmado` } });
      if (resendErr) throw resendErr;
      setResendMsg('E-mail reenviado! Confira a caixa de entrada e o spam.');
      setCooldown(60);
    } catch (err) {
      console.error('[register:resend]', err);
      setResendMsg(registerErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  // Tela "confirme seu e-mail": aparece no lugar do formulário assim que a conta é criada.
  if (sentTo) {
    const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : '/login';
    return (
      <AuthShell title="Confirme seu e-mail" subtitle="Falta só um passo para ativar sua conta">
        <div className="space-y-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-ap-btn/15 ring-1 ring-ap-btn/40">
            <Mail className="h-8 w-8 text-ap-link" />
          </div>
          <p className="text-[15px] leading-relaxed text-[#d1d1d6]">
            Enviamos um link de confirmação para<br />
            <strong className="break-all text-white">{sentTo}</strong>
          </p>
          <ol className="space-y-3 text-left text-[14px] text-[#a1a1a6]">
            <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[12px] font-semibold text-white">1</span>Abra o e-mail que enviamos (veja também o spam e as promoções).</li>
            <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[12px] font-semibold text-white">2</span>Toque no link para confirmar o seu e-mail.</li>
            <li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-[12px] font-semibold text-white">3</span>Pronto: você entra direto na sua conta AirNext.</li>
          </ol>
          {resendMsg && <p role="status" className="text-[13px] text-[#a1a1a6]">{resendMsg}</p>}
          <div className="space-y-3">
            <Link to={loginHref} className="apple-btn">Já confirmei, entrar <ArrowRight className="h-4 w-4" /></Link>
            <button type="button" onClick={resend} disabled={cooldown > 0 || resending} className="w-full text-sm text-ap-link disabled:text-[#636366]">
              {resending ? 'Reenviando...' : cooldown > 0 ? `Reenviar e-mail (${cooldown}s)` : 'Não recebi, reenviar e-mail'}
            </button>
            <button type="button" onClick={() => { setSentTo(''); setResendMsg(''); }} className="w-full text-sm text-[#a1a1a6]">
              Usar outro e-mail
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Crie sua conta grátis" subtitle="Leva menos de um minuto" maxWidth="max-w-md">
      <GoogleButton onClick={() => { setError(''); setAskTerms('google'); }} busy={googleBusy} label="Continuar com o Google" />
      <AuthDivider>ou use seu e-mail</AuthDivider>

      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <AuthError>{error}</AuthError>}

        <div>
          <label className="apple-label" htmlFor="reg-name">Seu nome</label>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#636366]" aria-hidden="true" />
            <input id="reg-name" type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} required className="apple-input pl-11" placeholder="Como você quer ser chamado" />
          </div>
        </div>

        <div>
          <label className="apple-label" htmlFor="reg-email">E-mail</label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#636366]" aria-hidden="true" />
            <input id="reg-email" type="email" autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} required className="apple-input pl-11" placeholder="seu@email.com" />
          </div>
        </div>

        <div>
          <label className="apple-label" htmlFor="reg-pw">Senha</label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#636366]" aria-hidden="true" />
            <input id="reg-pw" type={show ? 'text' : 'password'} autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} required className="apple-input pl-11 pr-11" placeholder="Mínimo 6 caracteres" />
            <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'} className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-[#636366] transition-colors hover:text-white">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {pw.length > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                <div className={`h-full ${strengthColor} transition-all duration-300`} style={{ width: `${pwStrength * 33.3}%` }} />
              </div>
              <span className="text-[10px] font-semibold text-[#a1a1a6]">{strengthLabel}</span>
            </div>
          )}
        </div>

        <button type="submit" disabled={busy} className="apple-btn">
          {busy ? <><Loader2 className="h-4 w-4 animate-spin" />Criando...</> : <>Criar conta <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#a1a1a6]">
        Já tem conta?{' '}
        <Link to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="apple-link">Entrar</Link>
      </p>

      <AppleTermsDialog open={askTerms !== null} onAccept={onAccept} onCancel={() => setAskTerms(null)} />
    </AuthShell>
  );
}
