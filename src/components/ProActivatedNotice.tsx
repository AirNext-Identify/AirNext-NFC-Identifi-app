import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart3, Check, Crown, FileText, Infinity as InfinityIcon, Nfc, Palette, QrCode, X, Share2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useProNotice } from '@/lib/useProNotice';
import { notifySystem, playAlert } from '@/lib/alertSound';
import { fmtDate, openReceiptForRequest } from '@/lib/proSubscription';

/**
 * Aviso de ativação, em qualquer página (não só no painel):
 *  • AirNext Pro aprovado pela equipe → "Seu Pro está ativo"
 *  • Produto ativado (pelo cliente ou pela AirNext) → "Seu produto está ativo"
 * Tempo real (Supabase) + checagem a cada 20 s + ao voltar para a aba, então aparece assim que acontece.
 * Pedido recusado continua como aviso simples no topo.
 */

const CONFETTI = ['#0a84ff', '#5ac8fa', '#ffd60a', '#ff6b8a', '#ffffff', '#a78bfa'];
const CSS = `
@keyframes acRise{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
@keyframes acFade{from{opacity:0}to{opacity:1}}
@keyframes acPop{0%{transform:scale(.5);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}
@keyframes acRing{0%{transform:scale(.8);opacity:.5}100%{transform:scale(1.7);opacity:0}}
@keyframes acFall{0%{transform:translate3d(0,-20px,0) rotate(0);opacity:0}10%{opacity:1}100%{transform:translate3d(var(--dx),480px,0) rotate(var(--rot));opacity:0}}
.ac-back{animation:acFade .25s ease-out both}
.ac-sheet{animation:acRise .5s cubic-bezier(.2,.85,.25,1) both}
.ac-seal{animation:acPop .6s cubic-bezier(.2,.9,.3,1.2) .15s both}
.ac-ring{animation:acRing 1.8s ease-out .35s 2 both}
.ac-bit{position:absolute;top:0;width:8px;height:14px;border-radius:2px;opacity:0;animation:acFall 2.8s cubic-bezier(.25,.6,.4,1) forwards}
@media (prefers-reduced-motion:reduce){.ac-back,.ac-sheet,.ac-seal{animation:none}.ac-ring,.ac-bit{display:none}}
`;

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 30 }, (_, i) => ({
    left: `${(i * 97) % 100}%`, delay: `${((i * 53) % 90) / 100}s`, color: CONFETTI[i % CONFETTI.length],
    dx: `${((i * 37) % 120) - 60}px`, rot: `${((i * 71) % 720) - 360}deg`, w: i % 3 === 0 ? 6 : 8,
  })), []);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden">
      {bits.map((b, i) => <span key={i} className="ac-bit" style={{ left: b.left, width: b.w, background: b.color, animationDelay: b.delay, ['--dx' as string]: b.dx, ['--rot' as string]: b.rot }} />)}
    </div>
  );
}

/* ── Produto ativado ─────────────────────────────────────────────────────── */
interface ActivatedProduct { id: string; label: string; slug: string | null; kind: string }
const SEEN_KEY = 'airnext:activation-seen';
const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch { return []; } };
const markSeen = (id: string) => { try { localStorage.setItem(SEEN_KEY, JSON.stringify([id, ...readSeen().filter(x => x !== id)].slice(0, 60))); } catch { /* sem storage */ } };
const FRESH_MS = 15 * 60 * 1000; // só celebra ativações recentes (nada de aviso velho aparecendo do nada)

function useProductActivation(userId?: string | null, silent = false) {
  const [item, setItem] = useState<ActivatedProduct | null>(null);
  const announced = useRef<Set<string>>(new Set());
  const silentRef = useRef(silent);
  silentRef.current = silent;
  const enabled = true;

  const consider = useCallback((row: any) => {
    if (!row || row.status !== 'ATIVO' || !row.activated_at || !row.id) return;
    if (Date.now() - new Date(row.activated_at).getTime() > FRESH_MS) return;
    if (readSeen().includes(row.id) || announced.current.has(row.id)) return;
    announced.current.add(row.id);
    // Na tela de ativação o próprio fluxo já mostra o sucesso: só marca como visto, para não repetir depois.
    if (silentRef.current) { markSeen(row.id); return; }
    const pd = (row.profile_data || {}) as Record<string, unknown>;
    const label = String(pd.nomeEmpresa || pd.nome || '').trim() || String(row.product_type || 'Seu produto');
    setItem({ id: row.id, label, slug: row.slug ?? null, kind: String(row.product_type || '') });
    playAlert({ kind: 'success' });
    notifySystem('Produto ativado', `${label} já está no ar.`, `prod-${row.id}`);
  }, []);

  useEffect(() => {
    if (!userId || !enabled) return;
    let alive = true;
    const refresh = async () => {
      const since = new Date(Date.now() - FRESH_MS).toISOString();
      const { data } = await supabase.from('products').select('id, slug, status, product_type, activated_at, profile_data').eq('user_id', userId).eq('status', 'ATIVO').gte('activated_at', since).order('activated_at', { ascending: false }).limit(3);
      if (alive) (data ?? []).forEach(consider);
    };
    void refresh();
    const ch = supabase.channel(`prod-activated-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products', filter: `user_id=eq.${userId}` }, (payload: any) => { consider(payload.new); void refresh(); })
      .subscribe();
    const t = window.setInterval(() => { void refresh(); }, 20000);
    const vis = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', vis);
    return () => { alive = false; window.clearInterval(t); document.removeEventListener('visibilitychange', vis); void supabase.removeChannel(ch); };
  }, [userId, enabled, consider]);

  const dismiss = useCallback(() => { setItem(cur => { if (cur) markSeen(cur.id); return null; }); }, []);
  return { item, dismiss };
}

/* ── Painel ──────────────────────────────────────────────────────────────── */
const PRO_PERKS = [
  { Icon: InfinityIcon, label: 'Links e apps sem limite' },
  { Icon: Palette, label: 'Personalização completa' },
  { Icon: BarChart3, label: 'Insights de cada perfil' },
];
const PRODUCT_NEXT = [
  { Icon: Nfc, label: 'Aproxime o celular do produto para testar' },
  { Icon: QrCode, label: 'Ou escaneie o QR Code da placa' },
  { Icon: Share2, label: 'Compartilhe o link do perfil' },
];

const ink = '#0b1220';
const muted = '#5b6577';

function Sheet({ children, onClose, labelledBy }: { children: React.ReactNode; onClose: () => void; labelledBy: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className="ac-back dash-keep fixed inset-0 z-[110] flex items-end justify-center bg-[#050914]/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby={labelledBy} onClick={onClose}>
      <style>{CSS}</style>
      <div
        className="ac-sheet dash-keep relative max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-t-[32px] bg-white shadow-[0_-30px_80px_-30px_rgba(0,0,0,0.5)] sm:rounded-[32px]"
        style={{ color: ink, paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        onClick={e => e.stopPropagation()}
      >
        <Confetti />
        <button type="button" onClick={onClose} aria-label="Fechar" className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0071e3]" style={{ color: muted }}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="relative px-6 pb-6 pt-10 text-center">{children}</div>
      </div>
    </div>
  );
}

function Seal({ pro }: { pro: boolean }) {
  return (
    <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
      <span aria-hidden="true" className="ac-ring absolute inset-0 rounded-full" style={{ background: pro ? 'rgba(245,158,11,0.25)' : 'rgba(0,113,227,0.22)' }} />
      <span className="ac-seal relative flex h-24 w-24 items-center justify-center rounded-full" style={{ background: pro ? 'linear-gradient(145deg,#FFD65A,#F59E0B)' : 'linear-gradient(145deg,#2f8cff,#0071e3)', boxShadow: pro ? '0 18px 40px -14px rgba(245,158,11,0.8)' : '0 18px 40px -14px rgba(0,113,227,0.8)' }}>
        {pro ? <Crown className="h-11 w-11" style={{ color: '#3b2400' }} aria-hidden="true" /> : <Check className="h-12 w-12 text-white" strokeWidth={3} aria-hidden="true" />}
      </span>
    </div>
  );
}

const primaryBtn = 'inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full px-6 text-[16px] font-bold text-white transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3]';
const ghostBtn = 'inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition hover:bg-black/5';

function Perks({ list }: { list: { Icon: React.ElementType; label: string }[] }) {
  return (
    <ul className="mt-6 grid gap-2 text-left">
      {list.map(({ Icon, label }) => (
        <li key={label} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-[14px] font-semibold" style={{ background: '#f3f5f9', color: ink }}>
          <Icon className="h-[18px] w-[18px] shrink-0" style={{ color: '#0071e3' }} aria-hidden="true" />{label}
        </li>
      ))}
    </ul>
  );
}

const HIDE_ON = ['/u/', '/p/', '/n/', '/editor-preview', '/login', '/register', '/recuperar-senha', '/redefinir-senha', '/ativar', '/painel-imagens', '/admin'];

/** Monte uma vez, dentro do AuthProvider. */
export function ProActivatedNotice({ userId }: { userId?: string | null }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const hidden = HIDE_ON.some(p => pathname === p.replace(/\/$/, '') || pathname.startsWith(p));
  const { items, dismiss: dismissPro } = useProNotice(hidden ? null : userId);
  const { item: product, dismiss: dismissProduct } = useProductActivation(userId, pathname.startsWith('/ativar'));

  const approved = items.filter(r => r.status === 'approved');
  const rejected = items.filter(r => r.status !== 'approved');
  const first = approved[0];

  if (hidden) return null;

  const daysLeft = first?.granted_until ? Math.max(0, Math.ceil((new Date(first.granted_until).getTime() - Date.now()) / 86400000)) : null;
  const goPro = () => { const id = first?.product_id; void dismissPro(); if (id) navigate(`/dashboard/perfil/${id}`); };

  // Pro aprovado tem prioridade sobre o aviso de produto.
  if (first) {
    return (
      <Sheet onClose={() => void dismissPro()} labelledBy="ac-title">
        <Seal pro />
        <h2 id="ac-title" className="mt-6 text-[30px] font-extrabold leading-[1.05] tracking-tight" style={{ color: ink }}>Seu AirNext Pro está ativo.</h2>
        <p className="mx-auto mt-2 max-w-[32ch] text-[15px] leading-snug" style={{ color: muted }}>Tudo liberado. Pode editar e publicar sem limites.</p>

        <div className="mt-5 flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left" style={{ background: '#f3f5f9' }}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]" style={{ background: 'linear-gradient(145deg,#FFD65A,#F59E0B)' }}><Crown className="h-5 w-5" style={{ color: '#3b2400' }} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold" style={{ color: ink }}>{first.profile_label || 'Seu perfil'}</p>
            <p className="text-[13px]" style={{ color: muted }}>{first.granted_until ? `Pro até ${fmtDate(first.granted_until)}${daysLeft !== null ? ` · ${daysLeft} dias` : ''}` : 'Pro ativo'}</p>
          </div>
        </div>
        {first.admin_note && <p className="mx-auto mt-3 max-w-[34ch] rounded-2xl px-4 py-2.5 text-[13px] italic" style={{ background: '#fff7e0', color: '#5b4300' }}>“{first.admin_note}”</p>}

        <Perks list={PRO_PERKS} />

        <div className="mt-6 flex flex-col gap-1.5">
          <button type="button" onClick={goPro} className={primaryBtn} style={{ background: '#0071e3', boxShadow: '0 14px 30px -14px rgba(0,113,227,0.7)' }}>
            Abrir meu perfil <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => openReceiptForRequest(first)} className={ghostBtn} style={{ color: ink }}>
            <FileText className="h-4 w-4" aria-hidden="true" />Ver comprovante
          </button>
        </div>
        {approved.length > 1 && <p className="mt-2 text-[12px]" style={{ color: muted }}>Mais {approved.length - 1} {approved.length - 1 === 1 ? 'perfil foi ativado' : 'perfis foram ativados'}.</p>}
      </Sheet>
    );
  }

  if (product) {
    const open = () => { const id = product.id; dismissProduct(); navigate(`/dashboard/perfil/${id}`); };
    return (
      <Sheet onClose={dismissProduct} labelledBy="ac-title">
        <Seal pro={false} />
        <h2 id="ac-title" className="mt-6 text-[30px] font-extrabold leading-[1.05] tracking-tight" style={{ color: ink }}>Seu produto está ativo.</h2>
        <p className="mx-auto mt-2 max-w-[32ch] text-[15px] leading-snug" style={{ color: muted }}>{product.label} já está no ar e pronto para ser compartilhado.</p>
        <Perks list={PRODUCT_NEXT} />
        <div className="mt-6 flex flex-col gap-1.5">
          <button type="button" onClick={open} className={primaryBtn} style={{ background: '#0071e3', boxShadow: '0 14px 30px -14px rgba(0,113,227,0.7)' }}>
            Personalizar meu perfil <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          {product.slug && (
            <a href={`/u/${product.slug}`} target="_blank" rel="noopener noreferrer" onClick={dismissProduct} className={ghostBtn} style={{ color: ink }}>Ver como o público vê</a>
          )}
        </div>
      </Sheet>
    );
  }

  if (rejected.length > 0) {
    return (
      <div className="fixed inset-x-0 top-0 z-[100] flex flex-col items-center gap-2 p-3" role="status" aria-live="polite">
        {rejected.map(r => (
          <div key={r.id} className="dash-keep w-full max-w-md rounded-2xl border border-[#fca5a5] bg-[#fef2f2] p-4 text-[#450a0a] shadow-xl">
            <div className="flex items-start gap-3">
              <Crown className="mt-0.5 h-5 w-5 shrink-0 text-[#dc2626]" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">Pedido do Pro não aprovado</p>
                <p className="mt-0.5 text-xs">{r.profile_label || 'Seu perfil'}{r.admin_note ? ` · ${r.admin_note}` : ''}</p>
                <button onClick={() => void dismissPro()} className="mt-3 min-h-[36px] rounded-xl border border-current/30 px-3 text-xs font-semibold">Ok, entendi</button>
              </div>
              <button onClick={() => void dismissPro()} aria-label="Fechar" className="rounded-lg p-1 opacity-60 hover:opacity-100"><X className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

/** Atalho para o App: lê o usuário logado sozinho. */
export function GlobalActivationNotice() {
  const { user } = useAuth();
  if (!user?.id) return null;
  return <ProActivatedNotice userId={user.id} />;
}
