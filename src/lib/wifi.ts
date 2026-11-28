/** Wi-Fi — payload do QR Code (padrão WIFI:) com escape correto e leitura de QR colado. */
export type WifiSecurity = 'WPA' | 'WEP' | 'nopass';

const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');

export function buildWifiPayload(ssid: string, password: string, security: WifiSecurity = 'WPA', hidden = false): string {
  const t = security === 'nopass' ? 'nopass' : security;
  return `WIFI:T:${t};S:${esc(ssid)};${security === 'nopass' ? '' : `P:${esc(password)};`}${hidden ? 'H:true;' : ''};`;
}

/** Entende o texto de um QR de Wi-Fi colado (ex.: WIFI:T:WPA;S:Loja;P:1234;;). */
export function parseWifiPayload(raw: string): { ssid: string; password: string; security: WifiSecurity; hidden: boolean } | null {
  const s = (raw || '').trim();
  if (!/^WIFI:/i.test(s)) return null;
  const body = s.slice(5);
  const fields: Record<string, string> = {};
  let key = '', val = '', inVal = false, escNext = false;
  for (const ch of body) {
    if (escNext) { (inVal ? (val += ch) : (key += ch)); escNext = false; continue; }
    if (ch === '\\') { escNext = true; continue; }
    if (!inVal && ch === ':') { inVal = true; continue; }
    if (ch === ';') { if (key) fields[key.toUpperCase()] = val; key = ''; val = ''; inVal = false; continue; }
    inVal ? (val += ch) : (key += ch);
  }
  if (!fields.S) return null;
  const t = (fields.T || 'WPA').toUpperCase();
  return {
    ssid: fields.S,
    password: fields.P || '',
    security: t === 'NOPASS' ? 'nopass' : t === 'WEP' ? 'WEP' : 'WPA',
    hidden: (fields.H || '').toLowerCase() === 'true',
  };
}


/** Cores de sistema (iOS, tons escuros para manter texto branco legível). */
export const WIFI_COLORS: { id: string; label: string; value: string }[] = [
  { id: 'graphite', label: 'Grafite', value: '#1C1C1E' },
  { id: 'blue', label: 'Azul', value: '#0A5FD6' },
  { id: 'green', label: 'Verde', value: '#23863B' },
  { id: 'indigo', label: 'Índigo', value: '#4B49C9' },
  { id: 'purple', label: 'Roxo', value: '#8240A6' },
  { id: 'pink', label: 'Rosa', value: '#C4264F' },
  { id: 'orange', label: 'Laranja', value: '#C2410C' },
  { id: 'white', label: 'Branco', value: '#F2F2F7' },
];
export const WIFI_DEFAULT_COLOR = WIFI_COLORS[0].value;

export function normalizeWifiColor(v: unknown): string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : WIFI_DEFAULT_COLOR;
}

/** Texto preto ou branco, conforme a luminosidade do fundo. */
export function readableOn(hex: string): '#FFFFFF' | '#000000' {
  const h = normalizeWifiColor(hex).slice(1);
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? '#000000' : '#FFFFFF';
}
