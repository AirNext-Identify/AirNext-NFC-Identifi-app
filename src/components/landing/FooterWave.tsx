/**
 * Divisória em onda entre o conteúdo e o rodapé, em grafite, com o fio azul da marca.
 * O fundo é transparente (aparece a seção de cima); `footerBg` é a cor de topo do rodapé. `pageBg` é opcional e não é usado.
 * Três camadas se movem devagar em velocidades diferentes; com "reduzir movimento" ficam paradas.
 */
const WAVE = (() => {
  // Seno suave com período de 720 unidades, repetido 4x (2880) — o deslocamento de 50% fecha o laço sem emenda.
  let d = 'M0,60 Q180,0 360,60';
  for (let i = 0; i < 7; i++) d += ' T' + (720 + i * 360) / 1 + ',60';
  return d + ' L2880,140 L0,140 Z';
})();

const CSS = `
@keyframes fwA{to{transform:translateX(-50%)}}
@keyframes fwB{from{transform:translateX(-50%)}to{transform:translateX(0)}}
.fw-a{animation:fwA 26s linear infinite}
.fw-b{animation:fwB 38s linear infinite}
.fw-c{animation:fwA 52s linear infinite}
@media (prefers-reduced-motion:reduce){.fw-a,.fw-b,.fw-c{animation:none}}
`;

export default function FooterWave({ footerBg }: { pageBg?: string; footerBg: string }) {
  const layer = (cls: string, fill: string, opacity: number, y: number) => (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 2880 140" preserveAspectRatio="none"
      className={`${cls} absolute left-0 h-full w-[200%] max-w-none`} style={{ top: y }}>
      <path d={WAVE} fill={fill} fillOpacity={opacity} />
    </svg>
  );
  return (
    <div aria-hidden="true" className="relative -mb-px h-[70px] w-full overflow-hidden sm:h-[100px] md:h-[120px]">
      <style>{CSS}</style>
      {layer('fw-c', '#52525b', 0.3, 0)}
      {layer('fw-b', '#2c2c33', 0.7, 10)}
      {/* fio azul da marca, bem discreto */}
      <svg viewBox="0 0 2880 140" preserveAspectRatio="none" className="fw-a absolute left-0 h-full w-[200%] max-w-none" style={{ top: 18 }}>
        <path d={WAVE.replace(/ L2880,140 L0,140 Z$/, '')} fill="none" stroke="#0071e3" strokeOpacity="0.85" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {layer('fw-a', footerBg, 1, 26)}
    </div>
  );
}
