import { useEffect, useRef, useState } from 'react';

type Fase = 'parado' | 'aquecendo' | 'digitando' | 'fim';
const LEGENDA: Record<Fase, string> = { parado: 'Bento olhando para você', aquecendo: 'Bento aquecendo as patas', digitando: 'Bento digitando no computador', fim: 'Bento piscando para você' };

/** Bento: digita no computador enquanto age; quando termina, para e olha para a gente. */
const DIGITANDO = new URL('../assets/bento/digitando.webp', import.meta.url).href;
const PISCANDO = new URL('../assets/bento/piscando.webp', import.meta.url).href;
const FECHADOS = new URL('../assets/bento/fechados.webp', import.meta.url).href;
const OLHANDO = new URL('../assets/bento/olhando.webp', import.meta.url).href;

// Recorte suave de cada pata, para mexer só essa parte da imagem.
const pata = (x: number, y: number, atraso: string) => {
  const mascara = `radial-gradient(ellipse 9% 7% at ${x}% ${y}%, #000 55%, transparent 100%)`;
  return <img src={DIGITANDO} alt="" className="bt-pata" style={{ WebkitMaskImage: mascara, maskImage: mascara, animationDelay: atraso }} />;
};

export default function AgenteBento({ pensando = false }: { pensando?: boolean }) {
  // aquecendo as patas → digitando → piscadinha → parado
  const [fase, setFase] = useState<Fase>('parado');
  const agiu = useRef(false);
  useEffect(() => {
    if (pensando) {
      agiu.current = true;
      setFase('aquecendo');
      const t = window.setTimeout(() => setFase('digitando'), 700);
      return () => window.clearTimeout(t);
    }
    if (!agiu.current) return;
    setFase('fim');
    const t = window.setTimeout(() => setFase('parado'), 2200);
    return () => window.clearTimeout(t);
  }, [pensando]);
  const ativo = fase === 'aquecendo' || fase === 'digitando';

  return (
    <div className={`bt relative h-40 w-40 shrink-0 overflow-hidden rounded-2xl ${ativo ? 'bt-on' : ''} bt-${fase}`} role="img" aria-label={LEGENDA[fase]}>
      <style>{`
        .bt{background:#05060a}
        .bt-cena{position:absolute;inset:0;transform-origin:45% 90%;animation:bt-respira 3.6s ease-in-out infinite}
        .bt-on .bt-cena{animation:bt-cabeca .56s ease-in-out infinite}
        .bt img{position:absolute;inset:0;width:100%;height:100%}
        .bt-olha{transition:opacity .35s}.bt-on .bt-olha,.bt-on .bt-brilho-off{opacity:0}
        .bt-pata{opacity:0}.bt-on .bt-pata{opacity:1;animation:bt-tecla .22s ease-in-out infinite alternate}
        .bt-brilho{position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 80% 68%,rgba(80,160,255,.45),transparent 38%);mix-blend-mode:screen}
        .bt-on .bt-brilho{animation:bt-luz .4s ease-in-out infinite alternate}
        @keyframes bt-respira{50%{transform:scale(1.025)}}
        @keyframes bt-cabeca{50%{transform:scale(1.02) translateY(.8%)}}
        @keyframes bt-tecla{from{transform:translateY(-2.2%)}to{transform:translateY(.6%)}}
        @keyframes bt-luz{from{opacity:.3}to{opacity:1}}
        .bt-aquecendo .bt-pata{animation:bt-esfrega .18s ease-in-out infinite alternate}
        .bt-aquecendo .bt-pata+.bt-pata{animation-direction:alternate-reverse}
        .bt-fim .bt-cena{animation:bt-sim .55s ease-in-out 3}
        .bt-parado .bt-cena{animation:bt-cabecinha 9s ease-in-out infinite}
        .bt-pisca{opacity:0}.bt-fim .bt-pisca{animation:bt-wink 1.1s .25s both}
        .bt-fecha{opacity:0}.bt-parado .bt-fecha{animation:bt-piscar 5.5s infinite}
        /* esperando: espia o computador, inclina a cabeça e tamborila a pata */
        .bt-parado .bt-olha{animation:bt-espiar 11s infinite}
        .bt-parado .bt-pata:last-of-type{animation:bt-tamborilar 7s ease-in-out infinite}
        @keyframes bt-piscar{0%,30%,33%,71%,74%,76%,79%,100%{opacity:0}31%,32%,72%,73%,77%,78%{opacity:1}}
        @keyframes bt-espiar{0%,50%,66%,100%{opacity:1}53%,63%{opacity:0}}
        @keyframes bt-tamborilar{0%,58%,82%,100%{opacity:0;transform:none}60%,80%{opacity:1}64%,72%{opacity:1;transform:translateY(-2.5%)}68%,76%{opacity:1;transform:none}}
        @keyframes bt-esfrega{from{transform:translateX(-2.5%) translateY(-3%)}to{transform:translateX(2.5%) translateY(-3%)}}
        @keyframes bt-sim{50%{transform:scale(1.06) translateY(2.5%)}}
        @keyframes bt-cabecinha{0%,55%,100%{transform:scale(1.02)}65%{transform:scale(1.07) rotate(-3deg)}80%{transform:scale(1.07) rotate(3deg)}}
        @keyframes bt-wink{0%,100%{opacity:0}15%,75%{opacity:1}}
        @media (prefers-reduced-motion:reduce){.bt *{animation:none!important}}
      `}</style>
      <div className="bt-cena">
        <img src={DIGITANDO} alt="" />
        <img src={OLHANDO} alt="" className="bt-olha" />
        <img src={FECHADOS} alt="" className="bt-fecha" />
        <img src={PISCANDO} alt="" className="bt-pisca" />
        {pata(57.6, 87.8, '0s')}
        {pata(62, 82.4, '-.22s')}
      </div>
      <div className="bt-brilho" />
    </div>
  );
}
