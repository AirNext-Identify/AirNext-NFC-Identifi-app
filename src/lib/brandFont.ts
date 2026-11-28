/**
 * Fonte da marca (Lobster) — carregamento único e previsível.
 * Usa display=block + espera o carregamento real, para o texto "AirNext" nunca
 * aparecer numa fonte e trocar para outra depois.
 */
const HREF = 'https://fonts.googleapis.com/css2?family=Lobster&display=block';
let pending: Promise<void> | null = null;

export function loadBrandFont(): Promise<void> {
  if (pending) return pending;
  pending = new Promise<void>((resolve) => {
    const finish = () => {
      const fonts = document.fonts;
      if (!fonts?.load) return resolve();
      fonts.load('1em Lobster', 'AirNext').then(() => resolve(), () => resolve());
    };
    let link = document.querySelector<HTMLLinkElement>('link[data-brand-font]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = HREF;
      link.dataset.brandFont = '1';
      document.head.appendChild(link);
    }
    if (link.sheet) finish();
    else {
      link.addEventListener('load', finish, { once: true });
      link.addEventListener('error', () => resolve(), { once: true });
    }
    window.setTimeout(resolve, 3000); // rede de segurança
  });
  return pending;
}
