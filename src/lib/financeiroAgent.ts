import { brl, fmtDay, normalizeName, type Fechamento, type Resumo } from './financeiro';

/** Tudo que o agente precisa saber (montado pela tela do Financeiro). */
export interface AgentContext {
  today: string;
  all: Resumo;                 // todas as vendas e despesas
  caixa: Resumo;               // caixa aberto até hoje
  openSince: string | null;    // dia da venda aberta mais antiga
  pendingCount: number;        // pedidos do site em andamento
  pendingValue: number;
  lastClosing: Fechamento | null;
  closingsCount: number;
  customersPending: string[];  // nomes de clientes ativos sem venda lançada
  productsNoCost: string[];
  noPayment: number;           // vendas sem forma de pagamento
  aboveList: { customer: string; product: string; over: number }[];
  duplicates: string[];
  byCustomer: { name: string; gross: number; count: number }[];
  expensesByCategory: { category: string; amount: number }[];
}

export type AgentTab = 'resumo' | 'caixa' | 'vendas' | 'despesas' | 'custos' | 'historico';
export type Level = 'alerta' | 'atencao' | 'info' | 'ok';
export interface Insight { id: string; level: Level; title: string; detail: string; action?: { label: string; tab: AgentTab } }

const daysBetween = (from: string, to: string) =>
  Math.max(0, Math.round((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / 864e5));
const pctText = (n: number) => `${n.toFixed(1).replace('.', ',')}%`;
const ORDER: Record<Level, number> = { alerta: 0, atencao: 1, info: 2, ok: 3 };

/** Analisa os números e devolve alertas e dicas, do mais urgente ao menos. */
export function buildInsights(c: AgentContext): Insight[] {
  const out: Insight[] = [];
  const { all, caixa } = c;

  if (all.gross > 0 && all.net < 0) {
    out.push({ id: 'neg', level: 'alerta', title: 'Lucro líquido negativo', detail: `Custos, taxas e despesas somam mais que a receita: ${brl(all.net)}. Revise despesas e custos dos produtos.`, action: { label: 'Ver despesas', tab: 'despesas' } });
  }
  if (c.duplicates.length) {
    out.push({ id: 'dup', level: 'alerta', title: 'Possível venda duplicada', detail: `Mesmo cliente, mesmo valor e mesmo dia: ${c.duplicates.slice(0, 3).join('; ')}. Se for engano, exclua uma delas.`, action: { label: 'Ver vendas', tab: 'vendas' } });
  }
  if (c.lastClosing && c.lastClosing.counted_amount != null) {
    const diff = c.lastClosing.counted_amount - (c.lastClosing.gross - c.lastClosing.fees);
    if (Math.abs(diff) >= 0.01) {
      out.push({ id: 'diff', level: 'alerta', title: 'Último fechamento não bateu', detail: `Em ${fmtDay(c.lastClosing.period_end)} a conferência teve diferença de ${brl(diff)}. Vale rever Pix e cartão desse período.`, action: { label: 'Ver fechamentos', tab: 'historico' } });
    }
  }
  if (c.customersPending.length) {
    const names = c.customersPending.slice(0, 4).join(', ') + (c.customersPending.length > 4 ? '…' : '');
    out.push({ id: 'pend-cli', level: 'atencao', title: `${c.customersPending.length} cliente(s) ativo(s) sem venda lançada`, detail: `${names}. Enquanto não lançar, a receita bruta fica menor que a real.`, action: { label: 'Lançar vendas', tab: 'vendas' } });
  }
  if (c.aboveList.length) {
    const first = c.aboveList[0];
    out.push({ id: 'above', level: 'atencao', title: 'Venda cobrada acima da tabela', detail: `${first.customer}: ${first.product} saiu ${brl(first.over)} acima da tabela${c.aboveList.length > 1 ? ` (e mais ${c.aboveList.length - 1})` : ''}. Confira se incluiu algo a mais ou se o valor foi digitado errado.`, action: { label: 'Ver vendas', tab: 'vendas' } });
  }
  if (caixa.count > 0 && c.openSince) {
    const d = daysBetween(c.openSince, c.today);
    if (d > 30) out.push({ id: 'open-long', level: 'atencao', title: `Caixa aberto há ${d} dias`, detail: `${caixa.count} venda(s) somando ${brl(caixa.gross)} ainda não foram fechadas. Fechar com frequência facilita a conferência.`, action: { label: 'Fechar caixa', tab: 'caixa' } });
    else out.push({ id: 'open', level: 'info', title: `Caixa aberto: ${brl(caixa.gross)}`, detail: `${caixa.count} venda(s) desde ${fmtDay(c.openSince)}. Lucro previsto ${brl(caixa.net)}.`, action: { label: 'Ir para o caixa', tab: 'caixa' } });
  }
  if (c.productsNoCost.length) {
    out.push({ id: 'nocost', level: 'atencao', title: 'Lucro pode estar superestimado', detail: `${c.productsNoCost.length} produto(s) vendido(s) sem custo cadastrado (${c.productsNoCost.slice(0, 3).join(', ')}${c.productsNoCost.length > 3 ? '…' : ''}).`, action: { label: 'Cadastrar custos', tab: 'custos' } });
  }
  if (all.gross > 0 && all.expensesTotal / all.gross > 0.4) {
    out.push({ id: 'exp', level: 'atencao', title: 'Despesas pesadas', detail: `As despesas já são ${pctText((all.expensesTotal / all.gross) * 100)} da receita bruta (${brl(all.expensesTotal)}).`, action: { label: 'Ver despesas', tab: 'despesas' } });
  }
  if (all.listTotal > 0 && all.discounts > 0) {
    const rate = (all.discounts / all.listTotal) * 100;
    out.push({ id: 'disc', level: rate > 15 ? 'atencao' : 'info', title: `Descontos: ${pctText(rate)} do valor de tabela`, detail: `Você deixou de receber ${brl(all.discounts)} em descontos. ${rate > 15 ? 'Está acima de 15%: vale combinar um limite de desconto.' : 'Dentro de um nível saudável.'}` });
  }
  if (c.noPayment > 0) {
    out.push({ id: 'nopay', level: 'info', title: `${c.noPayment} venda(s) sem forma de pagamento`, detail: 'Sem Pix ou cartão informado, a taxa de pagamento não entra no cálculo do lucro.' });
  }
  if (c.pendingCount > 0) {
    out.push({ id: 'pending', level: 'info', title: `${brl(c.pendingValue)} a receber`, detail: `${c.pendingCount} pedido(s) do site ainda em andamento. Só entram na receita quando forem pagos.` });
  }
  if (all.gross > 0 && all.costs > 0 && all.margin < 20) {
    out.push({ id: 'margin', level: 'info', title: `Margem líquida de ${pctText(all.margin)}`, detail: 'Está baixa. Veja quais produtos têm menos lucro na aba Resumo.', action: { label: 'Ver produtos', tab: 'resumo' } });
  }

  if (!out.some((i) => i.level !== 'info')) {
    out.push({ id: 'ok', level: 'ok', title: 'Tudo em ordem', detail: 'Não encontrei nada fora do normal nos seus números.' });
  }
  return out.sort((a, b) => ORDER[a.level] - ORDER[b.level]);
}

export interface AgentAnswer { text: string; bullets?: string[] }

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));

export const SUGGESTED_QUESTIONS = [
  'Qual minha receita bruta?',
  'Quanto tenho de lucro?',
  'Quanto dei de desconto?',
  'Como está o caixa aberto?',
  'Quais produtos mais vendem?',
  'Quem mais comprou?',
];

/** Responde perguntas em português usando só os seus dados (sem internet, sem IA externa). */
export function answerQuestion(question: string, c: AgentContext): AgentAnswer {
  const q = normalizeName(question);
  const { all, caixa } = c;

  if (!q) return { text: 'Escreva uma pergunta, por exemplo: "qual minha receita bruta?".' };

  if (has(q, 'ajuda', 'o que voce faz', 'o que voce sabe', 'comandos')) {
    return { text: 'Eu analiso os seus números do Financeiro. Pergunte sobre:', bullets: ['receita bruta e ticket médio', 'lucro líquido', 'descontos e vendas acima da tabela', 'caixa aberto e último fechamento', 'despesas e taxas', 'produtos e clientes que mais vendem', 'pedidos a receber'] };
  }
  if (has(q, 'ultimo fechamento', 'ultimo caixa', 'historico', 'fechamentos')) {
    const f = c.lastClosing;
    if (!f) return { text: 'Ainda não há nenhum caixa fechado.' };
    return { text: `O último fechamento foi de ${fmtDay(f.period_start)} a ${fmtDay(f.period_end)}: receita bruta ${brl(f.gross)}, lucro líquido ${brl(f.net)}, ${f.orders_count} pedido(s).`, bullets: [`Já foram feitos ${c.closingsCount} fechamento(s).`] };
  }
  if (has(q, 'caixa', 'fechar', 'aberto')) {
    if (!caixa.count && !caixa.expensesTotal) return { text: 'O caixa está zerado: todas as vendas já foram fechadas.' };
    const since = c.openSince ? ` desde ${fmtDay(c.openSince)}` : '';
    return { text: `O caixa aberto tem ${brl(caixa.gross)} de receita bruta em ${caixa.count} venda(s)${since}.`, bullets: [`Recebimento esperado (menos taxas): ${brl(caixa.gross - caixa.fees)}`, `Custos + despesas: ${brl(caixa.costs + caixa.expensesTotal)}`, `Lucro líquido previsto: ${brl(caixa.net)}`] };
  }
  if (has(q, 'desconto', 'tabela')) {
    if (has(q, 'acima')) {
      if (!c.aboveList.length) return { text: 'Nenhuma venda foi cobrada acima da tabela.' };
      return { text: `${c.aboveList.length} venda(s) acima da tabela:`, bullets: c.aboveList.map((a) => `${a.customer} · ${a.product}: ${brl(a.over)} acima`) };
    }
    if (all.discounts <= 0) return { text: 'Não encontrei descontos. Se esperava algum, confira os preços de tabela em Custos e taxas.' };
    const top = [...all.products].filter((p) => p.discount > 0).sort((a, b) => b.discount - a.discount).slice(0, 3);
    return { text: `Você deu ${brl(all.discounts)} em descontos (${pctText((all.discounts / all.listTotal) * 100)} do valor de tabela de ${brl(all.listTotal)}).`, bullets: top.map((p) => `${p.name}: ${brl(p.discount)}`) };
  }
  if (has(q, 'lucro', 'liquido', 'sobrou', 'ganhei')) {
    return { text: `O lucro líquido é ${brl(all.net)} (margem de ${pctText(all.margin)}).`, bullets: [`Receita bruta ${brl(all.gross)}`, `Taxas ${brl(all.fees)}`, `Custo dos produtos ${brl(all.costs)}`, `Despesas ${brl(all.expensesTotal)}`] };
  }
  if (has(q, 'despesa', 'gasto', 'gastei')) {
    if (!all.expensesTotal) return { text: 'Nenhuma despesa lançada ainda.' };
    return { text: `As despesas somam ${brl(all.expensesTotal)}.`, bullets: c.expensesByCategory.slice(0, 4).map((e) => `${e.category}: ${brl(e.amount)}`) };
  }
  if (has(q, 'taxa', 'pix', 'cartao', 'maquininha')) {
    return { text: `As taxas de pagamento somam ${brl(all.fees)}.`, bullets: all.payments.map((p) => `${p.label}: ${p.count} pedido(s), ${brl(p.gross)}`) };
  }
  if (has(q, 'ticket', 'medio', 'media')) {
    return { text: `O ticket médio é ${brl(all.avg)} em ${all.count} venda(s).` };
  }
  if (has(q, 'produto', 'mais vend')) {
    if (!all.products.length) return { text: 'Ainda não há vendas.' };
    return { text: 'Produtos por receita:', bullets: all.products.slice(0, 5).map((p) => `${p.name}: ${p.qty} un. · ${brl(p.revenue)}`) };
  }
  if (has(q, 'cliente', 'comprou', 'quem')) {
    if (!c.byCustomer.length) return { text: 'Ainda não há vendas.' };
    return { text: 'Clientes por valor comprado:', bullets: c.byCustomer.slice(0, 5).map((x) => `${x.name}: ${brl(x.gross)} (${x.count} venda${x.count > 1 ? 's' : ''})`) };
  }
  if (has(q, 'pendente', 'receber', 'andamento', 'falta')) {
    const extra = c.customersPending.length ? [`${c.customersPending.length} cliente(s) ativo(s) sem venda lançada.`] : [];
    return { text: c.pendingCount ? `Há ${brl(c.pendingValue)} em ${c.pendingCount} pedido(s) do site ainda em andamento.` : 'Não há pedidos do site em andamento.', bullets: extra };
  }
  if (has(q, 'receita', 'faturamento', 'faturei', 'bruto', 'vendi', 'vendas', 'total')) {
    return { text: `A receita bruta é ${brl(all.gross)} em ${all.count} venda(s), ${all.items} item(ns).`, bullets: [`Ticket médio ${brl(all.avg)}`, ...(all.discounts > 0 ? [`Valor de tabela ${brl(all.listTotal)} · descontos ${brl(all.discounts)}`] : []), ...(c.customersPending.length ? [`Atenção: ${c.customersPending.length} cliente(s) ativo(s) ainda sem venda lançada.`] : [])] };
  }
  return { text: 'Não entendi essa pergunta. Tente uma destas:', bullets: SUGGESTED_QUESTIONS };
}
