import { useEffect, useState } from 'react';
import { loadBrandFont } from '../lib/brandFont';

/** Cor do "Next" no logo oficial (amostrada de logo-airnext-on-*.webp). */
export const BRAND_NEXT_COLOR = '#4DB5FF';

/**
 * "AirNext" em texto (Lobster) com o mesmo estilo do logo: "Air" na cor do texto
 * ao redor, "Next" azul da marca. Fica invisível (ocupando o espaço) até a fonte
 * carregar, então nunca troca de fonte na frente do usuário.
 */
export default function BrandText({ className = '' }: { className?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    loadBrandFont().then(() => alive && setReady(true));
    return () => { alive = false; };
  }, []);
  return (
    <span
      className={`font-lobster leading-none whitespace-nowrap ${className}`}
      style={{ visibility: ready ? 'visible' : 'hidden' }}
    >
      Air<span style={{ color: BRAND_NEXT_COLOR }}>Next</span>
    </span>
  );
}
