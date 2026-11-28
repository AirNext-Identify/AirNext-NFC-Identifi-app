import { Component, type ErrorInfo, type ReactNode } from 'react';

/** Erro típico de depois de um deploy: o navegador pede um arquivo de código antigo que não existe mais. */
export const isChunkError = (e: unknown) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\w-]+ failed|ChunkLoadError/i
    .test(String((e as { message?: string } | null)?.message ?? e));

const RELOAD_FLAG = 'airnext_chunk_reload';

/** Recarrega a página UMA vez por sessão quando um arquivo de código não carrega (evita loop de recarga). */
export function reloadOnceForChunkError(): boolean {
  try {
    if (sessionStorage.getItem(RELOAD_FLAG)) return false;
    sessionStorage.setItem(RELOAD_FLAG, '1');
  } catch { /* sem sessionStorage: não recarrega */ return false; }
  window.location.reload();
  return true;
}

interface Props {
  children: ReactNode;
  /** 'section' = só some/avisa naquela seção. 'app' = tela inteira de erro, em vez de tela preta. */
  level?: 'section' | 'app';
  name?: string;
}
interface State { error: Error | null }

/**
 * Segura erros de renderização. Sem isto, qualquer erro em qualquer seção desmonta o site inteiro
 * e a pessoa vê só uma tela preta.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State { return { error }; }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[AirNext] Erro em ${this.props.name ?? 'uma parte do site'}:`, error, info.componentStack);
    if (isChunkError(error) && reloadOnceForChunkError()) return;
    // O #root fica invisível até o app "montar"; se deu erro, libera para a mensagem aparecer.
    document.documentElement.classList.add('app-ready');
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    if (this.props.level === 'section') {
      return (
        <div role="alert" className="mx-auto my-6 max-w-xl rounded-2xl border border-white/10 bg-black/40 p-4 text-center text-sm text-gray-300">
          Não foi possível carregar esta parte da página.{' '}
          <button className="font-semibold underline" onClick={() => this.setState({ error: null })}>Tentar de novo</button>
        </div>
      );
    }

    return (
      <div role="alert" style={{ minHeight: '100vh', background: '#09090b', color: '#e5e7eb', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ maxWidth: 520, textAlign: 'center' }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Algo deu errado ao abrir a página</h1>
          <p style={{ color: '#9ca3af', marginTop: 10 }}>Já registramos o erro. Recarregar costuma resolver.</p>
          <button onClick={() => window.location.reload()} style={{ marginTop: 16, padding: '12px 22px', borderRadius: 999, border: 0, background: '#4DB5FF', color: '#000', fontWeight: 700, cursor: 'pointer' }}>
            Recarregar
          </button>
          <pre style={{ marginTop: 22, padding: 12, borderRadius: 12, background: 'rgba(255,255,255,.06)', color: '#9ca3af', fontSize: 11, textAlign: 'left', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {String(error.message || error).slice(0, 400)}
          </pre>
        </div>
      </div>
    );
  }
}
