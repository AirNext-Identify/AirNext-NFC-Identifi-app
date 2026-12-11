/**
 * Cores da capa → fundo do perfil.
 * Lê a imagem da capa num canvas pequeno e devolve a cor da BORDA INFERIOR (onde a capa se funde com o fundo),
 * a cor dominante e versões escura/clara. Com elas montamos degradês de cima para baixo que continuam
 * exatamente a cor onde a capa termina — assim não existe linha entre a capa e o fundo.
 * Se o navegador bloquear a leitura da imagem (CORS), devolve null.
 */

export interface CoverPalette { edge: string; dominant: string }

const toHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

const parse = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16),
];

/** Mistura `a` com `b` (t = 0 → a, t = 1 → b). */
export function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parse(a); const [br, bg, bb] = parse(b);
  return toHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

export function loadCoverPalette(url: string): Promise<CoverPalette | null> {
  return new Promise(resolve => {
    if (!url || typeof document === 'undefined') { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      try {
        const N = 48;
        const canvas = document.createElement('canvas');
        canvas.width = N; canvas.height = N;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) { resolve(null); return; }
        ctx.drawImage(img, 0, 0, N, N);
        const { data } = ctx.getImageData(0, 0, N, N);

        // borda inferior: média das últimas linhas
        let er = 0, eg = 0, eb = 0, en = 0;
        for (let y = N - 5; y < N; y++) for (let x = 0; x < N; x++) {
          const i = (y * N + x) * 4;
          er += data[i]; eg += data[i + 1]; eb += data[i + 2]; en++;
        }
        const edge = toHex(er / en, eg / en, eb / en);

        // cor dominante: favorece cores frequentes e vivas
        const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
          const cur = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
          cur.n++; cur.r += r; cur.g += g; cur.b += b;
          buckets.set(key, cur);
        }
        let best = { score: -1, hex: edge };
        buckets.forEach(v => {
          const r = v.r / v.n, g = v.g / v.n, b = v.b / v.n;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          const sat = mx === 0 ? 0 : (mx - mn) / mx;
          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          const score = v.n * (0.25 + sat) * (lum > 0.08 && lum < 0.95 ? 1 : 0.3);
          if (score > best.score) best = { score, hex: toHex(r, g, b) };
        });
        resolve({ edge, dominant: best.hex });
      } catch {
        resolve(null); // imagem de outro domínio sem CORS
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export interface CoverBackground { id: string; label: string; css: string }

/** Degradês verticais que começam na cor da borda da capa (formato aceito por sanitizeCssBackground). */
export function coverBackgrounds(p: CoverPalette): CoverBackground[] {
  const g = (...stops: [string, number][]) =>
    `linear-gradient(180deg, ${stops.map(([c, at]) => `${c} ${at}%`).join(', ')})`;
  return [
    { id: 'borda', label: 'Cor da capa', css: g([p.edge, 0], [mixHex(p.edge, '#000000', 0.35), 100]) },
    { id: 'vibrante', label: 'Vibrante', css: g([p.edge, 0], [p.dominant, 55], [mixHex(p.dominant, '#000000', 0.55), 100]) },
    { id: 'escuro', label: 'Escuro elegante', css: g([p.edge, 0], [mixHex(p.edge, '#0a0a0a', 0.75), 55], ['#0a0a0a', 100]) },
    { id: 'claro', label: 'Claro suave', css: g([p.edge, 0], [mixHex(p.edge, '#ffffff', 0.82), 100]) },
  ];
}
