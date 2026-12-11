import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { isPreviewLocation } from '../lib/previewBridge';
import { setAnalyticsConsent, trackPageView } from '../lib/analytics';
import { COOKIE_CONSENT_CHANGED_EVENT, readCookieConsent, type CookiePrefs } from '../lib/cookieConsent';
import { metaPageView, setMetaConsent } from '../lib/metaPixel';

/**
 * Envia um page_view ao GA4 a cada troca de rota (inclui a primeira página).
 * Fica dentro do <Router>. Não renderiza nada.
 */
export default function AnalyticsTracker() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (isPreviewLocation(pathname, search)) return; // prévia do editor não conta como visita
    // Pequena espera: deixa o SeoManager atualizar o document.title antes de medir.
    const id = window.setTimeout(() => { trackPageView(pathname); metaPageView(pathname); }, 250);
    return () => window.clearTimeout(id);
  }, [pathname, search]);

  // Quem já escolheu antes: a escolha vale em todo o site desde a 1ª página (Google e Meta partem de “negado”).
  useEffect(() => {
    const saved = readCookieConsent();
    if (saved) { setAnalyticsConsent(saved); setMetaConsent(saved); }
  }, []);

  // Se a escolha de cookies mudar em qualquer banner (landing ou perfil), Google e Meta são avisados.
  useEffect(() => {
    const onChange = (e: Event) => {
      const prefs = (e as CustomEvent<CookiePrefs>).detail;
      setAnalyticsConsent(prefs);
      setMetaConsent(prefs);
    };
    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, onChange);
  }, []);

  return null;
}
