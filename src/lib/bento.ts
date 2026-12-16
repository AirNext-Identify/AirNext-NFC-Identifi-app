/** Bento sem IA: entende frases comuns (datas, nomes, períodos) usando só os dados da agenda. */
import { ymd, type AgendaConfig } from './agendamentoPro';
import { STATUS, ativo, horaDe, horariosLivres, quando, type Agendamento } from './agendamentos';

export type Resposta = { texto: string; calendario?: boolean; dia?: string; limpar?: boolean; relatorio?: { titulo: string; ids: string[] }; atalho?: { tipo: 'detalhes' | 'chegada' | 'mensagem'; ids: string[] }; selecao?: { verbo: 'Cancelar' | 'Excluir'; ids: string[] } };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const SEMANA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
type Periodo = { ini: Date; fim: Date; rotulo: string; dias: number };

function periodo(q: string, now: Date): Periodo | null {
  const d = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
  const faixa = (n: number, dias: number, rotulo: string): Periodo => ({ ini: d(n), fim: d(n + dias), rotulo, dias });
  const um = (n: number, rotulo?: string) => faixa(n, 1, rotulo || `em ${d(n).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })}`);
  const ateSegunda = ((8 - now.getDay()) % 7) || 7;
  const proxima = /semana que vem|proxima semana|semana seguinte/.test(q);
  const semana = SEMANA.findIndex(s => new RegExp(`\\b${s}\\b`).test(q));
  if (/depois de amanha/.test(q)) return um(2);
  if (/\bamanha\b/.test(q)) return um(1, 'amanhã');
  if (/\bhoje\b/.test(q)) return um(0, 'hoje');
  const data = q.match(/\b(\d{1,2})\/(\d{1,2})\b/) || q.match(/\bdia (\d{1,2})\b/);
  if (data) {
    const dia = Number(data[1]);
    const mes = data[2] ? Number(data[2]) - 1 : now.getMonth() + (dia < now.getDate() ? 1 : 0);
    const alvo = new Date(now.getFullYear(), mes, dia);
    if (alvo < d(-31)) alvo.setFullYear(alvo.getFullYear() + 1);
    return um(Math.round((alvo.getTime() - d(0).getTime()) / 864e5));
  }
  if (semana >= 0) return um(proxima ? ateSegunda + ((semana + 6) % 7) : (semana - now.getDay() + 7) % 7);
  if (proxima) return faixa(ateSegunda, 7, 'na semana que vem');
  if (/\bsemana\b/.test(q)) return faixa(0, ateSegunda, 'nesta semana');
  const fimMes = (m: number) => new Date(now.getFullYear(), now.getMonth() + m, 1);
  const entre = (ini: Date, fim: Date, rotulo: string) => ({ ini, fim, rotulo, dias: Math.round((fim.getTime() - ini.getTime()) / 864e5) });
  if (/mes que vem|proximo mes/.test(q)) return entre(fimMes(1), fimMes(2), 'no mês que vem');
  if (/\bmes\b/.test(q)) return entre(d(0), fimMes(1), 'neste mês');
  return null;
}

export function entender(pergunta: string, lista: Agendamento[], cfg: AgendaConfig, now = new Date()): Resposta {
  const q = norm(pergunta);
  const p = periodo(q, now);
  const turno = /\bmanha\b/.test(q) ? [0, 12] : /\btarde\b/.test(q) ? [12, 18] : /\bnoite\b/.test(q) ? [18, 24] : null;
  const hm = q.match(/\b(\d{1,2})(?:h(\d{2})?|:(\d{2}))(?!\w)/) || q.match(/\bas (\d{1,2})\b/);
  const hora = hm ? `${hm[1].padStart(2, '0')}:${hm[2] || hm[3] || '00'}` : '';
  const palavras = new Set(q.split(/[^a-z0-9]+/));
  const nomes = lista.filter(a => norm(a.nome).split(/\s+/).some(n => n.length >= 3 && !SEMANA.includes(n) && palavras.has(n)));

  const noTurno = (h: number) => !turno || (h >= turno[0] && h < turno[1]);
  const filtrar = (l: Agendamento[]) => l.filter(a => {
    const t = new Date(a.inicio);
    return (!p || (t >= p.ini && t < p.fim)) && noTurno(t.getHours()) && (!hora || horaDe(a.inicio) === hora) && (!nomes.length || nomes.includes(a));
  });
  const linhas = (titulo: string, l: Agendamento[]): Resposta => ({
    texto: l.length ? `${titulo} (${l.length}):\n${l.map(a => `• ${quando(a.inicio)}, ${a.nome}, ${a.servicos} (${STATUS[a.status]})`).join('\n')}` : `${titulo}: nada encontrado.`,
  });
  const futuros = lista.filter(a => ativo(a) && Date.parse(a.fim) > now.getTime());
  const sufixo = p ? ` ${p.rotulo}` : '';

  if (/limp/.test(q) && /historico/.test(q)) return { texto: '', limpar: true };

  if (/relatorio|\bpdf\b/.test(q)) {
    const mes = (m: number) => ({ ini: new Date(now.getFullYear(), now.getMonth() + m, 1), fim: new Date(now.getFullYear(), now.getMonth() + m + 1, 1) });
    const semana = (s: number) => { const ini = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7 + 7 * s); return { ini, fim: new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 7) }; };
    const [faixa, titulo] = /tudo|todos|geral|completo/.test(q) ? [null, 'Relatório completo']
      : /mes passado/.test(q) ? [mes(-1), 'Relatório do mês passado']
      : /semana passada/.test(q) ? [semana(-1), 'Relatório da semana passada']
      : /semana que vem|proxima semana/.test(q) ? [semana(1), 'Relatório da próxima semana']
      : /\bsemana\b/.test(q) ? [semana(0), 'Relatório desta semana']
      : p && !/\bmes\b/.test(q) ? [p, `Relatório ${p.rotulo}`]
      : /mes que vem|proximo mes/.test(q) ? [mes(1), 'Relatório do próximo mês'] : [mes(0), 'Relatório deste mês'];
    const itens = lista.filter(a => (!faixa || (new Date(a.inicio) >= faixa.ini && new Date(a.inicio) < faixa.fim)) && (!nomes.length || nomes.includes(a)));
    return itens.length ? { texto: `${titulo}: ${itens.length} agendamento(s). O PDF está pronto.`, relatorio: { titulo, ids: itens.map(a => a.id) } }
      : { texto: `${titulo}: nenhum agendamento para colocar no PDF.` };
  }

  const tipo = /detalh|informac|\bficha\b|dados d/.test(q) ? 'detalhes' as const
    : /confirm\w* (a )?chegada|marc\w* (a )?chegada|\bchegou\b/.test(q) && !/quem/.test(q) ? 'chegada' as const
    : /mensagem|whats|\bavis(a|ar|e)\b|pergunt\w*|lembr(a|ar|e|ete)\b/.test(q) ? 'mensagem' as const : null;
  if (tipo) {
    const alvo = filtrar(tipo === 'detalhes' && (nomes.length || p) ? lista : futuros).slice(0, 8);
    const titulos = { detalhes: 'De quem você quer ver os detalhes?', chegada: 'Quem chegou?', mensagem: 'Para quem devo abrir a mensagem no WhatsApp?' };
    return alvo.length ? { texto: titulos[tipo], atalho: { tipo, ids: alvo.map(a => a.id) } } : { texto: 'Não achei agendamento com essas informações.' };
  }

  const excluir = /\b(exclu\w*|apag\w*|delet\w*)/.test(q);
  const cancelar = /\b(anul\w*|cancel(a|ar|e)|desmar\w*|libera(r)?|libere)\b/.test(q) || /nao (vai|vou|pode|consegue|podera)( poder| conseguir)? (vir|comparecer|ir)\b/.test(q);
  if (excluir || cancelar) {
    const alvo = filtrar(excluir ? lista : futuros);
    const verbo = excluir ? 'Excluir' as const : 'Cancelar' as const;
    return alvo.length ? { texto: `Selecione o que devo ${verbo.toLowerCase()} e confirme.`, selecao: { verbo, ids: alvo.map(a => a.id) } }
      : { texto: `Não achei agendamento para ${verbo.toLowerCase()} com essas informações. Tente o nome do cliente ou o dia.` };
  }

  if (/\blivres?\b|\bvagas?\b|disponi|encaix|\bfolg|brecha|calendario|posso (agendar|marcar)|tem horario|horarios? (pra|para) marcar/.test(q)) {
    const ocupados = lista.filter(a => ativo(a) || a.status === 'compareceu');
    const duracao = cfg.servicos.length ? Math.min(...cfg.servicos.map(s => s.duracao)) : 30;
    const livres = (d: Date) => horariosLivres(cfg, duracao, d, ocupados, '', now).filter(h => noTurno(Number(h.slice(0, 2))));
    if (!p) return { texto: 'Aqui está sua agenda. Toque em um dia verde para ver os horários.', calendario: true };
    const dias = Array.from({ length: p.dias }, (_, i) => new Date(p.ini.getFullYear(), p.ini.getMonth(), p.ini.getDate() + i, 12))
      .map(d => ({ d, h: livres(d) })).filter(x => x.h.length);
    if (!dias.length) return { texto: `Não há horário livre ${p.rotulo}${turno ? ' nesse período do dia' : ''}. Veja outras datas:`, calendario: true };
    const resumo = p.dias === 1 ? `Livre ${p.rotulo}: ${dias[0].h.join(', ')}`
      : `Dias com vaga ${p.rotulo}:\n${dias.map(x => `• ${x.d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}: ${x.h.length} horários`).join('\n')}`;
    return { texto: `${resumo}\n(atendimento de ${duracao} min)`, calendario: true, dia: ymd(dias[0].d) };
  }

  if (/confirm|chegada|aguard|pendente/.test(q)) return linhas(`Aguardando você${sufixo}`, filtrar(lista.filter(ativo)));
  if (/cancelad|expirad|falt(ou|aram|as)|nao (veio|vieram|compareceu|apareceu)/.test(q)) return linhas(`Cancelados ou sem comparecimento${sufixo}`, filtrar(lista.filter(a => a.status === 'cancelado' || a.status === 'expirado')));
  if (/proximo/.test(q) && !p) return linhas('Próximo atendimento', filtrar(futuros).slice(0, 1));

  const agenda = filtrar(p ? lista.filter(a => a.status !== 'cancelado') : futuros);
  if (/quant[oa]s/.test(q)) return { texto: `Você tem ${agenda.length} agendamento(s)${p ? sufixo : ' pela frente'}.` };
  if (nomes.length) return linhas(`Agendamentos de ${nomes[nomes.length - 1].nome}`, agenda.length ? agenda : filtrar(lista).slice(-5));
  if (p || turno || hora || /quem|agenda|marcad|tenho|client|compromisso|atend/.test(q)) return linhas(p ? `Agenda ${p.rotulo}` : 'Próximos agendamentos', agenda);

  if (/^(oi|ola|bom dia|boa tarde|boa noite|obrigad|valeu)/.test(q)) return { texto: 'Oi! Estou aqui. Quer ver a agenda, os horários livres ou desmarcar alguém?' };
  return { texto: 'Ainda não entendi. Tente, por exemplo: "quem vem semana que vem?", "tem vaga sexta à tarde?" ou "desmarca a Maria".' };
}
