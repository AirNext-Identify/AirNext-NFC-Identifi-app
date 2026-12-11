/**
 * Espera uma promessa, mas desiste depois de `ms`. Evita botão de salvar preso em "Salvando…"
 * quando a rede some no meio da gravação (a requisição pendente nunca resolve nem rejeita).
 */
export class TimeoutError extends Error {
  constructor(message = 'Tempo esgotado') { super(message); this.name = 'TimeoutError'; }
}

export function withTimeout<T>(p: Promise<T>, ms = 25000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new TimeoutError()), ms);
    p.then(
      v => { clearTimeout(t); resolve(v); },
      e => { clearTimeout(t); reject(e); },
    );
  });
}
