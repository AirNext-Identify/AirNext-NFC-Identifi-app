/* Catálogo profissional de produtos (hamburgueria, loja, confeitaria...)
   Guardado em form.__catalogoPro (array) e form.__catalogoConfig (objeto)
   junto com os outros campos "__" do perfil. */

/** Variação (escolha única, preço FINAL) ou adicional (soma ao preço). */
export type CatalogOption = { id: string; nome: string; preco: number };

export type CatalogItem = {
  id: string;
  nome: string;
  descricao: string;
  preco: number | null;
  precoPromo: number | null;
  categoria: string;
  imagem: string;
  destaque: boolean;
  disponivel: boolean;
  tag: string; // ex.: "Mais pedido", "Novo", "Vegano"
  /** Texto longo mostrado só na aba de detalhes (ingredientes, tempo de preparo, medidas…). */
  detalhes: string;
  /** Fotos extras (a principal continua em `imagem`). */
  fotos: string[];
  /** Título do grupo de variações, ex.: "Tamanho". */
  opcoesTitulo: string;
  /** Variações com escolha única (cada uma com o preço final). */
  opcoes: CatalogOption[];
  /** Adicionais opcionais (somam ao preço). */
  adicionais: CatalogOption[];
};

const rid = () => Math.random().toString(36).slice(2, 10);

export const newCatalogOption = (): CatalogOption => ({ id: rid(), nome: '', preco: 0 });

export const newCatalogItem = (categoria = ''): CatalogItem => ({
  id: rid(),
  nome: '', descricao: '', preco: null, precoPromo: null,
  categoria, imagem: '', destaque: false, disponivel: true, tag: '',
  detalhes: '', fotos: [], opcoesTitulo: '', opcoes: [], adicionais: [],
});

const parseOptions = (raw: unknown): CatalogOption[] =>
  Array.isArray(raw)
    ? raw
        .filter(o => o && typeof o === 'object')
        .map((o: any) => ({
          id: String(o.id || rid()),
          nome: String(o.nome || ''),
          preco: typeof o.preco === 'number' && Number.isFinite(o.preco) && o.preco >= 0 ? o.preco : 0,
        }))
    : [];

export function parseCatalogo(raw: unknown): CatalogItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(x => x && typeof x === 'object')
    .map((x: any) => ({
      id: String(x.id || rid()),
      nome: String(x.nome || ''),
      descricao: String(x.descricao || ''),
      preco: typeof x.preco === 'number' ? x.preco : null,
      precoPromo: typeof x.precoPromo === 'number' ? x.precoPromo : null,
      categoria: String(x.categoria || ''),
      imagem: String(x.imagem || ''),
      destaque: !!x.destaque,
      disponivel: x.disponivel !== false,
      tag: String(x.tag || ''),
      detalhes: String(x.detalhes || ''),
      fotos: Array.isArray(x.fotos) ? x.fotos.filter((u: unknown) => typeof u === 'string' && u.trim()).slice(0, 8) : [],
      opcoesTitulo: String(x.opcoesTitulo || ''),
      opcoes: parseOptions(x.opcoes).slice(0, 12),
      adicionais: parseOptions(x.adicionais).slice(0, 20),
    }));
}

export const formatBRL = (v: number | null | undefined) =>
  typeof v === 'number' ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '';

/** "12,90" | "12.90" | "R$ 1.234,50" -> número */
export function parsePrecoInput(s: string): number | null {
  const clean = s.replace(/[^\d,.-]/g, '');
  if (!clean) return null;
  const normalized = clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : clean;
  const n = parseFloat(normalized);
  return Number.isFinite(n) ? n : null;
}

export function groupByCategoria(items: CatalogItem[]) {
  const map = new Map<string, CatalogItem[]>();
  items.forEach(i => {
    const k = i.categoria.trim() || 'Outros';
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(i);
  });
  return [...map.entries()].map(([categoria, itens]) => ({ categoria, itens }));
}

export const PRESETS: Record<string, string[]> = {
  Hamburgueria: ['Hambúrgueres', 'Combos', 'Porções', 'Bebidas', 'Sobremesas'],
  Pizzaria: ['Pizzas Salgadas', 'Pizzas Doces', 'Bebidas'],
  Confeitaria: ['Bolos', 'Doces', 'Salgados', 'Bebidas'],
  Loja: ['Lançamentos', 'Mais vendidos', 'Promoções'],
};

/* ─── CONFIGURAÇÃO DO PEDIDO ─────────────────────────────────── */

export type PagamentoId = 'pix' | 'dinheiro' | 'credito' | 'debito' | 'vale';

export const PAGAMENTOS: { id: PagamentoId; label: string }[] = [
  { id: 'pix', label: 'Pix' },
  { id: 'dinheiro', label: 'Dinheiro' },
  { id: 'credito', label: 'Cartão de crédito' },
  { id: 'debito', label: 'Cartão de débito' },
  { id: 'vale', label: 'Vale-refeição' },
];

export interface CatalogConfig {
  entrega: boolean;
  retirada: boolean;
  /** Taxa fixa de entrega. null/0 = sem taxa (ou a combinar, veja `aviso`). */
  taxaEntrega: number | null;
  pedidoMinimo: number | null;
  pagamentos: PagamentoId[];
  /** Pergunta "troco para quanto?" quando o pagamento é dinheiro. */
  troco: boolean;
  /** Chave Pix mostrada ao cliente depois de escolher Pix. */
  chavePix: string;
  /** Aviso mostrado no pedido (ex.: "Entrega em até 50 min"). */
  aviso: string;
  /** WhatsApp que recebe o pedido. Vazio = WhatsApp do perfil. */
  whatsapp: string;
}

export const DEFAULT_CATALOG_CONFIG: CatalogConfig = {
  entrega: true,
  retirada: true,
  taxaEntrega: null,
  pedidoMinimo: null,
  pagamentos: ['pix', 'dinheiro', 'credito', 'debito'],
  troco: true,
  chavePix: '',
  aviso: '',
  whatsapp: '',
};

const money = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);

export function parseCatalogConfig(raw: unknown): CatalogConfig {
  const r: any = raw && typeof raw === 'object' ? raw : {};
  const ids = PAGAMENTOS.map(p => p.id);
  const pags: PagamentoId[] = Array.isArray(r.pagamentos)
    ? r.pagamentos.filter((p: any) => ids.includes(p))
    : DEFAULT_CATALOG_CONFIG.pagamentos;
  let entrega = r.entrega !== false;
  let retirada = r.retirada !== false;
  if (!entrega && !retirada) { entrega = true; retirada = true; } // nunca deixa o cliente sem opção
  return {
    entrega,
    retirada,
    taxaEntrega: money(r.taxaEntrega),
    pedidoMinimo: money(r.pedidoMinimo),
    pagamentos: pags.length ? pags : DEFAULT_CATALOG_CONFIG.pagamentos,
    troco: r.troco !== false,
    chavePix: String(r.chavePix || '').slice(0, 140),
    aviso: String(r.aviso || '').slice(0, 160),
    whatsapp: String(r.whatsapp || '').slice(0, 30),
  };
}

/* ─── PREÇOS E CARRINHO ──────────────────────────────────────── */

export const basePrice = (i: CatalogItem) => i.precoPromo ?? i.preco ?? 0;

/** Menor preço possível do produto (para "a partir de"). */
export function fromPrice(i: CatalogItem): number {
  const opts = i.opcoes.filter(o => o.nome.trim());
  if (!opts.length) return basePrice(i);
  return Math.min(...opts.map(o => (o.preco > 0 ? o.preco : basePrice(i))));
}

export function unitPrice(i: CatalogItem, opcaoId: string | null, adicionalIds: string[]): number {
  const opt = opcaoId ? i.opcoes.find(o => o.id === opcaoId) : undefined;
  const base = opt ? (opt.preco > 0 ? opt.preco : basePrice(i)) : basePrice(i);
  const extra = i.adicionais.filter(a => adicionalIds.includes(a.id)).reduce((s, a) => s + a.preco, 0);
  return base + extra;
}

export type CartLine = {
  key: string;
  itemId: string;
  nome: string;
  opcao: string;        // nome da variação escolhida ('' se não houver)
  adicionais: string[]; // nomes
  obs: string;
  qtd: number;
  unit: number;
};

export type OrderForm = {
  nome: string;
  telefone: string;
  tipo: 'entrega' | 'retirada';
  rua: string;
  numero: string;
  bairro: string;
  complemento: string;
  referencia: string;
  pagamento: PagamentoId | '';
  troco: string;
  obs: string;
};

export const EMPTY_ORDER_FORM: OrderForm = {
  nome: '', telefone: '', tipo: 'entrega', rua: '', numero: '', bairro: '',
  complemento: '', referencia: '', pagamento: '', troco: '', obs: '',
};

export function orderTotals(lines: CartLine[], cfg: CatalogConfig, tipo: OrderForm['tipo']) {
  const subtotal = lines.reduce((s, l) => s + l.qtd * l.unit, 0);
  const taxa = tipo === 'entrega' && cfg.taxaEntrega ? cfg.taxaEntrega : 0;
  return { subtotal, taxa, total: subtotal + taxa };
}

export type OrderErrors = Partial<Record<'nome' | 'telefone' | 'rua' | 'numero' | 'bairro' | 'pagamento' | 'minimo', string>>;

export function validateOrder(f: OrderForm, cfg: CatalogConfig, subtotal: number): OrderErrors {
  const e: OrderErrors = {};
  if (f.nome.trim().length < 2) e.nome = 'Informe seu nome.';
  if (f.telefone.replace(/\D/g, '').length < 10) e.telefone = 'Informe um telefone com DDD.';
  if (f.tipo === 'entrega') {
    if (!f.rua.trim()) e.rua = 'Informe a rua.';
    if (!f.numero.trim()) e.numero = 'Informe o número.';
    if (!f.bairro.trim()) e.bairro = 'Informe o bairro.';
  }
  if (!f.pagamento) e.pagamento = 'Escolha a forma de pagamento.';
  if (cfg.pedidoMinimo && subtotal < cfg.pedidoMinimo) e.minimo = `Pedido mínimo de ${formatBRL(cfg.pedidoMinimo)}.`;
  return e;
}

export function normalizeWhatsappNumber(phone: string): string {
  let digits = (phone || '').replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 10 || digits.length === 11) digits = '55' + digits;
  return digits;
}

/** Primeiro número válido (com DDD) entre os candidatos — perfis guardam o WhatsApp em campos diferentes. */
export function pickWhatsapp(...candidatos: unknown[]): string {
  for (const c of candidatos) {
    const v = typeof c === 'string' ? c : typeof c === 'number' ? String(c) : '';
    const n = normalizeWhatsappNumber(v).length;
    if (n >= 12 && n <= 15) return v;
  }
  return '';
}

export const buildWhatsappUrl = (phone: string, text: string) =>
  `https://wa.me/${normalizeWhatsappNumber(phone)}?text=${encodeURIComponent(text)}`;

export function buildOrderMessage(storeName: string, lines: CartLine[], cfg: CatalogConfig, f: OrderForm): string {
  const { subtotal, taxa, total } = orderTotals(lines, cfg, f.tipo);
  const pag = PAGAMENTOS.find(p => p.id === f.pagamento)?.label || '';
  const troco = f.pagamento === 'dinheiro' && f.troco.trim()
    ? (() => { const n = parsePrecoInput(f.troco); return n ? ` (troco para ${formatBRL(n)})` : ` (${f.troco.trim()})`; })()
    : f.pagamento === 'dinheiro' && cfg.troco ? ' (sem troco)' : '';

  const out: string[] = [`*Novo pedido${storeName ? ` — ${storeName}` : ''}*`, '', '*Itens*'];
  lines.forEach(l => {
    out.push(`• ${l.qtd}x ${l.nome}${l.opcao ? ` (${l.opcao})` : ''} — ${formatBRL(l.qtd * l.unit)}`);
    if (l.adicionais.length) out.push(`   + ${l.adicionais.join(', ')}`);
    if (l.obs.trim()) out.push(`   Obs: ${l.obs.trim()}`);
  });
  out.push('', `*Subtotal:* ${formatBRL(subtotal)}`);
  if (taxa > 0) out.push(`*Taxa de entrega:* ${formatBRL(taxa)}`);
  out.push(`*Total:* ${formatBRL(total)}`, '');
  out.push(`*Cliente:* ${f.nome.trim()}`, `*Telefone:* ${f.telefone.trim()}`);
  out.push(`*Tipo:* ${f.tipo === 'entrega' ? 'Entrega' : 'Retirada no local'}`);
  if (f.tipo === 'entrega') {
    const end = `${f.rua.trim()}, ${f.numero.trim()} - ${f.bairro.trim()}${f.complemento.trim() ? ` (${f.complemento.trim()})` : ''}`;
    out.push(`*Endereço:* ${end}`);
    if (f.referencia.trim()) out.push(`*Referência:* ${f.referencia.trim()}`);
  }
  out.push(`*Pagamento:* ${pag}${troco}`);
  if (f.obs.trim()) out.push(`*Observações:* ${f.obs.trim()}`);
  return out.join('\n');
}

/** Mantido por compatibilidade com versões anteriores do catálogo. */
export function buildWhatsappOrderLink(
  phone: string, storeName: string,
  lines: { nome: string; qtd: number; preco: number }[],
) {
  const total = lines.reduce((s, l) => s + l.qtd * l.preco, 0);
  const body = [
    `Olá${storeName ? `, ${storeName}` : ''}! Gostaria de fazer um pedido:`,
    '',
    ...lines.map(l => `• ${l.qtd}x ${l.nome} — ${formatBRL(l.qtd * l.preco)}`),
    '',
    `Total: ${formatBRL(total)}`,
  ].join('\n');
  return buildWhatsappUrl(phone, body);
}
