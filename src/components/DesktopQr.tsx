import { Suspense, lazy } from 'react';

const QRCodeSVG = lazy(() => import('qrcode.react').then(m => ({ default: m.QRCodeSVG })));

/**
 * QR Code fixo no canto da tela, só em computador (lg+).
 * O visitante aponta a câmera do celular e abre o perfil na tela pequena, onde ele foi feito para ser visto.
 * No celular e no tablet o componente não aparece.
 */
export default function DesktopQr({ url, label = 'Ver no celular' }: { url?: string; label?: string }) {
  const href = url || (typeof window !== 'undefined' ? window.location.href.split('#')[0] : '');
  if (!href) return null;
  return (
    <aside
      aria-label={label}
      className="pointer-events-auto fixed bottom-6 right-6 z-20 hidden flex-col items-center gap-2 rounded-2xl bg-white p-3 shadow-2xl shadow-black/30 ring-1 ring-black/5 lg:flex"
    >
      <p className="text-xs font-semibold text-zinc-700">{label}</p>
      <Suspense fallback={<div className="h-[104px] w-[104px]" />}>
        <QRCodeSVG value={href} size={104} level="M" fgColor="#111827" bgColor="#ffffff" aria-label="QR Code para abrir este perfil no celular" />
      </Suspense>
    </aside>
  );
}
