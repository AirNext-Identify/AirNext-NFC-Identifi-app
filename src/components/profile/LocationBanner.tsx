import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';

export interface MapaConfig {
  /** Só aparece no perfil quando o cliente ativa. */
  on?: boolean;
  /** 11–19 (padrão 16). */
  zoom?: number;
  /** Visão de satélite. */
  sat?: boolean;
  /** Ponto de referência / dica de chegada (ex.: "Em frente à praça, estacionamento ao lado"). */
  nota?: string;
  /** Endereço digitado na própria seção de localização (se vazio, usa o endereço do perfil). */
  endereco?: string;
}

interface Props {
  address: string;
  name?: string;
  cfg?: MapaConfig;
  light?: boolean;
  accent?: string;
  radius?: number;
  /** true/false = aberto/fechado agora (se o perfil tem horários); undefined = não mostra. */
  open?: boolean;
  onTrack?: (kind: string) => void;
  /** Prévia do editor: carrega na hora e sem rastrear cliques. */
  preview?: boolean;
}

export const embedUrl = (address: string, cfg?: MapaConfig) =>
  `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=${Math.min(19, Math.max(11, cfg?.zoom ?? 16))}&t=${cfg?.sat ? 'k' : 'm'}&hl=pt-BR&output=embed`;

const isApple = () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document;

/**
 * Banner de localização: só o mapa (iframe), sem botões.
 * - Só carrega o mapa quando aparece na tela (rápido e sem rastreadores antes da hora).
 * - Tema escuro do perfil → mapa escuro.
 */
export default function LocationBanner({ address, cfg, light = false, accent = '#4DB5FF', radius = 24, preview }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(!!preview);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (near) return;
    const el = boxRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  const src = embedUrl(address, cfg);
  // O Google não tem mapa escuro no embed: no tema escuro invertemos as cores (satélite fica como está).
  const dark = !light && !cfg?.sat;
  const mapFilter = dark ? 'invert(92%) hue-rotate(180deg) saturate(0.85) contrast(0.95)' : undefined;
  const hair = light ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.12)';

  return (
    <div className="px-5 py-5">
      <div
        ref={boxRef}
        className="relative w-full overflow-hidden border shadow-xl"
        style={{ borderRadius: radius, borderColor: hair, height: 'clamp(200px, 56vw, 300px)', background: light ? '#e5e7eb' : '#1a1d24' }}
      >
        {!loaded && <div className="absolute inset-0 animate-pulse" style={{ background: `linear-gradient(110deg, transparent 30%, ${light ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.07)'} 50%, transparent 70%)` }} aria-hidden />}
        {near && (
          <iframe
            title={`Mapa: ${address}`} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen
            onLoad={() => setLoaded(true)}
            className="absolute inset-0 h-full w-full border-0 transition-opacity duration-500"
            style={{ opacity: loaded ? 1 : 0, filter: mapFilter }}
          />
        )}
        {!loaded && <MapPin className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2" style={{ color: accent }} aria-hidden />}
      </div>
    </div>
  );
}
