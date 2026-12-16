import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { tocar } from '../../lib/sons';
import CalendarioLivre from '../../components/CalendarioLivre';
import SelecionarAgendamentos from '../../components/SelecionarAgendamentos';
import RelatorioNoChat from '../../components/RelatorioNoChat';
import AgenteBento from '../../components/AgenteBento';
import PushToggle from '../../components/PushToggle';
import { useToast } from '../../components/Toast';
import { baixar, relatorioPdf } from '../../lib/relatorioPdf';
import { entender } from '../../lib/bento';
import { supabase } from '../../lib/supabase';
import { parseAgenda } from '../../lib/agendamentoPro';
import { buildWhatsappUrl, normalizeWhatsappNumber } from '../../lib/catalogoPro';
import { STATUS, ativo, horaDe, quando, type Agendamento, type Status } from '../../lib/agendamentos';

const COR: Record<Status, string> = { pendente: 'bg-amber-500/20 text-amber-300', confirmado: 'bg-sky-500/20 text-sky-300', compareceu: 'bg-emerald-500/20 text-emerald-300', cancelado: 'bg-zinc-700 text-zinc-300', expirado: 'bg-red-500/20 text-red-300' };
const ABAS = ['Hoje', 'Próximos', 'Histórico'] as const;

const btn = 'min-h-[40px] rounded-full px-4 text-sm font-semibold';
const SUGESTOES = ['O que tenho hoje?', 'Qual o próximo?', 'Quais horários estão livres?', 'Quem não veio?', 'Cancelar um horário', 'Limpar histórico', 'Detalhes', 'Relatório em PDF'];

export default function Agendamentos() {
  const { products } = useAuth();
  const toast: any = useToast();
  const perfis = (products || []).filter((p: any) => parseAgenda(p.profileData?.__agendamento).servicos.length);
  const [sel, setSel] = useState('');
  const perfil: any = perfis.find((p: any) => p.id === sel) || perfis[0];
  const id: string | undefined = perfil?.id;
  const [lista, setLista] = useState<Agendamento[]>([]);
  const [tol, setTol] = useState(15);
  const [erro, setErro] = useState('');
  const [chat, setChat] = useState<{ eu: boolean; texto: string; relatorio?: string[]; calendario?: boolean; dia?: string; selecao?: { verbo: 'Cancelar' | 'Excluir'; ids: string[] }; acoes?: { rotulo: string; neutro?: boolean; fazer: () => void }[] }[]>([]);
  const [pensando, setPensando] = useState(false);
  const [armado, setArmado] = useState('');
  const [msg, setMsg] = useState('');
  const [aba, setAba] = useState<(typeof ABAS)[number]>('Hoje');
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState('');

  const carregar = useCallback(async () => {
    if (!id) return;
    await supabase.rpc('expirar_agendamentos');
    const [ags, aj] = await Promise.all([
      supabase.from('agendamentos').select('*').eq('product_id', id).order('inicio', { ascending: false }).limit(500),
      supabase.from('agenda_ajustes').select('tolerancia').eq('product_id', id).maybeSingle(),
    ]);
    setErro(ags.error ? `Não foi possível carregar a agenda: ${ags.error.message}` : '');
    setLista(((ags.data as Agendamento[]) || []).reverse());
    setTol(aj.data?.tolerancia ?? 15);
  }, [id]);

  useEffect(() => {
    setLista([]); setChat([]);
    void carregar();
    const t = window.setInterval(carregar, 30_000);
    window.addEventListener('agenda:novo', carregar);
    return () => { window.clearInterval(t); window.removeEventListener('agenda:novo', carregar); };
  }, [carregar]);

  const proprios = useRef(new Set<string>());
  const falhou = (m: string) => { setErro(m); toast?.error?.(m); };
  const mudar = async (a: Agendamento, status: Status) => {
    if (status === 'cancelado') proprios.current.add(a.id);
    const { data, error } = await supabase.from('agendamentos').update({ status })
      .eq('id', a.id).in('status', ['pendente', 'confirmado']).select('id');
    if (error || !data?.length) falhou('Esse agendamento já mudou. A lista foi atualizada.');
    await carregar();
  };
  const marcar = async (a: Agendamento, campos: Partial<Agendamento>) => {
    const { error } = await supabase.from('agendamentos').update(campos).eq('id', a.id);
    if (error) falhou('Não foi possível salvar. Confira se o agendamentos_completo.sql foi executado.');
    await carregar();
  };
  const abrir = (a: Agendamento) => { setAberto(a.id); if (!a.visto) void marcar(a, { visto: true }); };
  const perguntarPresenca = (a: Agendamento) => {
    const texto = `Olá, ${a.nome}! Seu horário (${a.servicos}) é em ${quando(a.inicio)}. Você vai comparecer? Responda SIM ou NÃO.`;
    window.open(buildWhatsappUrl(normalizeWhatsappNumber(a.telefone), texto), '_blank', 'noopener,noreferrer');
    void marcar(a, { presenca: 'perguntado' });
  };
  const salvarTol = async (v: number) => {
    setTol(v);
    const { error } = await supabase.from('agenda_ajustes').upsert({ product_id: id, tolerancia: v });
    if (error) falhou('Não foi possível salvar o tempo de espera.');
  };
  // Qualquer ação faz o Bento olhar para o computador e digitar.
  const [digitando, setDigitando] = useState(0);
  useEffect(() => {
    if (!digitando) return;
    const t = window.setTimeout(() => setDigitando(0), 1500);
    return () => window.clearTimeout(t);
  }, [digitando]);
  // Rola só a conversa (não a página) até o começo da última mensagem.
  const mostrar = useCallback((el: HTMLDivElement | null) => {
    const caixa = el?.parentElement;
    if (el && caixa) caixa.scrollTop += el.getBoundingClientRect().top - caixa.getBoundingClientRect().top;
  }, []);
  const apagar = async (ids?: string[]) => {
    const q = supabase.from('agendamentos').delete().eq('product_id', id);
    const { data, error } = await (ids ? q.in('id', ids) : q.in('status', ['compareceu', 'cancelado', 'expirado'])).select('id');
    if (error) falhou('Não foi possível excluir. Tente de novo.');
    else { const t = `Pronto, ${data?.length || 0} agendamento(s) excluído(s).`; setChat(c => [...c.map(m => ({ ...m, acoes: undefined })), { eu: false, texto: t }]); }
    setAberto(''); setArmado('');
    await carregar();
  };
  // Primeiro toque arma, segundo confirma.
  const confirmar = (chave: string, fazer: () => void) => armado === chave ? fazer() : setArmado(chave);
  const cancelar = async (ids: string[]) => {
    ids.forEach(i => proprios.current.add(i));
    const { data, error } = await supabase.from('agendamentos').update({ status: 'cancelado' }).eq('product_id', id).in('id', ids).in('status', ['pendente', 'confirmado']).select('id');
    if (error) falhou('Não foi possível cancelar. Tente de novo.');
    else {
      const t = `Pronto, cancelei ${data?.length || 0} horário(s). Já estão livres de novo.`;
      setChat(c => [...c.map(m => ({ ...m, selecao: undefined })), { eu: false, texto: t }]);
    }
    await carregar();
  };
  // Com IA quando disponível; se falhar, o Bento responde pelas palavras-chave.
  const semIA = useRef(false);
  const pensar = async (texto: string) => {
    // Relatório, detalhes e atalhos o próprio painel resolve.
    const local = entender(texto, lista, parseAgenda(perfil.profileData?.__agendamento));
    if (semIA.current || local.relatorio || local.atalho) return responderBento(texto);
    const { data, error } = await supabase.functions.invoke('agente-agenda', { body: { product_id: id, pergunta: texto, historico: chat.map(m => ({ eu: m.eu, texto: m.texto })) } });
    if (error || !data?.texto) { semIA.current = true; return responderBento(texto); }
    const selecao = data.acao === 'cancelar' || data.acao === 'excluir'
      ? { verbo: (data.acao === 'cancelar' ? 'Cancelar' : 'Excluir') as 'Cancelar' | 'Excluir', ids: data.ids as string[] } : undefined;
    return { texto: data.texto as string, selecao, calendario: data.acao === 'calendario', acoes: data.acao === 'limpar' ? responderBento('limpar histórico').acoes : undefined };
  };
  const responderBento = (texto: string) => {
    const r = entender(texto, lista, parseAgenda(perfil.profileData?.__agendamento));
    const botao = (rotulo: string, fazer: () => void) => ({ rotulo, fazer, neutro: true });
    if (r.relatorio) {
      const itens = lista.filter(x => r.relatorio!.ids.includes(x.id));
      const pdf = relatorioPdf(r.relatorio.titulo, perfil.profileData?.nomeEmpresa || 'Agenda', itens);
      const acoes = [botao('Baixar PDF', () => baixar(pdf))];
      if (navigator.canShare?.({ files: [pdf] })) acoes.push(botao('Enviar PDF (WhatsApp, e-mail)', () => void navigator.share({ files: [pdf], title: r.relatorio!.titulo }).catch(() => {})));
      return { texto: r.texto, acoes, relatorio: r.relatorio.ids };
    }
    if (r.atalho) {
      const { tipo, ids } = r.atalho;
      const itens = lista.filter(x => ids.includes(x.id));
      const fazer = tipo === 'detalhes' ? abrir : tipo === 'mensagem' ? perguntarPresenca : (x: Agendamento) => void mudar(x, 'compareceu');
      const verbo = { detalhes: 'Ver detalhes de', chegada: 'Confirmar chegada de', mensagem: 'Mensagem para' }[tipo];
      if (tipo === 'detalhes' && itens.length === 1) abrir(itens[0]);
      return { texto: r.texto, acoes: itens.map(x => botao(`${verbo} ${x.nome}, ${quando(x.inicio)}`, () => fazer(x))) };
    }
    if (!r.limpar) return r;
    const n = lista.filter(x => !ativo(x)).length;
    return n ? { texto: `Vou excluir ${n} item(ns) do histórico. Não dá para desfazer.`, acoes: [{ rotulo: 'Sim, limpar histórico', fazer: () => void apagar() }] } : { texto: 'O histórico já está vazio.' };
  };
  const perguntar = (texto: string) => {
    if (!texto.trim() || pensando) return;
    setChat(c => [...c, { eu: true, texto }]);
    setMsg(''); setPensando(true);
    void pensar(texto).then(r => { setChat(c => [...c, { eu: false, ...r }]); void tocar('agente'); })
      .catch(() => setChat(c => [...c, { eu: false, texto: 'Não consegui responder agora. Tente de novo.' }]))
      .finally(() => setPensando(false));
  };

  // Cancelamento feito por outra pessoa (ex.: o cliente pelo chat do perfil): o Bento avisa sozinho.
  useEffect(() => {
    const vistos = new Set<string>();
    const aoCancelar = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      if (!d.id || vistos.has(d.id) || proprios.current.has(d.id)) return;
      if (d.product_id && d.product_id !== id) return;
      vistos.add(d.id);
      const quem = d.nome || 'Um cliente';
      const o = [d.servicos, d.inicio ? quando(d.inicio) : ''].filter(Boolean).join(' em ');
      setChat(c => [...c, { eu: false, texto: `Aviso: ${quem} cancelou${o ? ` ${o}` : ' um horário'}. O horário já está livre de novo.` }]);
      setDigitando(Date.now());
    };
    window.addEventListener('agenda:cancelado', aoCancelar);
    return () => window.removeEventListener('agenda:cancelado', aoCancelar);
  }, [id]);

  if (!perfil) return <p className="text-zinc-400">Cadastre os serviços no editor do perfil (Agendamento Inteligente) para controlar sua agenda aqui.</p>;

  const hoje = new Date().toDateString();
  const termo = busca.trim().toLowerCase();
  const itens = termo
    ? lista.filter(x => `${x.nome} ${x.telefone}`.toLowerCase().includes(termo))
    : aba === 'Hoje' ? lista.filter(x => new Date(x.inicio).toDateString() === hoje)
    : aba === 'Próximos' ? lista.filter(x => ativo(x) && new Date(x.inicio).toDateString() !== hoje)
    : lista.filter(x => !ativo(x)).reverse();
  const det = lista.find(x => x.id === aberto);
  const selo = (x: Agendamento) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${COR[x.status]}`}>{STATUS[x.status]}</span>;

  return (
    <div onClickCapture={e => { if ((e.target as HTMLElement).closest('button')) setDigitando(Date.now()); }} className="grid gap-6 text-white lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="min-w-0 space-y-4">
        <h1 className="text-xl font-bold sm:text-2xl">Agendamentos</h1>
        <div className="flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap sm:items-center">
          {perfis.length > 1 && (
            <select aria-label="Perfil" className="h-11 w-full min-w-0 rounded-lg bg-zinc-800 px-3 sm:h-10 sm:w-auto" value={id} onChange={e => setSel(e.target.value)}>
              {perfis.map((p: any) => <option key={p.id} value={p.id}>{p.profileData?.nomeEmpresa || p.slug}</option>)}
            </select>
          )}
          <label className="flex items-center justify-between gap-3 sm:justify-start">Cancelar se não chegar em
            <select className="h-11 rounded-lg bg-zinc-800 px-3 sm:h-10" value={tol} onChange={e => salvarTol(Number(e.target.value))}>
              {[0, 5, 10, 15, 20, 30, 45, 60].map(v => <option key={v} value={v}>{v} min</option>)}
            </select>
          </label>
        </div>
        <div className="-mx-5"><PushToggle /></div>
        {erro && <p role="alert" className="text-sm text-red-400">{erro}</p>}
        <input aria-label="Buscar" className="h-11 w-full rounded-full bg-zinc-800 px-4 text-base sm:text-sm" placeholder="Buscar por nome ou telefone" value={busca} onChange={e => setBusca(e.target.value)} />
        <div className="grid grid-cols-3 gap-2 sm:flex">
          {ABAS.map(n => <button key={n} aria-pressed={aba === n} className={`${btn} ${aba === n ? 'bg-ap-btn text-white' : 'bg-zinc-800'}`} onClick={() => { setAba(n); setBusca(''); }}>{n}</button>)}
        </div>
        {aba === 'Histórico' && !busca && itens.length > 0 && (
          <button className={`${btn} bg-red-500/10 text-red-400`} onClick={() => confirmar('hist', () => void apagar())}>{armado === 'hist' ? 'Toque de novo para limpar' : 'Limpar histórico'}</button>
        )}
        {!itens.length && <p className="text-sm text-zinc-500">Nenhum agendamento aqui.</p>}
        {itens.map(x => (
          <article key={x.id} className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-3 sm:p-4">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="break-words font-semibold">{quando(x.inicio)} · {x.nome}{!x.visto && <span className="ml-2 text-xs text-emerald-400">Novo</span>}</p>
              <p className="truncate text-sm text-zinc-400">{x.servicos}{x.codigo ? <span className="ml-2 font-mono text-xs text-zinc-500">#{x.codigo}</span> : null}</p>
              {selo(x)}
            </div>
            <button className={`${btn} shrink-0 bg-zinc-800`} onClick={() => abrir(x)}>Detalhes</button>
          </article>
        ))}
      </div>

      {det && (
        <div role="dialog" aria-modal="true" aria-label="Detalhes do agendamento" className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 sm:items-center" onClick={() => setAberto('')}>
          <div className="max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-zinc-900 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:rounded-3xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{det.nome}</h2>{selo(det)}</div>
            <p className="text-sm text-zinc-300">{quando(det.inicio)} até {horaDe(det.fim)}<br />{det.servicos}{det.profissional && ` com ${det.profissional}`}<br />{det.telefone}</p>
            {det.obs && <p className="text-sm text-zinc-400">{det.obs}</p>}
            {ativo(det) && (
              <div className="grid gap-2">
                <button className={`${btn} bg-ap-btn text-white`} onClick={() => perguntarPresenca(det)}>Perguntar no WhatsApp se vai comparecer</button>
                {det.presenca === 'perguntado' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button className={`${btn} bg-zinc-800`} onClick={() => marcar(det, { presenca: 'sim' })}>Respondeu sim</button>
                    <button className={`${btn} bg-red-500/20 text-red-300`} onClick={() => mudar(det, 'cancelado')}>Respondeu não, liberar</button>
                  </div>
                )}
                {det.presenca === 'sim' && <p className="text-sm text-emerald-400">Presença confirmada pelo cliente.</p>}
                <button className={`${btn} bg-ap-btn text-white`} onClick={() => mudar(det, 'compareceu')}>Confirmar chegada</button>
                <button className={`${btn} text-red-400`} onClick={() => mudar(det, 'cancelado')}>Anular horário</button>
              </div>
            )}
            <button className={`${btn} w-full bg-red-500/10 text-red-400`} onClick={() => confirmar(det.id, () => void apagar([det.id]))}>{armado === det.id ? 'Toque de novo para excluir' : 'Excluir agendamento'}</button>
            <button className={`${btn} w-full bg-zinc-800`} onClick={() => setAberto('')}>Fechar</button>
          </div>
        </div>
      )}

      <aside className="flex h-[78dvh] min-h-[460px] min-w-0 flex-col rounded-2xl border border-zinc-800 bg-zinc-900 p-3 sm:p-4 lg:sticky lg:top-24 lg:h-[720px] lg:max-h-[85dvh]">
        <div className="flex items-center gap-3"><AgenteBento pensando={pensando || digitando > 0} /><div><h2 className="font-semibold">Bento</h2><p className="text-xs text-zinc-400" aria-live="polite">{pensando ? 'Digitando…' : 'Seu ajudante da agenda'}</p></div></div>
        <div className="my-3 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain border-t border-zinc-700 pt-3" aria-live="polite">
          {!chat.length && <p className="mr-8 rounded-2xl bg-zinc-800 px-3 py-2 text-sm">Oi! Sou o Bento. Pergunte sobre a agenda ou peça para excluir um agendamento.</p>}
          {chat.map((m, i) => (
            <div key={i} ref={i === chat.length - 1 ? mostrar : undefined} className={`min-w-0 max-w-full overflow-x-auto break-words rounded-2xl px-3 py-2 text-sm ${m.eu ? 'ml-8 bg-ap-btn text-white' : m.calendario ? 'bg-zinc-800' : 'mr-8 bg-zinc-800'}`}>
              <p className="whitespace-pre-line">{m.texto}</p>
              {m.selecao && <SelecionarAgendamentos verbo={m.selecao.verbo} onConfirmar={ids => void (m.selecao!.verbo === 'Cancelar' ? cancelar(ids) : apagar(ids))}
                itens={lista.filter(x => (m.selecao!.verbo === 'Excluir' || ativo(x)) && (!m.selecao!.ids.length || m.selecao!.ids.includes(x.id)))} />}
              {m.relatorio && <RelatorioNoChat itens={lista.filter(x => m.relatorio!.includes(x.id))} onDetalhes={abrir} />}
              {m.calendario && <CalendarioLivre cfg={parseAgenda(perfil.profileData?.__agendamento)} lista={lista} diaInicial={m.dia} />}
              {!!m.acoes?.length && <div className="mt-2 border-t border-zinc-700">{m.acoes.map(a => <button key={a.rotulo} className={`mt-2 block min-h-[36px] rounded-full px-3 text-left text-xs font-semibold ${a.neutro ? 'border border-zinc-700 bg-zinc-900' : 'bg-red-500/10 text-red-400'}`} onClick={a.fazer}>{a.rotulo}</button>)}</div>}
            </div>
          ))}
        </div>
        <p className="border-t border-zinc-700 pt-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Atalhos</p>
        <div className="my-2 flex max-h-[34%] shrink-0 flex-wrap gap-1.5 overflow-y-auto">
          {SUGESTOES.map(s => <button key={s} className="min-h-[36px] rounded-full border border-zinc-700 px-3 py-1.5 text-left text-xs" onClick={() => perguntar(s)}>{s}</button>)}
        </div>
        <div className="flex gap-2 border-t border-zinc-700 pt-3">
          <input aria-label="Pergunta" className="h-11 min-w-0 flex-1 rounded-full bg-zinc-800 px-4 text-base sm:text-sm" placeholder="Pergunte sobre sua agenda" value={msg} onChange={e => setMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && perguntar(msg)} />
          <button className={`${btn} shrink-0 bg-ap-btn text-white`} onClick={() => perguntar(msg)}>Enviar</button>
        </div>
      </aside>
    </div>
  );
}
