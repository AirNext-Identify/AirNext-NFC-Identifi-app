import { useMemo, useState } from 'react';
import { Palette, Plus, Search, X } from 'lucide-react';

import { FEATURED_APPS, searchApps, type AppDef } from '../../lib/appsCatalog';
import { ICON_CHOICES, ICON_MAP } from '../profile/StudioTile';
import { LinkIcon } from './FreeBioView';

/** Nomes em português para achar os ícones da biblioteca (o nome técnico fica em inglês). */
const ICON_ALIASES: Record<string, string> = {
  Mail: 'email carta', Phone: 'telefone', PhoneCall: 'ligar telefone', MessageSquare: 'mensagem chat sms',
  MessageCircle: 'conversa chat whatsapp', BookOpen: 'livro blog leitura', Briefcase: 'trabalho maleta portfolio',
  ShoppingBag: 'loja sacola compras', ShoppingCart: 'carrinho compras', Calendar: 'agenda data', FileText: 'arquivo documento pdf',
  Send: 'enviar aviao', Globe: 'site mundo web', Link2: 'link', MapPin: 'local mapa endereco', Heart: 'coracao apoio amor',
  Star: 'estrela favorito', Camera: 'camera foto', Music: 'musica', Video: 'video', Mic: 'microfone podcast', Gift: 'presente',
  Home: 'casa imovel', Coffee: 'cafe', Utensils: 'comida restaurante cardapio', Car: 'carro', Plane: 'aviao viagem',
  Gamepad2: 'jogo game', Code: 'codigo programacao', Palette: 'arte design cores', Scissors: 'tesoura salao barbearia',
  Dumbbell: 'academia treino', GraduationCap: 'curso formatura escola', Newspaper: 'noticia jornal', Rss: 'feed',
  Download: 'baixar download', Users: 'pessoas grupo comunidade', Award: 'premio', Zap: 'raio energia', Sparkles: 'brilho novo',
  Shield: 'seguranca', Bell: 'sino aviso', ImageIcon: 'imagem foto galeria', Smartphone: 'celular app', Wallet: 'carteira pix pagamento',
  Clock: 'relogio horario', Info: 'informacao', Tag: 'etiqueta preco', Percent: 'desconto cupom', Headphones: 'fone audio',
  Play: 'play video', Bookmark: 'marcador salvar', Building2: 'empresa predio', Stethoscope: 'saude medico', PawPrint: 'pet animal',
  QrCode: 'qr code', Share2: 'compartilhar', ExternalLink: 'link externo',
};

const fold = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

interface Props {
  /** Quantos links já existem / quantos o plano permite. */
  used: number;
  max: number;
  onAddApp: (app: AppDef) => void;
  onAddStudio: (iconName: string, titulo: string) => void;
}

/**
 * "Apps": o cliente digita o app que usa (ex.: insta, zap, spotify).
 * Os principais ficam em destaque; se não achar o dele, busca um ícone no Estúdio.
 */
export default function AppPicker({ used, max, onAddApp, onAddStudio }: Props) {
  const [q, setQ] = useState('');
  const [studio, setStudio] = useState(false);
  const [iconQ, setIconQ] = useState('');
  const [title, setTitle] = useState('');
  const full = used >= max;

  const results = useMemo(() => searchApps(q), [q]);
  const searching = q.trim().length > 0;

  const icons = useMemo(() => {
    const t = fold(iconQ);
    return ICON_CHOICES.filter(n => !t || fold(n).includes(t) || fold(ICON_ALIASES[n] || '').includes(t));
  }, [iconQ]);

  const add = (app: AppDef) => { if (!full) { onAddApp(app); setQ(''); } };
  const addIcon = (name: string) => {
    if (full) return;
    onAddStudio(name, title.trim() || q.trim() || 'Meu link');
    setStudio(false); setIconQ(''); setTitle(''); setQ('');
  };

  const chip = 'inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1.5 pl-1.5 pr-3.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/10 disabled:opacity-40';

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
        <input
          type="search"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Qual app você usa? Ex.: Instagram, WhatsApp, iFood"
          aria-label="Buscar app"
          autoCapitalize="none"
          autoCorrect="off"
          className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-10 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/30"
        />
        {searching && (
          <button type="button" onClick={() => setQ('')} aria-label="Limpar busca" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-zinc-500 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {full && <p className="text-xs font-semibold text-amber-400">Você chegou ao limite de {max} links do seu plano.</p>}

      {!searching && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Mais usados</p>
          <div className="flex flex-wrap gap-2">
            {FEATURED_APPS.map(a => (
              <button key={a.id} type="button" disabled={full} onClick={() => add(a)} className={chip}>
                <LinkIcon link={{ app: a.id }} size={20} /> {a.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {searching && results.length > 0 && (
        <ul className="space-y-1.5">
          {results.map(a => (
            <li key={a.id}>
              <button type="button" disabled={full} onClick={() => add(a)} className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-left text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-40">
                <LinkIcon link={{ app: a.id }} size={22} />
                <span className="min-w-0 flex-1 truncate">{a.label}</span>
                <Plus className="h-4 w-4 text-zinc-500" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Não achou o app dele → procura o ícone no Estúdio */}
      {(searching && results.length === 0) || studio ? (
        <div className="space-y-3 rounded-xl border border-dashed border-white/20 bg-white/[0.03] p-3.5">
          {!studio ? (
            <>
              <p className="text-sm text-zinc-300">Não encontramos “{q.trim()}”. Procure um ícone no Estúdio e crie o botão do seu jeito.</p>
              <button type="button" onClick={() => { setStudio(true); setTitle(q.trim()); }} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-zinc-900 hover:bg-zinc-200">
                <Palette className="h-4 w-4" /> Procurar no Estúdio
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-white">Estúdio de ícones</p>
                <button type="button" onClick={() => setStudio(false)} aria-label="Fechar estúdio" className="rounded-lg p-1.5 text-zinc-500 hover:text-white"><X className="h-4 w-4" /></button>
              </div>
              <input
                value={title}
                maxLength={40}
                onChange={e => setTitle(e.target.value)}
                placeholder="Nome do botão"
                aria-label="Nome do botão"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/30"
              />
              <input
                value={iconQ}
                onChange={e => setIconQ(e.target.value)}
                placeholder="Buscar ícone (ex.: loja, mapa, música)"
                aria-label="Buscar ícone"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-white/30"
              />
              <div className="grid max-h-56 grid-cols-5 gap-2 overflow-y-auto sm:grid-cols-6">
                {icons.map(n => {
                  const Cmp = ICON_MAP[n];
                  return (
                    <button key={n} type="button" disabled={full} onClick={() => addIcon(n)} aria-label={`Usar ícone ${n}`} title={n}
                      className="flex h-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-200 hover:bg-white/15 disabled:opacity-40">
                      <Cmp className="h-5 w-5" />
                    </button>
                  );
                })}
                {icons.length === 0 && <p className="col-span-full py-3 text-center text-xs text-zinc-500">Nenhum ícone com esse nome.</p>}
              </div>
            </>
          )}
        </div>
      ) : null}

      {searching && results.length > 0 && !studio && (
        <button type="button" onClick={() => { setStudio(true); setTitle(q.trim()); }} className="text-xs font-semibold text-brand-400 hover:underline">
          Não é nenhum desses? Procurar no Estúdio
        </button>
      )}
    </div>
  );
}
