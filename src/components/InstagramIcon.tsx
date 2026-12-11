import { BRAND_PATHS } from '../lib/brandGlyphs';

/** Glifo oficial do Instagram (mesmo desenho usado nos apps do link na bio). Herda a cor do texto. */
export default function InstagramIcon({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false" className={className}>
      <path d={BRAND_PATHS.instagram} />
    </svg>
  );
}
