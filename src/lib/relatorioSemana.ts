/**
 * Cálculos da semana usados pela agenda e pelo relatório em PDF.
 */
import { type Agendamento, type Status } from './agendamentos';

export const intervaloSemana = (offset = 0, base = new Date()) => {
  const ini = new Date(base);
  ini.setHours(0, 0, 0, 0);
  ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7) + offset * 7); // segunda-feira
  const fim = new Date(ini);
  fim.setDate(ini.getDate() + 7);
  return { ini, fim };
};

export const daSemana = (lista: Agendamento[], offset = 0) => {
  const { ini, fim } = intervaloSemana(offset);
  return lista
    .filter(x => { const d = new Date(x.inicio); return d >= ini && d < fim; })
    .sort((a, b) => +new Date(a.inicio) - +new Date(b.inicio));
};

export const contar = (itens: Agendamento[]) => {
  const n = (s: Status) => itens.filter(x => x.status === s).length;
  return { total: itens.length, pendente: n('pendente'), confirmado: n('confirmado'), compareceu: n('compareceu'), cancelado: n('cancelado'), expirado: n('expirado') };
};

export const rotuloDia = (d: Date, longo = true) =>
  d.toLocaleDateString('pt-BR', longo ? { weekday: 'long', day: '2-digit', month: '2-digit' } : { day: '2-digit', month: '2-digit' });

/** WhatsApp do dono, vindo do perfil. Ajuste as chaves se o seu cadastro usar outro nome. */
export function numeroCadastrado(perfil: any): string {
  const d = perfil?.profileData || {};
  const candidatos = [d.whatsapp, d.whatsApp, d.telefoneWhatsapp, d.telefone, d.celular, perfil?.whatsapp];
  const achado = candidatos.find(v => v && String(v).replace(/\D/g, '').length >= 10);
  return achado ? String(achado) : '';
}
