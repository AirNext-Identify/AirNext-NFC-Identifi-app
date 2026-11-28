import { useEffect } from 'react';

/**
 * Efeito de entrada ao rolar para TODAS as seções da landing.
 * Marca os blocos principais de cada <section> com classes .fx (ver index.css);
 * quando entram na tela, ganham .fx-in. Depois da animação as classes são removidas
 * para não interferir em hovers/transições do próprio elemento.
 * Seções com data-nofx ou com conteúdo sticky (storytelling) são ignoradas.
 */
const VARIANTS = ['fx-up', 'fx-zoom', 'fx-left', 'fx-right'];

export function useScrollFX(rootSelector = 'main') {
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.querySelector(rootSelector);
    if (!root) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          el.classList.add('fx-in');
          window.setTimeout(() => {
            el.classList.remove('fx', 'fx-in', ...VARIANTS);
            el.style.removeProperty('--fx-d');
          }, 1500);
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -6% 0px' },
    );

    const seen = new WeakSet<Element>();
    const skip = (el: Element) => {
      const c = (el as HTMLElement).className?.toString?.() ?? '';
      return el.tagName === 'STYLE' || el.tagName === 'SCRIPT' || /\babsolute\b|\bfixed\b|pointer-events-none/.test(c);
    };

    const scan = () => {
      let sectionIdx = 0;
      root.querySelectorAll('section').forEach((sec) => {
        sectionIdx++;
        if (seen.has(sec)) return;
        seen.add(sec);
        if (sec.id === 'top' || sec.closest('[data-nofx]') || sec.querySelector('.sticky')) return;

        const inner = sec.children.length === 1 && sec.firstElementChild ? sec.firstElementChild : sec;
        const base = VARIANTS[sectionIdx % VARIANTS.length];
        Array.from(inner.children).forEach((child) => {
          if (skip(child)) return;
          const cls = (child as HTMLElement).className?.toString?.() ?? '';
          const kids = Array.from(child.children).filter((k) => !skip(k));
          const isGrid = /\bgrid\b/.test(cls) && kids.length >= 2 && kids.length <= 12;
          const targets = isGrid ? kids : [child];
          targets.forEach((t, i) => {
            const el = t as HTMLElement;
            el.classList.add('fx', isGrid ? 'fx-zoom' : base === 'fx-left' || base === 'fx-right' ? 'fx-up' : base);
            el.style.setProperty('--fx-d', `${Math.min(i, 6) * 80}ms`);
            io.observe(el);
          });
        });
      });
    };

    scan();
    let raf = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(scan);
    });
    mo.observe(root, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); cancelAnimationFrame(raf); };
  }, [rootSelector]);
}
