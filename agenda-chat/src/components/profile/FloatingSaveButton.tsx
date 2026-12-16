import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Contact, Download, Heart, MessageCircle, Phone, Send, Star, UserPlus } from 'lucide-react';
import { fxClass } from '../../lib/attention';

export const SAVE_ICONS = { message: MessageCircle, userPlus: UserPlus, contact: Contact, phone: Phone, send: Send, download: Download, heart: Heart, star: Star };
export interface SaveBtnConfig { texto?: string; icone?: keyof typeof SAVE_ICONS; efeito?: string }

interface Props { cfg: SaveBtnConfig; photo?: string; color: string; textColor: string; onClick: () => void }

/** Balão flutuante no rodapé: aparece quando o visitante rola a página (ou de imediato, se ela não rola). */
export default function FloatingSaveButton({ cfg, photo, color, textColor, onClick }: Props) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setShow(max < 100 || window.scrollY > 80);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(document.body);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); ro?.disconnect(); };
  }, []);

  const Icon = (cfg.icone && SAVE_ICONS[cfg.icone]) || MessageCircle;
  const label = cfg.texto?.trim() || 'Mensagem';
  const circle: CSSProperties = { backgroundColor: color, color: textColor };

  return createPortal(
    <div className={`pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] transition-all duration-300 motion-reduce:transition-none ${show ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-8 opacity-0'}`}>
      <div className={fxClass(cfg.efeito)}>
        <button type="button" onClick={onClick} className="pointer-events-auto flex min-h-[56px] min-w-[232px] max-w-[calc(100vw-32px)] items-center gap-3 rounded-full border border-black/5 bg-white/85 p-1.5 pr-4 text-[#111114] shadow-[0_12px_32px_rgba(0,0,0,0.3)] backdrop-blur-xl transition active:scale-95">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full" style={circle}>
            {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : <MessageCircle className="h-5 w-5" aria-hidden />}
          </span>
          <span className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold">{label}</span>
          <Icon className="h-5 w-5 shrink-0" aria-hidden />
        </button>
      </div>
    </div>,
    document.body,
  );
}
