import { Fragment } from 'react';
import BrandText from './BrandText';

/**
 * Renderiza um texto trocando cada "AirNext" pelo nome da marca em Lobster,
 * no mesmo estilo do logo ("Air" na cor do texto + "Next" azul).
 * Uso: <BrandedText text={product.desc} />
 */
export default function BrandedText({ text }: { text: string }) {
  if (!text || !text.includes('AirNext')) return <>{text}</>;
  const parts = text.split(/(AirNext)/g);
  return (
    <>
      {parts.map((part, i) =>
        part === 'AirNext'
          ? <BrandText key={i} className="text-[1.15em]" />
          : <Fragment key={i}>{part}</Fragment>
      )}
    </>
  );
}
