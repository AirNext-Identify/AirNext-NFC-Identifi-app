/** PDF simples (só texto), gerado no próprio aparelho, sem biblioteca. */
import { STATUS, horaDe, type Agendamento } from './agendamentos';

const limpar = (s: string) => s.replace(/[^\x20-\x7e\xa0-\xff]/g, '?').replace(/[\\()]/g, '\\$&');
const corta = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 3)}...` : s);
const caixa = (x: number, y: number, w: number, h: number, cor: string) => `${cor} rg ${x} ${y} ${w} ${h} re f `;
const escrever = (x: number, y: number, s: string, tam = 10, cor = '0.07 0.09 0.15', negrito = false) =>
  `BT ${cor} rg /F${negrito ? 2 : 1} ${tam} Tf ${x} ${y} Td (${limpar(s)}) Tj ET `;

const CINZA = '0.42 0.45 0.5', BRANCO = '1 1 1';
const SELO: Record<string, [string, string]> = {
  pendente: ['1 0.95 0.8', '0.55 0.35 0'], confirmado: ['0.86 0.92 1', '0.1 0.3 0.7'], compareceu: ['0.85 0.96 0.89', '0.05 0.45 0.25'],
  cancelado: ['0.91 0.92 0.93', '0.3 0.33 0.38'], expirado: ['1 0.89 0.89', '0.7 0.1 0.1'],
};

export function relatorioPdf(titulo: string, negocio: string, itens: Agendamento[]): File {
  const total = (...s: string[]) => itens.filter(a => s.includes(a.status)).length;
  const paginas: string[] = [];
  let p = '', y = 0;
  const novaPagina = (primeira = false) => {
    if (p) paginas.push(p);
    p = caixa(0, primeira ? 742 : 800, 595, primeira ? 100 : 42, '0.04 0.09 0.2');
    if (primeira) {
      p += escrever(40, 800, corta(negocio, 38), 20, BRANCO, true) + escrever(40, 779, titulo, 12, '0.6 0.78 1')
        + escrever(40, 761, `Gerado em ${new Date().toLocaleString('pt-BR')}`, 8, '0.7 0.75 0.85');
      [['Total', total('pendente', 'confirmado', 'compareceu', 'cancelado', 'expirado')], ['Chegaram', total('compareceu')], ['Confirmados', total('pendente', 'confirmado')], ['Cancelados e faltas', total('cancelado', 'expirado')]]
        .forEach(([nome, n], i) => {
          const x = 40 + i * 131;
          p += caixa(x, 670, 122, 56, '0.95 0.96 0.98') + caixa(x, 670, 3, 56, '0.23 0.51 0.96')
            + escrever(x + 12, 700, String(n), 20, undefined, true) + escrever(x + 12, 681, String(nome), 9, CINZA);
        });
      y = 640;
    } else { p += escrever(40, 816, corta(`${negocio} - ${titulo}`, 70), 11, BRANCO, true); y = 772; }
    p += ['HORÁRIO', 'CLIENTE', 'SERVIÇO', 'SITUAÇÃO'].map((t, i) => escrever([48, 110, 275, 460][i], y, t, 8, CINZA, true)).join('');
    y -= 12;
  };
  novaPagina(true);
  let diaAtual = '';
  itens.forEach(a => {
    const dia = new Date(a.inicio).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
    if (y < (dia === diaAtual ? 90 : 112)) { novaPagina(); diaAtual = ''; }
    if (dia !== diaAtual) {
      diaAtual = dia;
      p += caixa(40, y - 18, 515, 18, '0.88 0.93 1') + escrever(48, y - 12.5, dia.charAt(0).toUpperCase() + dia.slice(1), 9, '0.1 0.25 0.55', true);
      y -= 18;
    }
    const [fundo, cor] = SELO[a.status] || SELO.cancelado;
    p += escrever(48, y - 15, horaDe(a.inicio), 11, undefined, true)
      + escrever(110, y - 14, corta(a.nome, 28), 10, undefined, true) + escrever(110, y - 26, a.telefone, 8, CINZA)
      + escrever(275, y - 14, corta(a.servicos, 34), 9) + escrever(275, y - 26, corta(a.profissional, 36), 8, CINZA)
      + caixa(456, y - 22, 99, 15, fundo) + escrever(462, y - 17.5, STATUS[a.status], 8, cor, true)
      + caixa(40, y - 34, 515, 0.6, '0.88 0.89 0.91');
    y -= 34;
  });
  paginas.push(p);

  const fonte = (nome: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${nome} /Encoding /WinAnsiEncoding >>`;
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '', fonte('Helvetica'), fonte('Helvetica-Bold')];
  const filhos = paginas.map((corpo, n) => {
    const texto = corpo + escrever(500, 28, `${n + 1} de ${paginas.length}`, 8, CINZA);
    const id = objs.length + 1;
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id + 1} 0 R >>`);
    objs.push(`<< /Length ${texto.length} >>\nstream\n${texto}\nendstream`);
    return `${id} 0 R`;
  });
  objs[1] = `<< /Type /Pages /Kids [${filhos.join(' ')}] /Count ${filhos.length} >>`;

  let pdf = '%PDF-1.4\n';
  const pos = objs.map((o, i) => { const p = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${pos.map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`
    + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new File([Uint8Array.from(pdf, c => c.charCodeAt(0))], 'relatorio-agenda.pdf', { type: 'application/pdf' });
}

export function baixar(arquivo: File) {
  const url = URL.createObjectURL(arquivo);
  const a = Object.assign(document.createElement('a'), { href: url, download: arquivo.name });
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
