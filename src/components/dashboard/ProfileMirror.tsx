import { useEffect, useMemo, useRef, useState } from 'react';
import LivePreview from '../editor/LivePreview';

/**
 * Espelho ao vivo do perfil público dentro do mockup de celular: usa a PRÓPRIA página pública
 * (o mesmo iframe do editor), alimentada com os dados salvos do perfil. Nada é redesenhado à mão,
 * então o que aparece aqui é exatamente o que o visitante vê.
 * O iframe só é montado quando o mockup chega perto da tela (carrossel com vários perfis não carrega todos de uma vez).
 */
export default function ProfileMirror({ product, className = '', interactive = false }: { product: any; className?: string; interactive?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '240px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const version = useMemo(
    () => JSON.stringify([product?.id, product?.theme, product?.verified, product?.loteName, product?.profileData, product?.mediaCarousel, product?.mediaCarousel2]),
    [product],
  );

  return (
    <div ref={ref} className={`relative ${className}`}>
      {near ? (
        <div className={`h-full w-full ${interactive ? '' : 'pointer-events-none'}`}>
          <LivePreview product={product} version={version} />
        </div>
      ) : (
        <div className="h-full w-full animate-pulse rounded-[34px] border-[6px] border-zinc-800 bg-zinc-900" aria-hidden="true" />
      )}
    </div>
  );
}
