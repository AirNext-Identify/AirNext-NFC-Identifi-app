import { loadBrandFont } from "./lib/brandFont";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { registerWebMcpTools } from "./lib/webmcp";
import { reloadOnceForChunkError } from "./components/ErrorBoundary";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Depois de um deploy, arquivos de código antigos deixam de existir: recarrega 1x em vez de ficar tela preta.
window.addEventListener("vite:preloadError", (e) => { if (reloadOnceForChunkError()) e.preventDefault(); });

// Ferramentas para agentes de IA no navegador (WebMCP). Sem a API no navegador, não faz nada.
registerWebMcpTools();

// O #root só é liberado (regra `.app-ready` em index.css) quando o App confirma que montou de
// verdade (useEffect em App.tsx) — assim o HTML pré-renderizado nunca aparece como texto solto.
// O timeout é só uma rede de segurança caso algo trave.
setTimeout(() => document.documentElement.classList.add("app-ready"), 4000);

// Fonte do logo (Lobster): carregada por lib/brandFont (display=block, sem troca visível).
// Páginas de produto/loja/perfis precisam dela já; nas demais, só depois da página (ocioso).
(() => {
  const now = () => { void loadBrandFont(); };
  const later = () => {
    if ("requestIdleCallback" in window) requestIdleCallback(now, { timeout: 3000 });
    else setTimeout(now, 1500);
  };
  if (/^\/(u|p|n|a|produto|loja)(\/|$)/.test(window.location.pathname)) now();
  else if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
})();
