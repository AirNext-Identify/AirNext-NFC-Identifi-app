import { slotsDoDia, toMin, type AgendaConfig } from './agendamentoPro';

export type Status = 'pendente' | 'confirmado' | 'compareceu' | 'cancelado' | 'expirado';
export type Ocupado = { inicio: string; fim: string; profissional: string };
export type Agendamento = Ocupado & { codigo?: string; presenca: '' | 'perguntado' | 'sim'; visto: boolean; id: string; nome: string; telefone: string; servicos: string; obs: string; status: Status };

export const STATUS: Record<Status, string> = {
  pendente: 'Novo pedido', confirmado: 'Confirmado', compareceu: 'Chegou', cancelado: 'Cancelado', expirado: 'Não compareceu',
};
export const ativo = (a: Agendamento) => a.status === 'pendente' || a.status === 'confirmado';
export const horaDe = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
export const quando = (iso: string) => `${new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${horaDe(iso)}`;

export function horariosLivres(cfg: AgendaConfig, duracao: number, dia: Date, ocupados: Ocupado[], profissional = '', now = new Date()) {
  return slotsDoDia(cfg, duracao, dia, now).filter(h => {
    const ini = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), 0, toMin(h)).getTime();
    const fim = ini + duracao * 60_000;
    return !ocupados.some(o => ini < Date.parse(o.fim) && fim > Date.parse(o.inicio)
      && (!profissional || !o.profissional || o.profissional === profissional));
  });
}
