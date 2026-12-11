import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, X, Pencil } from 'lucide-react';
import { profileEditPath } from '../../lib/freeBio';
import { profileLabels } from '../../lib/profileLabel';
import { profileLook } from '../../lib/profileLook';

/** "Editar perfil": lista TODOS os perfis da conta para o cliente escolher qual editar. */
export default function EditProfilePicker({ products, onClose }: { products: any[]; onClose: () => void }) {
  const nav = useNavigate();
  const labels = profileLabels(products);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-3 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Escolher perfil para editar">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />
      <div className="scale-in relative flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-[28px] border border-white/10 bg-[#1c1c1e]">
        <div className="flex items-center gap-3 border-b border-white/8 px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4DB5FF]/15 ring-1 ring-[#4DB5FF]/30"><Pencil className="h-4 w-4 text-[#9fd2ff]" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white">Qual perfil você quer editar?</p>
            <p className="text-[11px] text-zinc-400">{products.length} perfis na sua conta</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-zinc-300 hover:text-white"><X className="h-4 w-4" /></button>
        </div>
        <ul className="space-y-2 overflow-y-auto p-3">
          {products.map(p => {
            const l = labels[p.id];
            const d = p.profileData || {};
            const look = profileLook(p);
            const Icon = look.icon;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => { onClose(); nav(profileEditPath(p)); }}
                  className="group flex min-h-[64px] w-full items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.04] p-3 text-left transition hover:border-[#4DB5FF]/50 hover:bg-white/[0.07] active:scale-[0.99]"
                >
                  <span className={`relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${look.gradient}`}>
                    <Icon className="h-5 w-5 text-white" aria-hidden="true" />
                    {d.foto ? <img src={d.foto} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-white">{l.title}</span>
                    <span className="block truncate text-xs text-zinc-400">{l.subtitle}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
