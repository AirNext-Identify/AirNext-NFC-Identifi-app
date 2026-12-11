/** Destaque opcional de botões, links e blocos: repete a cada 2 segundos (ver index.css). */
export const FX_OPTIONS = [
  { id: '', label: 'Sem efeito' },
  { id: 'pulsar', label: 'Pulsar' },
  { id: 'balancar', label: 'Chacoalhar' },
];
export const fxClass = (v?: string): string => (v === 'pulsar' || v === 'balancar' ? `fx-${v}` : '');
