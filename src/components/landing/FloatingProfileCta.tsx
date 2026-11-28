import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Link2, ArrowRight } from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';

/**
 * Botão fixo: leva ao cadastro para criar a conta, montar o perfil e
 * compartilhar o link na bio. Aparece depois de rolar um pouco a página.
 */
export default function FloatingProfileCta({ hidden = false }: { hidden?: boolean }) {
  const [past, setPast] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {past && !hidden && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex justify-center px-4 md:bottom-6 md:justify-end md:px-8"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <Link
            to={user ? '/comecar' : '/register'}
            className="pointer-events-auto group flex items-center gap-3 rounded-full border border-white/15 bg-[#06304F]/95 py-2.5 pl-2.5 pr-5 text-white shadow-[0_18px_50px_-12px_rgba(6,48,79,0.8)] backdrop-blur-xl transition hover:bg-[#0B5FA5] active:scale-95"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#4DB5FF] text-[#041320]">
              <Link2 size={18} aria-hidden="true" />
            </span>
            <span className="text-left leading-tight">
              <span className="block text-[15px] font-semibold">Criar conta e montar meu perfil</span>
              <span className="block text-[12px] text-white/70">Compartilhe o link na bio</span>
            </span>
            <ArrowRight size={18} className="shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
