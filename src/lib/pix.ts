/**
 * Pix — detecção, formatação e QR Code (BR Code estático).
 *
 * O cliente pode colar qualquer coisa: CPF, CNPJ, celular, e-mail, chave
 * aleatória ou um "Pix copia e cola". Aqui descobrimos o que é, formatamos
 * e geramos o payload que os apps de banco conseguem ler.
 */
export type PixKeyType = 'cpf' | 'cnpj' | 'phone' | 'email' | 'random' | 'unknown';

export interface PixKeyInfo {
  type: PixKeyType;
  /** Valor como o banco espera (CPF/CNPJ só dígitos, celular +55…). */
  normalized: string;
  /** Valor bonito para mostrar/guardar. */
  formatted: string;
  valid: boolean;
  label: string;
}

const digits = (s: string) => s.replace(/\D/g, '');

export function isValidCpf(v: string): boolean {
  const d = digits(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

export function isValidCnpj(v: string): boolean {
  const d = digits(v);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (len: number) => {
    const w = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * w[i];
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

const fmtCpf = (d: string) => d.replace(/^(\d{3})(\d{3})(\d{3})(\d{2}).*/, '$1.$2.$3-$4');
const fmtCnpj = (d: string) => d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2}).*/, '$1.$2.$3/$4/$5'.replace('/$4/', '/$4-')).replace(/\/(\d{4})\/(\d{2})/, '/$1-$2');
const fmtPhone = (d: string) =>
  d.length === 11 ? d.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3') : d.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Celular/fixo brasileiro: DDD (11–99) + 8 ou 9 dígitos. Aceita +55/55 na frente. */
function brPhoneDigits(raw: string): string | null {
  let d = digits(raw);
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
  if (d.length !== 10 && d.length !== 11) return null;
  if (Number(d.slice(0, 2)) < 11) return null;
  if (d.length === 11 && d[2] !== '9') return null;
  return d;
}

export function detectPixKey(raw: string): PixKeyInfo {
  const v = (raw || '').trim();
  const none: PixKeyInfo = { type: 'unknown', normalized: v, formatted: v, valid: false, label: '' };
  if (!v) return none;

  if (v.includes('@')) {
    const e = v.toLowerCase();
    return { type: 'email', normalized: e, formatted: e, valid: EMAIL.test(e), label: 'E-mail' };
  }
  if (UUID.test(v)) {
    const k = v.toLowerCase();
    return { type: 'random', normalized: k, formatted: k, valid: true, label: 'Chave aleatória' };
  }

  const d = digits(v);
  const hasLetters = /[a-z]/i.test(v);
  if (!hasLetters && d.length >= 10) {
    if (d.length === 14 && isValidCnpj(d)) return { type: 'cnpj', normalized: d, formatted: fmtCnpj(d), valid: true, label: 'CNPJ' };
    // 11 dígitos podem ser CPF ou celular: CPF com dígito verificador válido vence.
    if (d.length === 11 && isValidCpf(d)) return { type: 'cpf', normalized: d, formatted: fmtCpf(d), valid: true, label: 'CPF' };
    const ph = v.startsWith('+') && !d.startsWith('55') ? null : brPhoneDigits(v);
    if (ph) return { type: 'phone', normalized: `+55${ph}`, formatted: fmtPhone(ph), valid: true, label: 'Celular' };
    if (d.length === 11) return { type: 'cpf', normalized: d, formatted: fmtCpf(d), valid: false, label: 'CPF inválido' };
    if (d.length === 14) return { type: 'cnpj', normalized: d, formatted: fmtCnpj(d), valid: false, label: 'CNPJ inválido' };
  }
  // Texto livre (ex.: chave aleatória fora do padrão): aceita, mas sem garantia.
  return { ...none, label: 'Chave não reconhecida' };
}

/* ───────── Pix copia e cola (BR Code) ───────── */

function tlv(id: string, value: string) {
  return id + String(value.length).padStart(2, '0') + value;
}

export function crc16(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

const ascii = (s: string, max: number) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '').trim().slice(0, max);

/** Gera o "copia e cola" estático (valor livre) para a chave. null se a chave não for válida. */
export function buildPixPayload(key: string, name: string, city?: string, amount?: number): string | null {
  const info = detectPixKey(key);
  if (!info.valid) return null;
  const account = tlv('00', 'br.gov.bcb.pix') + tlv('01', info.normalized);
  let out =
    tlv('00', '01') +
    tlv('01', '11') +
    tlv('26', account) +
    tlv('52', '0000') +
    tlv('53', '986') +
    (amount && amount > 0 ? tlv('54', amount.toFixed(2)) : '') +
    tlv('58', 'BR') +
    tlv('59', ascii(name, 25) || 'RECEBEDOR') +
    tlv('60', ascii(city || '', 15) || 'BRASIL') +
    tlv('62', tlv('05', '***'));
  out += '6304';
  return out + crc16(out);
}

/** Lê um "Pix copia e cola" colado pelo cliente e extrai chave, nome e cidade. */
export function parsePixPayload(raw: string): { key?: string; name?: string; city?: string; dynamic?: boolean } | null {
  const s = (raw || '').trim();
  if (!s.startsWith('000201') || !s.toLowerCase().includes('br.gov.bcb.pix')) return null;
  const read = (str: string) => {
    const map: Record<string, string> = {};
    let i = 0;
    while (i + 4 <= str.length) {
      const id = str.slice(i, i + 2);
      const len = Number(str.slice(i + 2, i + 4));
      if (!Number.isFinite(len) || i + 4 + len > str.length) break;
      map[id] = str.slice(i + 4, i + 4 + len);
      i += 4 + len;
    }
    return map;
  };
  const top = read(s);
  const acc = top['26'] ? read(top['26']) : {};
  return {
    key: acc['01'],
    dynamic: !acc['01'] && !!acc['25'],
    name: top['59'],
    city: top['60'],
  };
}
