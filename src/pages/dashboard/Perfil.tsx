import { useState, useEffect, useRef } from 'react';
import { parseServicos } from '../../utils/servicos';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { isLinkBio } from '../../lib/freeBio';
import { useAuth, ProfileTheme } from '../../contexts/AuthContext';

import {
  Save,
  X,
  Loader2,
  User,
  Palette,
  CheckCircle2,
  Smartphone,
  Globe,
  Image as ImageIcon,
  Film,
  Link2,
  Download,
  Camera,
  Share2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Eye,
  EyeOff,
  Phone,
  Wifi,
  ArrowLeft,
  Sparkles,
  Check,
  Lock,
  GripVertical,
  ChevronUp,
  ChevronDown,
  LayoutGrid,
  Trash2,
  Info,
  ShoppingBag,
  MessageCircle,
  Wallet,
  Star,
  Quote,
  Puzzle,
  Clock,
  CreditCard,
  Signal,
  Megaphone,
  Newspaper
, PawPrint, Plus, CalendarCheck, Pencil } from 'lucide-react';

import { useToast } from '../../components/Toast';
import { SegmentPicker } from '../../components/business/SegmentPicker';
import { getSegment, getSegmentPreset, getSegmentDisplayName, suggestBlockOrder } from '../../config/businessSegments';
import { BrandIcon } from '../../components/Icons';
import { QRCodeSVG } from 'qrcode.react';
import { PixEditor, WifiEditor } from '../../components/profile/PixWifiEditors';
import { VideoAddSheet } from '../../components/profile/VideoAddSheet';
import { MediaListEditor } from '../../components/profile/MediaListEditor';
import { videoPosterOf, type ProfileMediaItem } from '../../lib/profileMedia';
import { WIFI_DEFAULT_COLOR, normalizeWifiColor } from '../../lib/wifi';
import type { WifiSecurity } from '../../lib/wifi';
import ImageUploadEditor from '../../components/upload/ImageUploadEditor';
import CatalogoProEditor from '../../components/profile/CatalogoProEditor';
import AgendamentoProEditor from '../../components/profile/AgendamentoProEditor';
import { parseAgenda, fmtDuracao } from '../../lib/agendamentoPro';
import { CatalogItem, parseCatalogo, formatBRL, parseCatalogConfig, pickWhatsapp } from '../../lib/catalogoPro';
import { LAYOUT_OPTIONS, ProfileLayout } from '../../lib/layout';
import { AVATAR_SHAPES, HEADER_STYLES, avatarRadius, normAvatarShape, normHeaderStyle } from '../../lib/avatarStyle';
import { CARD_THEMES, CardTheme, isCardTheme, cardThemeClass, getCardThemeStyle } from '../../lib/cardThemes';
import { FreeLink, FREE_LINK_CATEGORIES, MAX_FREE_LINKS, newFreeLink } from '../../lib/freeLinks';
import { IconStudioPanel, SocialRow, IconLookEditor } from '../../components/profile/IconStudioPanel';
import { StudioTile } from '../../components/profile/StudioTile';
import {
  EXTRA_NETWORKS, EXTRA_BY_ID, DEFAULT_STUDIO, parseStudio, resolveLook, sortByStudioOrder,
  visibleFreeLinksPro, featuredButtonStyle,
  type IconLook, type IconStudioConfig,
} from '../../lib/iconStudio';

/** Link livre + ajustes do Estúdio de Ícones (salvos junto, em link.look). */
type FreeLinkEx = FreeLink & { look?: IconLook };
import { FONT_OPTIONS, loadGoogleFont, getFontOption } from '../../lib/fonts';
import { GRADIENT_OPTIONS as GRADIENTS, SOLID_COLOR_OPTIONS as SOLID_COLORS, EXTRA_SOLID_HEX, isLightBackground, getDefaultBackground, sanitizeCssBackground, isCssBackground, backgroundSamples } from '../../lib/background';
import { ColorPicker } from '../../components/profile/ColorPicker';
import { PaletteStudio, type IdentityChange } from '../../components/profile/PaletteStudio';
import { resolveProfileColors, cardSurface, isThemeMode, type PaletteMeta } from '../../lib/profileTheme';
import { BackgroundStudio } from '../../components/profile/BackgroundStudio';
import { normHex as normHexColor, readableText, worstContrast, ensureContrast } from '../../lib/palette';

const BUTTON_STYLES = [
  { id: 'rounded-full', label: 'Pílula' },
  { id: 'rounded-2xl', label: 'Suave' },
  { id: 'rounded-lg', label: 'Padrão' },
  { id: 'rounded-none', label: 'Reto' },
];

const SOCIAL_NETWORKS = [
  ...EXTRA_NETWORKS.map(n => ({ id: n.id, label: n.label })),
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'threads', label: 'Threads' },
  { id: 'twitter', label: 'X / Twitter' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'discord', label: 'Discord' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'pinterest', label: 'Pinterest' },
  { id: 'behance', label: 'Behance' },
  { id: 'dribbble', label: 'Dribbble' },
  { id: 'github', label: 'GitHub' },
  { id: 'gitlab', label: 'GitLab' },
  { id: 'spotify', label: 'Spotify' },
  { id: 'applemusic', label: 'Apple Music' },
  { id: 'soundcloud', label: 'SoundCloud' },
  { id: 'twitch', label: 'Twitch' },
  { id: 'kick', label: 'Kick' },
  { id: 'steam', label: 'Steam' },
  { id: 'snapchat', label: 'Snapchat' },
  { id: 'skype', label: 'Skype' },
  { id: 'teams', label: 'Teams' },
  { id: 'googlemaps', label: 'Google Maps' },
  { id: 'calendly', label: 'Calendly' },
  { id: 'patreon', label: 'Patreon' },
  { id: 'kofi', label: 'Ko-fi' },
  { id: 'onlyfans', label: 'OnlyFans' },
  { id: 'hotmart', label: 'Hotmart' },
  { id: 'mercadolivre', label: 'Mercado Livre' },
  { id: 'shopee', label: 'Shopee' },
  { id: 'amazon', label: 'Amazon' },
  { id: 'ifood', label: 'iFood' },
  { id: 'cardapioSite', label: 'Cardápio online' },
  { id: 'slack', label: 'Slack' },
  { id: 'signal', label: 'Signal' },
];

const FIELDS: Record<string, { key: string; label: string; type?: string; placeholder?: string }[]> = {
  PERSONAL: [
    { key: 'nome', label: 'Nome Completo', placeholder: 'Seu nome' },
    { key: 'cargo', label: 'Cargo / Profissão', placeholder: 'Ex: Designer' },
    { key: 'bio', label: 'Biografia', type: 'textarea', placeholder: 'Conte sobre você...' },
    { key: 'whatsapp', label: 'WhatsApp', placeholder: '5511999999999' },
    { key: 'telefone', label: 'Telefone', placeholder: '(11) 99999-9999' },
    { key: 'email', label: 'E-mail', type: 'email', placeholder: 'email@exemplo.com' },
    { key: 'site', label: 'Site', placeholder: 'https://seusite.com' },
    { key: 'endereco', label: 'Localização', placeholder: 'Cidade, Estado' },
    { key: 'chavePix', label: 'Chave Pix', placeholder: 'CPF, e-mail ou chave' },
  ],
  BUSINESS: [
    { key: 'nomeEmpresa', label: 'Nome do Negócio / Empresa', placeholder: 'Ex: Barbearia Alpha' },
    { key: 'nome', label: 'Nome do Responsável', placeholder: 'Quem atende ou administra' },
    { key: 'cargo', label: 'Cargo do Responsável', placeholder: 'Proprietário, Gerente, CEO...' },
    { key: 'dataFundacao', label: 'Data de Fundação', placeholder: 'Ex: 2019 ou 03/2019' },
    { key: 'bio', label: 'Bio Curta (aparece abaixo do nome)', type: 'textarea', placeholder: 'Frase curta de destaque, slogan...' },
    { key: 'descricao', label: 'Descrição / Sobre a Empresa', type: 'textarea', placeholder: 'O que a empresa faz, história, diferenciais...' },
    { key: 'servicos', label: 'Serviços / Produtos Principais (separe por vírgula ou linha)', type: 'textarea', placeholder: 'Ex: Corte masculino, Barba, Hidratação, Coloração' },
    { key: 'whatsapp', label: 'WhatsApp Comercial', placeholder: '5511999999999' },
    { key: 'telefone', label: 'Telefone', placeholder: '(11) 3333-3333' },
    { key: 'email', label: 'E-mail Comercial', type: 'email', placeholder: 'contato@empresa.com' },
    { key: 'emailContato', label: 'E-mail para Receber Contatos de Clientes', type: 'email', placeholder: 'Ex: atendimento@empresa.com (se vazio, usa o E-mail Comercial acima)' },
    { key: 'site', label: 'Site', placeholder: 'https://empresa.com' },
    { key: 'endereco', label: 'Endereço', placeholder: 'Rua, número - Cidade' },
    { key: 'chavePix', label: 'Chave Pix', placeholder: 'CNPJ ou chave' },
    { key: 'catalogo', label: 'Link do Catálogo', placeholder: 'https://...' },
    { key: 'linkAgendamento', label: 'Link de Agendamento / Reserva', placeholder: 'https://calendly.com/sua-empresa' },
    { key: 'cnpj', label: 'CNPJ (aparece no rodapé do perfil)', placeholder: '00.000.000/0000-00' },
    { key: 'razaoSocial', label: 'Razão Social (aparece no rodapé)', placeholder: 'Empresa Comércio e Serviços Ltda' },
    { key: 'numeroClientes', label: 'Clientes Atendidos (opcional, para destaque)', placeholder: 'Ex: 500+' },
    { key: 'especialidade', label: 'Especialidade Principal (opcional, para destaque)', placeholder: 'Ex: Marketing Digital' },
  ],
  PET: [
    { key: 'nome', label: 'Nome do Pet', placeholder: 'Rex, Bolinha...' },
    { key: 'raca', label: 'Raça', placeholder: 'Golden Retriever...' },
    { key: 'idade', label: 'Idade', placeholder: '3 anos' },
    { key: 'peso', label: 'Peso', placeholder: '15kg' },
    { key: 'sexo', label: 'Sexo', placeholder: 'Macho / Fêmea' },
    { key: 'cor', label: 'Cor / Pelagem', placeholder: 'Dourado, preto...' },
    { key: 'tutor', label: 'Nome do Tutor', placeholder: 'João Silva' },
    { key: 'whatsappTutor', label: 'WhatsApp do Tutor', placeholder: '5511999999999' },
    { key: 'enderecoTutor', label: 'Endereço / Bairro de Referência', placeholder: 'Bairro ou região onde mora' },
    { key: 'recompensa', label: 'Recompensa a Quem Encontrar', placeholder: 'Ex: Recompensa de R$100 — combinar' },
    { key: 'valorRecompensa', label: 'Valor da Recompensa (R$)', placeholder: 'Ex: 100' },
    { key: 'ultimoLocalVisto', label: 'Último Local Visto', placeholder: 'Rua, bairro, data e horário' },
    { key: 'caracteristicasMarcantes', label: 'Características Marcantes', type: 'textarea', placeholder: 'Coleira, manchas, cicatrizes, comportamento...' },
    { key: 'contatoAlternativo', label: 'Contato Alternativo (WhatsApp)', placeholder: '5511999999999' },
    { key: 'veterinario', label: 'Veterinário', placeholder: 'Dr. Pedro' },
    { key: 'clinica', label: 'Clínica Veterinária', placeholder: 'Pet Clínica' },
    { key: 'vacinas', label: 'Vacinas', type: 'textarea', placeholder: 'Antirrábica, Múltipla...' },
    { key: 'alergias', label: 'Alergias', type: 'textarea', placeholder: 'Nenhuma conhecida' },
    { key: 'medicamentos', label: 'Medicamentos', type: 'textarea', placeholder: 'Lista de medicamentos' },
    { key: 'observacoes', label: 'Observações', type: 'textarea', placeholder: 'Informações importantes' },
    { key: 'microchip', label: 'Microchip', placeholder: '941000012345678' },
  ],
  KIDS: [
    { key: 'nome', label: 'Nome da Criança', placeholder: 'Nome completo' },
    { key: 'responsavel1', label: 'Responsável 1', placeholder: 'Pai / Mãe' },
    { key: 'telefoneResp1', label: 'Telefone Responsável 1', placeholder: '(11) 99999-9999' },
    { key: 'responsavel2', label: 'Responsável 2', placeholder: 'Outro responsável' },
    { key: 'telefoneResp2', label: 'Telefone Responsável 2', placeholder: '(11) 99999-9999' },
    { key: 'escola', label: 'Escola', placeholder: 'Nome da escola' },
    { key: 'alergias', label: 'Alergias', type: 'textarea', placeholder: 'Alergias conhecidas' },
    { key: 'tipoSanguineo', label: 'Tipo Sanguíneo', placeholder: 'A+, B-, O+...' },
    { key: 'medicoResponsavel', label: 'Médico Responsável', placeholder: 'Dr. Nome' },
    { key: 'planoSaude', label: 'Plano de Saúde', placeholder: 'Unimed, Bradesco...' },
    { key: 'observacoes', label: 'Observações', type: 'textarea', placeholder: 'Informações importantes' },
  ],
  SENIOR: [
    { key: 'nome', label: 'Nome Completo', placeholder: 'Nome completo' },
    { key: 'dataNascimento', label: 'Data de Nascimento', placeholder: 'DD/MM/AAAA' },
    { key: 'contatoEmergencia1', label: 'Contato Emergência 1', placeholder: 'Filho(a), cônjuge...' },
    { key: 'telefoneEmerg1', label: 'Telefone Emergência 1', placeholder: '(11) 99999-9999' },
    { key: 'contatoEmergencia2', label: 'Contato Emergência 2', placeholder: 'Outro familiar' },
    { key: 'telefoneEmerg2', label: 'Telefone Emergência 2', placeholder: '(11) 99999-9999' },
    { key: 'medicacoes', label: 'Medicações', type: 'textarea', placeholder: 'Lista de medicamentos e horários' },
    { key: 'medicoResponsavel', label: 'Médico Responsável', placeholder: 'Dr. Nome' },
    { key: 'tipoSanguineo', label: 'Tipo Sanguíneo', placeholder: 'A+, B-, O+...' },
    { key: 'planoSaude', label: 'Plano de Saúde', placeholder: 'Unimed - Cartão nº...' },
    { key: 'alergias', label: 'Alergias', type: 'textarea', placeholder: 'Alergias a medicamentos' },
    { key: 'observacoes', label: 'Observações', type: 'textarea', placeholder: 'Informações importantes' },
  ],
  TEA: [
    { key: 'nome', label: 'Nome Completo', placeholder: 'Nome completo' },
    { key: 'grauSuporte', label: 'Grau de Suporte (DSM-5)', placeholder: 'Nível 1 (leve), 2 (moderado) ou 3 (substancial)' },
    { key: 'tipoTEA', label: 'Tipo / Perfil do TEA', placeholder: 'Ex: Asperger, TEA clássico, Kanner...' },
    { key: 'cid', label: 'CID / Laudo', placeholder: 'Ex: CID-10 F84.0' },
    { key: 'nivelComunicacao', label: 'Nível de Comunicação', placeholder: 'Verbal, não-verbal, verbal parcial, usa CAA/PECS...' },
    { key: 'responsavel', label: 'Responsável', placeholder: 'Pai, mãe ou cuidador' },
    { key: 'telefoneResponsavel', label: 'Telefone do Responsável', placeholder: '(11) 99999-9999' },
    { key: 'contatoEmergencia', label: 'Contato de Emergência', placeholder: 'Outro contato' },
    { key: 'telefoneEmergencia', label: 'Telefone Emergência', placeholder: '(11) 99999-9999' },
    { key: 'preferenciaComunicacao', label: 'Forma de Comunicação', type: 'textarea', placeholder: 'Como prefere ser abordado...' },
    { key: 'sensibilidades', label: 'Sensibilidades Sensoriais', type: 'textarea', placeholder: 'Sons, texturas, luzes, multidões...' },
    { key: 'gatilhos', label: 'Gatilhos de Crise', type: 'textarea', placeholder: 'O que pode desencadear uma crise ou desregulação' },
    { key: 'estrategiasAcalmar', label: 'O que Ajuda a Acalmar', type: 'textarea', placeholder: 'Estratégias, objetos ou ações que ajudam a acalmar' },
    { key: 'itemConforto', label: 'Item de Conforto', placeholder: 'Ex: fone abafador, pelúcia, fidget...' },
    { key: 'comoAjudar', label: 'Como me Ajudar', type: 'textarea', placeholder: 'Instruções para quem o encontrar' },
    { key: 'riscoFuga', label: 'Risco de Fuga / Perambulação', placeholder: 'Sim / Não — se sim, descreva cuidados' },
    { key: 'localHabitual', label: 'Local Habitual / Rotas Comuns', type: 'textarea', placeholder: 'Escola, praça, trajeto que costuma fazer — ajuda muito em caso de desorientação' },
    { key: 'comorbidades', label: 'Condições Associadas', type: 'textarea', placeholder: 'TDAH, epilepsia, ansiedade...' },
    { key: 'medicamentos', label: 'Medicamentos', type: 'textarea', placeholder: 'Lista de medicamentos' },
    { key: 'terapias', label: 'Terapias em Acompanhamento', placeholder: 'ABA, fonoaudiologia, terapia ocupacional...' },
    { key: 'medicoResponsavel', label: 'Médico / Terapeuta', placeholder: 'Dr. Nome' },
    { key: 'observacoes', label: 'Observações Importantes', type: 'textarea', placeholder: 'Outras informações' },
  ],
};

const SOS_FIELDS: Record<string, { key: string; label: string }[]> = {
  PET: [
    { key: 'tutor', label: 'Tutor' },
    { key: 'whatsappTutor', label: 'WhatsApp Tutor' },
    { key: 'veterinario', label: 'Veterinário' },
    { key: 'alergias', label: 'Alergias' },
    { key: 'recompensa', label: 'Recompensa a Quem Encontrar' },
    { key: 'valorRecompensa', label: 'Valor da Recompensa' },
    { key: 'ultimoLocalVisto', label: 'Último Local Visto' },
    { key: 'caracteristicasMarcantes', label: 'Características Marcantes' },
    { key: 'contatoAlternativo', label: 'Contato Alternativo' },
  ],
  KIDS: [
    { key: 'responsavel1', label: 'Responsável 1' },
    { key: 'telefoneResp1', label: 'Tel. Responsável 1' },
    { key: 'responsavel2', label: 'Responsável 2' },
    { key: 'telefoneResp2', label: 'Tel. Responsável 2' },
  ],
  SENIOR: [
    { key: 'contatoEmergencia1', label: 'Emergência 1' },
    { key: 'telefoneEmerg1', label: 'Tel. Emergência 1' },
    { key: 'contatoEmergencia2', label: 'Emergência 2' },
    { key: 'telefoneEmerg2', label: 'Tel. Emergência 2' },
    { key: 'medicacoes', label: 'Medicações' },
    { key: 'tipoSanguineo', label: 'Tipo Sanguíneo' },
  ],
  TEA: [
    { key: 'grauSuporte', label: 'Grau de Suporte' },
    { key: 'responsavel', label: 'Responsável' },
    { key: 'telefoneResponsavel', label: 'Tel. Responsável' },
    { key: 'comoAjudar', label: 'Como Ajudar' },
    { key: 'gatilhos', label: 'Gatilhos de Crise' },
    { key: 'estrategiasAcalmar', label: 'O que Ajuda a Acalmar' },
    { key: 'sensibilidades', label: 'Sensibilidades' },
    { key: 'riscoFuga', label: 'Risco de Fuga' },
    { key: 'localHabitual', label: 'Local Habitual / Rotas Comuns' },
  ],
};

const DAY_LABELS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DEFAULT_BUSINESS_HOURS = [0, 1, 2, 3, 4, 5, 6].map(day => ({
  day,
  open: '09:00',
  close: '18:00',
  closed: day === 0, // domingo fechado por padrão
}));
const PAYMENT_METHOD_OPTIONS = [
  { id: 'pix', label: 'Pix' },
  { id: 'dinheiro', label: 'Dinheiro' },
  { id: 'debito', label: 'Cartão de Débito' },
  { id: 'credito', label: 'Cartão de Crédito' },
  { id: 'vr_va', label: 'VR / VA' },
  { id: 'boleto', label: 'Boleto' },
  { id: 'transferencia', label: 'Transferência' },
];

const HAS_SOS = ['PET', 'KIDS', 'SENIOR', 'TEA'];
const HAS_TESTIMONIALS = ['BUSINESS'];

const STEPS = [
  { id: 'foto', label: 'Fotos', icon: Camera },
  { id: 'info', label: 'Dados', icon: User },
  { id: 'visual', label: 'Visual', icon: Palette },
  { id: 'social', label: 'Redes', icon: Link2 },
  { id: 'midia', label: 'Galeria', icon: ImageIcon },
  { id: 'novidades', label: 'Destaques', icon: Sparkles },
  { id: 'depoimentos', label: 'Avaliações', icon: Quote },
  { id: 'organizar', label: 'Organizar', icon: LayoutGrid },
  { id: 'sos', label: 'SOS', icon: AlertTriangle },
  { id: 'publicar', label: 'Publicar', icon: Globe },
];

/* ─── BLOCOS DO PERFIL (grid arrastável, estilo Apple) ───── */
type BlockDef = { id: string; label: string; icon: any; catFilter?: (cat: string) => boolean };
const BLOCK_DEFS: BlockDef[] = [
  { id: 'midia', label: 'Galeria de Mídia', icon: ImageIcon },
  { id: 'petStats', label: 'Resumo do Pet', icon: PawPrint, catFilter: c => c === 'PET' },
  { id: 'social', label: 'Redes & Contato', icon: Link2 },
  { id: 'linksLivres', label: 'Links livres', icon: Link2, catFilter: c => FREE_LINK_CATEGORIES.includes(c) },
  { id: 'contato', label: 'Informações de Contato', icon: Phone },
  { id: 'vitrine', label: 'Galeria em Destaque', icon: Film },
  { id: 'maisInfo', label: 'Mais Informações', icon: Info },
  { id: 'sobreEmpresa', label: 'Sobre a Empresa', icon: ShoppingBag, catFilter: c => c === 'BUSINESS' },
  { id: 'atracoes', label: 'Destaques', icon: Sparkles, catFilter: c => c === 'BUSINESS' },
  { id: 'promocoes', label: 'Promoções', icon: Megaphone, catFilter: c => c === 'BUSINESS' },
  { id: 'noticias', label: 'Novidades', icon: Newspaper, catFilter: c => c === 'BUSINESS' },
  { id: 'catalogo', label: 'Catálogo', icon: ShoppingBag, catFilter: c => c === 'BUSINESS' },
  { id: 'catalogoPro', label: 'Catálogo Profissional', icon: ShoppingBag, catFilter: c => c === 'BUSINESS' },
  { id: 'agendamento', label: 'Agendamento Inteligente', icon: CalendarCheck, catFilter: c => c === 'BUSINESS' || c === 'PERSONAL' },
  { id: 'segmentoInfo', label: 'Detalhes do ramo', icon: Info, catFilter: c => c === 'BUSINESS' },
  { id: 'avaliacaoGoogle', label: 'Avaliação Google', icon: Star, catFilter: c => c === 'BUSINESS' },
  { id: 'depoimentos', label: 'Depoimentos', icon: MessageCircle, catFilter: c => HAS_TESTIMONIALS.includes(c) },
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi, catFilter: c => c === 'BUSINESS' },
  { id: 'horarios', label: 'Horário de Funcionamento', icon: Clock, catFilter: c => c === 'BUSINESS' },
  { id: 'pagamento', label: 'Formas de Pagamento', icon: CreditCard, catFilter: c => c === 'BUSINESS' },
  { id: 'apoioTEA', label: 'Cartão de Apoio TEA', icon: Puzzle, catFilter: c => c === 'TEA' },
  { id: 'pix', label: 'Pagamento Pix', icon: Wallet },
];
const DEFAULT_BLOCK_ORDER = BLOCK_DEFS.map(b => b.id);

/* ─── PHONE PREVIEW ─────────────────────────────────────── */
function PhonePreview({
  form, mediaItems, mediaItems2, mediaVitrine, vitrineTitulo, depoimentos, atracoes, promocoes, noticias, wifiSsid, pixQrImage, catalogoPro = [],
  blockOrder, hiddenBlocks, hiddenFields, primaryColor, secondaryColor, borderRadius, buttonStyle,
  wallpaper, nameColor, bioColor, buttonColor, appsColor, fontFamily, linkStyle,
  verified, sosMode, cat, cardTheme,
}: any) {
  const wallpaperValue: string = wallpaper || '';
  const isImageWallpaper = wallpaperValue.startsWith('http') || wallpaperValue.startsWith('data:');
  const customBg = isImageWallpaper ? null : sanitizeCssBackground(wallpaperValue);
  const bgClass = isImageWallpaper || customBg ? '' : (wallpaperValue || getDefaultBackground(cat));
  const isLight = isLightBackground(wallpaperValue || getDefaultBackground(cat));
  const btnFg = readableText(normHexColor(buttonColor || primaryColor) || '#4DB5FF');
  // Cor da marca como texto: ajustada para ler bem sobre o fundo (igual ao perfil público).
  const accentText = ensureContrast(normHexColor(primaryColor) || '#4DB5FF', backgroundSamples(wallpaperValue || getDefaultBackground(cat)), 4.5);
  const t = isLight
    ? { text: 'text-zinc-900', sub: 'text-zinc-500' }
    : { text: 'text-white', sub: 'text-zinc-400' };
  const bgStyle: { backgroundImage?: string; backgroundSize?: string; backgroundPosition?: string; background?: string } = isImageWallpaper
    ? { backgroundImage: `url(${wallpaperValue})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : customBg ? { background: customBg } : {};
  const nameStyle = nameColor ? { color: nameColor } : undefined;
  const bioStyle = bioColor ? { color: bioColor } : undefined;
  const cardBg = isLight ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.07)';
  const br = `${borderRadius || 16}px`;
  // Mesma regra do perfil público: nome do negócio, responsável e cargo são independentes e ocultáveis.
  const hid = (k: string) => Array.isArray(hiddenFields) && hiddenFields.includes(k);
  const isBiz = cat === 'BUSINESS';
  const showNome = !!form.nome && !hid('nome');
  const showEmpresa = !!form.nomeEmpresa && !hid('nomeEmpresa');
  const title = isBiz
    ? (showEmpresa ? form.nomeEmpresa : showNome ? form.nome : '')
    : (showNome ? form.nome : showEmpresa ? form.nomeEmpresa : '');
  const name = title || 'Seu Nome';
  const person = isBiz && showEmpresa && showNome ? form.nome : '';
  const bio = (form.bio && !hid('bio') ? form.bio : '') || (form.descricao && !hid('descricao') ? form.descricao : '');
  const cargo = form.cargo && !hid('cargo') ? form.cargo : '';
  const studio = parseStudio(form.__iconStudio);
  const socials = sortByStudioOrder(
    SOCIAL_NETWORKS.map(s => s.id).filter(k => (form[k] || form[k + 'Tutor']) && !hid(k)),
    studio?.ordem,
  );
  const tilePx = studio ? ({ sm: [16, 8], md: [19, 10], lg: [24, 13] } as const)[studio.tamanho] : ([19, 10] as const);

  const fontStack = getFontOption(fontFamily).family;

  return (
    <div className={`min-h-full ${bgClass} ${t.text} flex flex-col items-center relative overflow-hidden`} style={{ ...bgStyle, fontFamily: fontStack }}>
      {isImageWallpaper && <div className="absolute inset-0 bg-black/40 pointer-events-none" />}
      {sosMode && (
        <div className="w-full py-1 bg-red-500 text-white text-center text-[7px] font-black uppercase tracking-wider animate-pulse">
          🚨 {cat === 'PET' ? 'PET DESAPARECIDO' : cat === 'KIDS' ? 'CRIANÇA PERDIDA' : 'EMERGÊNCIA'}
        </div>
      )}

      <div className="relative w-full flex flex-col items-center px-4 pt-8 pb-6 text-center">
        {(() => {
          const shape = normAvatarShape(form.__avatarShape);
          const hs0 = normHeaderStyle(form.__headerStyle);
          const hs = hs0 === 'hero' && !form.foto ? 'cover' : hs0;
          if (hs === 'hero') return (
            <div className="w-full aspect-[4/5] -mx-4 -mt-8 mb-3 overflow-hidden relative">
              <img src={form.foto} className="w-full h-full object-cover object-top" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            </div>
          );
          if (hs === 'cover' && form.capa) return (
            <div className="w-full aspect-[3/1] -mx-4 -mt-8 mb-4 overflow-hidden relative">
              <img src={form.capa} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
            </div>
          );
          return null;
        })()}

        <div className={`relative mb-2 z-10 ${normHeaderStyle(form.__headerStyle) === 'hero' && form.foto ? 'hidden' : ''}`}>
          <div
            className={`${normAvatarShape(form.__avatarShape) === 'portrait' ? 'w-20 h-24' : 'w-20 h-20'} ${normHeaderStyle(form.__headerStyle) === 'clean' ? 'scale-110 my-1' : ''} border-[3px] shadow-2xl flex items-center justify-center overflow-hidden`}
            style={{ borderRadius: avatarRadius(normAvatarShape(form.__avatarShape), br), borderColor: isLight ? '#fff' : 'rgba(255,255,255,0.2)', background: `linear-gradient(135deg, ${primaryColor || '#4DB5FF'}, ${secondaryColor || '#4DB5FF'})` }}
          >
            {form.foto
              ? <img src={form.foto} className="w-full h-full object-cover" />
              : <span className="text-2xl font-black text-white">{(name[0] || 'A').toUpperCase()}</span>
            }
          </div>
          {verified && (
            <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-neon-500 border-2 flex items-center justify-center shadow"
              style={{ borderColor: isLight ? '#fff' : '#09090b' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" className="w-2.5 h-2.5"><polyline points="20 6 9 17 4 12" /></svg>
            </div>
          )}
        </div>

        <p className="text-sm font-black leading-tight" style={nameStyle}>{name}</p>
        {(person || cargo || (cat === 'PET' && form.raca) || (cat === 'TEA' && form.grauSuporte)) && (
          <p className="text-[8px] font-semibold uppercase tracking-wider mt-0.5" style={{ color: accentText }}>
            {[person, cargo].filter(Boolean).join(' · ') || (cat === 'PET' ? [form.raca, form.idade].filter(Boolean).join(' · ') : form.grauSuporte)}
          </p>
        )}
        {cat === 'BUSINESS' && getSegmentDisplayName(getSegment(form.__segment), form.__segmentOutro) && (
          <p className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded-full text-[7px] font-bold" style={{ color: accentText, backgroundColor: `${primaryColor || '#4DB5FF'}22` }}>
            {getSegmentDisplayName(getSegment(form.__segment), form.__segmentOutro)}
          </p>
        )}
        {bio && <p className={`text-[8px] mt-1 line-clamp-2 px-2 ${t.sub}`} style={bioStyle}>{bio}</p>}
      </div>

      {/* ── BLOCOS NA MESMA ORDEM/VISIBILIDADE DO PERFIL PÚBLICO ──
          Antes esta mini-prévia só mostrava mídia + redes + botão de
          WhatsApp fixos: reordenar blocos, ocultar seções, preencher
          Wi-Fi/Pix/Depoimentos/Catálogo/Sobre a Empresa não refletia aqui.
          Agora ela usa o MESMO blockOrder/hiddenBlocks do editor. */}
      <div
        className={`flex flex-col gap-3 px-3 pt-4 pb-6 mx-2 w-[calc(100%-1rem)] ${cardThemeClass(cardTheme)}`}
        style={{
          borderRadius: `${(borderRadius || 16) + 4}px`,
          ...getCardThemeStyle(cardTheme, { primary: primaryColor || '#4DB5FF', secondary: secondaryColor || '#4DB5FF', light: isLight, surface: cardSurface(wallpaperValue || getDefaultBackground(cat), isLight) }),
        }}
      >
        {(() => {
          const cardBgSoft = isLight ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.045)';
          const galeria2 = Array.isArray(mediaItems2) ? mediaItems2.filter((m: any) => m?.url) : [];
          const deps: any[] = Array.isArray(depoimentos) ? depoimentos.filter(t => t.texto) : [];
          const atracoesArr: any[] = Array.isArray(atracoes) ? atracoes.filter((a: any) => a?.titulo) : [];
          const promocoesArr: any[] = Array.isArray(promocoes) ? promocoes.filter((p: any) => p?.titulo) : [];
          const noticiasArr: any[] = Array.isArray(noticias) ? noticias.filter((n: any) => n?.titulo) : [];

          const midiaBlock = mediaItems?.length > 0 ? (
            <div className="w-full flex gap-1 overflow-hidden">
              {mediaItems.slice(0, 3).map((m: any) => (
                <div key={m.id} className="shrink-0 w-20 aspect-video bg-zinc-800 overflow-hidden" style={{ borderRadius: `${(borderRadius || 16) / 3}px` }}>
                  {m.type === 'image' && <img src={m.url} className="w-full h-full object-cover" />}
                  {m.type === 'video' && (
                    <div className="relative w-full h-full flex items-center justify-center bg-zinc-900 text-[8px] text-zinc-300">
                      {videoPosterOf(m) && <img src={videoPosterOf(m)} className="absolute inset-0 w-full h-full object-cover" />}
                      <span className="relative">▶</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : null;

          const vitrineArr: any[] = Array.isArray(mediaVitrine) ? mediaVitrine.filter((m: any) => m?.url) : [];
          const vitrineBlock = vitrineArr.length > 0 ? (
            <div className="w-full">
              <p className="text-[9px] font-bold mb-1.5 tracking-tight">{(vitrineTitulo || '').trim() || 'Galeria'}</p>
              <div className="flex gap-1.5 overflow-hidden">
                {vitrineArr.slice(0, 2).map((m: any, i: number) => (
                  <div key={m.id} className="relative shrink-0 w-[78%] aspect-[4/5] bg-zinc-800 overflow-hidden" style={{ borderRadius: `${Math.min(borderRadius || 16, 24) / 1.4}px`, opacity: i === 0 ? 1 : 0.55 }}>
                    {m.type === 'image'
                      ? <img src={m.url} className="w-full h-full object-cover" />
                      : <>
                          {videoPosterOf(m) && <img src={videoPosterOf(m)} className="absolute inset-0 w-full h-full object-cover" />}
                          <span className="absolute inset-0 flex items-center justify-center"><span className="h-5 w-5 rounded-full bg-white/30 text-[8px] flex items-center justify-center text-white">▶</span></span>
                        </>}
                  </div>
                ))}
              </div>
            </div>
          ) : null;

          const socialBlock = socials.length > 0 && studio ? (
            <div
              className={linkStyle === 'grid' ? (studio.mostrarNomes ? 'grid gap-1' : 'flex flex-wrap justify-center gap-1.5') : 'space-y-1'}
              style={linkStyle === 'grid' && studio.mostrarNomes ? { gridTemplateColumns: `repeat(${studio.colunas}, minmax(0, 1fr))` } : undefined}
            >
              {socials.slice(0, linkStyle === 'grid' ? 10 : 4).map(s => {
                const own = studio.redes[s];
                const tile = (
                  <StudioTile netKey={s} look={resolveLook(studio, own)} primary={primaryColor || '#4DB5FF'} secondary={secondaryColor || '#4DB5FF'} light={isLight} size={studio.tamanho} boxPx={tilePx[0]} iconPx={tilePx[1]} />
                );
                const name = own?.rotulo || SOCIAL_NETWORKS.find(n => n.id === s)?.label || s;
                if (!studio.mostrarNomes && linkStyle === 'grid') return <span key={s}>{tile}</span>;
                return (
                  <div
                    key={s}
                    className={`flex items-center border ${linkStyle === 'list' ? 'gap-2 px-2 py-1.5' : 'flex-col justify-center gap-0.5 py-1'}`}
                    style={{ backgroundColor: appsColor ? `${appsColor}26` : cardBg, borderColor: 'rgba(255,255,255,0.05)', borderRadius: br }}
                  >
                    {tile}
                    <span className="text-[6px] font-bold truncate max-w-full px-0.5">{name}</span>
                  </div>
                );
              })}
            </div>
          ) : socials.length > 0 ? (
            <div className={linkStyle === 'grid' ? 'grid grid-cols-4 gap-1' : 'space-y-1'}>
              {socials.slice(0, linkStyle === 'grid' ? 8 : 4).map(s => (
                <div
                  key={s}
                  className={`flex items-center ${linkStyle === 'list' ? 'gap-2 px-2 py-1.5' : 'aspect-square justify-center'} border`}
                  style={{ backgroundColor: appsColor ? `${appsColor}26` : cardBg, borderColor: 'rgba(255,255,255,0.05)', borderRadius: br }}
                >
                  {EXTRA_BY_ID[s]
                    ? <StudioTile netKey={s} look={resolveLook(null)} primary={primaryColor || '#4DB5FF'} secondary={secondaryColor || '#4DB5FF'} light={isLight} size="sm" boxPx={14} iconPx={9} />
                    : <BrandIcon name={s} className="w-3 h-3" />}
                  {linkStyle === 'list' && <span className="text-[7px] font-bold capitalize truncate">{s}</span>}
                </div>
              ))}
            </div>
          ) : null;

          const freeLinksPrev = FREE_LINK_CATEGORIES.includes(cat) ? visibleFreeLinksPro(form.linksLivres) : [];
          const linksLivresBlock = freeLinksPrev.length > 0 ? (
            <div className="space-y-1">
              {freeLinksPrev.slice(0, 5).map(l => {
                const fb = featuredButtonStyle(l.look, buttonColor || primaryColor || '#4DB5FF');
                return (
                  <div
                    key={l.id}
                    className="pp-social-chip flex items-center gap-2 px-2 py-1.5"
                    style={l.destaque
                      ? { background: fb.background, color: fb.color, borderRadius: br }
                      : { backgroundColor: appsColor ? `${appsColor}26` : cardBg, borderRadius: br }}
                  >
                    <StudioTile look={resolveLook(studio, l.look)} primary={primaryColor || '#4DB5FF'} secondary={secondaryColor || '#4DB5FF'} light={isLight} size="sm" boxPx={15} iconPx={8} legacyEmoji={l.icone} />
                    <span className="text-[7px] font-bold truncate">{l.titulo}</span>
                  </div>
                );
              })}
            </div>
          ) : null;

          const petStatsBlock = cat === 'PET' ? (() => {
            const stats = [
              { key: 'idade', label: 'Idade' },
              { key: 'peso', label: 'Peso' },
              { key: 'raca', label: 'Raça' },
              { key: 'sexo', label: 'Sexo' },
              { key: 'cor', label: 'Pelagem' },
            ].filter(s => form[s.key] && !hid(s.key));
            if (stats.length === 0 && !form.tutor) return null;
            return (
              <div className="space-y-1.5">
                <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>Resumo do pet</p>
                {stats.length > 0 && (
                  <div className="grid grid-cols-2 gap-1">
                    {stats.map(s => (
                      <div key={s.key} className="px-2 py-1.5 text-center" style={{ backgroundColor: cardBgSoft, borderRadius: br, border: `1px solid ${primaryColor || '#4DB5FF'}28` }}>
                        <p className="text-[6px] font-bold uppercase opacity-60">{s.label}</p>
                        <p className="text-[8px] font-black mt-0.5">{form[s.key]}</p>
                      </div>
                    ))}
                  </div>
                )}
                {form.tutor && (
                  <div className="px-2 py-1.5" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
                    <p className="text-[6px] font-bold uppercase opacity-60">Tutor</p>
                    <p className="text-[8px] font-bold">{form.tutor}</p>
                  </div>
                )}
              </div>
            );
          })() : null;

          const contatoKeys = ['telefone', 'whatsappTutor', 'telefoneResponsavel', 'telefoneResp1', 'email', 'site', 'endereco'];
          const contatoBlock = contatoKeys.some(k => form[k] && !hid(k)) ? (
            <div className="space-y-1">
              <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>Contato</p>
              {[
                { key: 'telefone', label: 'Telefone' },
                { key: 'whatsappTutor', label: 'WhatsApp Tutor' },
                { key: 'telefoneResponsavel', label: 'Tel. Responsável' },
                { key: 'telefoneResp1', label: 'Tel. Responsável' },
                { key: 'email', label: 'E-mail' },
                { key: 'site', label: 'Website' },
                { key: 'endereco', label: 'Localização' },
              ].filter(f => form[f.key] && !hid(f.key)).map(f => (
                <div key={f.key} className="flex items-center gap-1.5 px-2 py-1.5" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
                  <span className="text-[7px] font-bold uppercase tracking-wide" style={{ color: accentText }}>{f.label}:</span>
                  <span className="text-[7px] truncate flex-1">{form[f.key]}</span>
                </div>
              ))}
            </div>
          ) : null;

          const maisInfoBlock = (() => {
            // Campos já cobertos por header/contato/blocos dedicados — não duplicar
            const skip = new Set([
              'nome', 'nomeEmpresa', 'cargo', 'bio', 'descricao', 'servicos', 'dataFundacao', 'catalogo', 'chavePix',
              'telefone', 'email', 'emailContato', 'cnpj', 'razaoSocial', 'site', 'endereco', 'whatsapp',
              'whatsappTutor', 'foto', 'capa', 'googleReview',
              // TEA: já no cartão de apoio
              'grauSuporte', 'comoAjudar',
              // PET: já no resumo rápido
              ...(cat === 'PET' ? ['idade', 'peso', 'raca', 'sexo', 'cor'] : []),
              ...SOCIAL_NETWORKS.map(s => s.id),
            ]);
            const extra = (FIELDS[cat] || []).filter(f => form[f.key] && !skip.has(f.key) && !hid(f.key));
            if (extra.length === 0) return null;
            return (
              <div className="space-y-1">
                <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>
                  {cat === 'PET' ? 'Saúde & detalhes' : cat === 'TEA' ? 'Informações essenciais' : cat === 'KIDS' ? 'Sobre a criança' : 'Mais Informações'}
                </p>
                <div className={extra.length > 2 ? 'grid grid-cols-2 gap-1' : 'space-y-1'}>
                  {extra.map(f => (
                    <div key={f.key} className="flex flex-col gap-0.5 px-2 py-1.5" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
                      <span className="text-[6px] font-bold uppercase tracking-wide" style={{ color: accentText }}>{f.label}</span>
                      <span className="text-[7px] font-semibold line-clamp-2 leading-snug">{String(form[f.key])}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })();

          const sobreEmpresaBlock = (cat === 'BUSINESS' && (form.descricao || form.dataFundacao || parseServicos(form.servicos).length > 0 || galeria2.length > 0)) ? (
            <div
              className="relative overflow-hidden px-3 py-3.5"
              style={{ borderRadius: br, background: isLight ? `linear-gradient(155deg, ${primaryColor || '#4DB5FF'}12, ${secondaryColor || '#4DB5FF'}12)` : `linear-gradient(155deg, ${primaryColor || '#4DB5FF'}22, ${secondaryColor || '#4DB5FF'}18)`, border: `1px solid ${primaryColor || '#4DB5FF'}30` }}
            >
              <p className={`text-[7px] font-bold uppercase tracking-widest ${t.sub}`}>Sobre a Empresa</p>
              {form.dataFundacao && <p className="text-[7px] font-semibold mt-0.5" style={{ color: accentText }}>Desde {form.dataFundacao}</p>}
              {form.descricao && (
                <p className="text-[7px] mt-1.5 leading-relaxed line-clamp-4 pl-1.5" style={{ borderLeft: `2px solid ${primaryColor || '#4DB5FF'}50` }}>{form.descricao}</p>
              )}
              {parseServicos(form.servicos).length > 0 && (
                <div className="flex flex-wrap gap-0.5 mt-1.5">
                  {parseServicos(form.servicos).slice(0, 6).map(sv => (
                    <span key={sv} className="px-1 py-[1px] rounded-full text-[6px] font-semibold" style={{ background: `${primaryColor || '#4DB5FF'}22`, color: accentText }}>{sv}</span>
                  ))}
                </div>
              )}
              {galeria2.length > 0 && (
                <div className="grid grid-cols-3 gap-1 mt-2">
                  {galeria2.slice(0, 6).map((m: any) => (
                    <div key={m.id} className="relative aspect-square overflow-hidden" style={{ borderRadius: `${(borderRadius || 16) / 3}px` }}>
                      {m.type === 'image'
                        ? <img src={m.url} className="w-full h-full object-cover" />
                        : <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-[6px] text-zinc-400">▶</div>}
                      {m.caption && (
                        <div className="absolute inset-x-0 bottom-0 p-0.5" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)' }}>
                          <p className="text-white text-[5px] font-semibold leading-none line-clamp-1">{m.caption}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null;

          const atracoesBlockPreview = (cat === 'BUSINESS' && atracoesArr.length > 0) ? (
            <div className="space-y-1">
              <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>Destaques</p>
              <div className="flex gap-1.5 overflow-hidden">
                {atracoesArr.slice(0, 2).map(a => (
                  <div key={a.id} className="relative shrink-0 w-16 aspect-[4/5] overflow-hidden" style={{ borderRadius: `${(borderRadius || 16) / 3}px` }}>
                    {a.imagem ? <img src={a.imagem} className="w-full h-full object-cover" /> : <div className="w-full h-full" style={{ background: `linear-gradient(155deg, ${primaryColor || '#4DB5FF'}, ${secondaryColor || '#4DB5FF'})` }} />}
                    <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.75), transparent 55%)' }} />
                    <p className="absolute bottom-1 left-1 right-1 text-white text-[6px] font-bold leading-tight line-clamp-2">{a.titulo}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null;

          const promocoesBlockPreview = (cat === 'BUSINESS' && promocoesArr.length > 0) ? (() => {
            const p = promocoesArr[0];
            return (
              <div className="space-y-1">
                <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>Promoções</p>
                <div className="overflow-hidden" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
                  {p.imagem && <div className="w-full aspect-video overflow-hidden"><img src={p.imagem} className="w-full h-full object-cover" /></div>}
                  <div className="p-2">
                    <p className="text-[7px] font-bold line-clamp-1">{p.titulo}</p>
                    {(p.precoDe || p.precoPor) && (
                      <div className="flex items-baseline gap-1 mt-0.5">
                        {p.precoDe && <span className="text-[6px] line-through opacity-60">{p.precoDe}</span>}
                        {p.precoPor && <span className="text-[8px] font-black" style={{ color: accentText }}>{p.precoPor}</span>}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })() : null;

          const noticiasBlockPreview = (cat === 'BUSINESS' && noticiasArr.length > 0) ? (() => {
            const n = noticiasArr[0];
            return (
              <div className="space-y-1">
                <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>Novidades</p>
                <div className="flex items-center gap-2 px-2 py-1.5" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
                  <div className="shrink-0 w-8 h-8 rounded overflow-hidden bg-zinc-800">
                    {n.imagem ? <img src={n.imagem} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-[8px]">📰</div>}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[7px] font-bold line-clamp-1">{n.titulo}</p>
                    {n.data && <p className="text-[6px] opacity-60">{n.data}</p>}
                  </div>
                </div>
              </div>
            );
          })() : null;

          const catalogoBlock = (cat === 'BUSINESS' && form.catalogo) ? (
            <div className="w-full py-2 flex items-center justify-center gap-1.5" style={{ backgroundColor: buttonColor || primaryColor || '#4DB5FF', borderRadius: br }}>
              <span className="text-[8px] font-bold" style={{ color: btnFg }}>{(form.__catalogoBotao || '').trim() || 'Ver Catálogo'}</span>
            </div>
          ) : null;

          const agendaPrev = parseAgenda(form.__agendamento);
          const agendaPrevItems = agendaPrev.servicos.filter(s => s.nome.trim());
          const agendamentoBlock = ((cat === 'BUSINESS' || cat === 'PERSONAL') && agendaPrevItems.length > 0) ? (
            <div className="space-y-1">
              <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>{agendaPrev.titulo}</p>
              {agendaPrevItems.slice(0, 2).map(s => (
                <div key={s.id} className="flex items-center justify-between gap-2 p-1.5" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
                  <span className="text-[7px] font-bold line-clamp-1">{s.nome}</span>
                  <span className="text-[7px] opacity-70 shrink-0">{fmtDuracao(s.duracao)}</span>
                </div>
              ))}
              <div className="w-full py-1.5 text-center" style={{ backgroundColor: buttonColor || primaryColor || '#4DB5FF', borderRadius: br }}>
                <span className="text-[7px] font-bold" style={{ color: btnFg }}>Agendar horário</span>
              </div>
            </div>
          ) : null;

          const catalogoProItems = (catalogoPro as CatalogItem[]).filter(i => i.nome.trim());
          const catalogoProBlock = (cat === 'BUSINESS' && catalogoProItems.length > 0) ? (
            <div className="space-y-1">
              <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>{(form.__catalogoTitulo || '').trim() || 'Cardápio'}</p>
              {catalogoProItems.slice(0, 3).map(i => (
                <div key={i.id} className="flex items-center justify-between gap-2 p-1.5" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
                  <span className="text-[7px] font-bold line-clamp-1">{i.nome}</span>
                  <span className="text-[7px] opacity-70 shrink-0">{formatBRL(i.precoPromo ?? i.preco)}</span>
                </div>
              ))}
              {catalogoProItems.length > 3 && <p className={`text-[6px] ${t.sub}`}>+{catalogoProItems.length - 3} itens</p>}
            </div>
          ) : null;

          const avaliacaoGoogleBlock = (cat === 'BUSINESS' && form.googleReview) ? (
            <div className="w-full py-2 flex items-center justify-center gap-1.5 bg-white border border-zinc-200" style={{ borderRadius: br }}>
              <BrandIcon name="google" className="w-3 h-3" />
              <span className="text-[8px] font-bold text-zinc-700">Avalie-nos no Google</span>
            </div>
          ) : null;

          const depoimentosBlock = deps.length > 0 ? (
            <div className="space-y-1">
              <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>O que dizem de nós</p>
              <div className="p-2.5" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
                {!!deps[0].estrelas && (
                  <div className="flex gap-0.5 mb-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <span key={i} className={`text-[7px] ${i < deps[0].estrelas ? 'text-orange-400' : 'text-zinc-600'}`}>★</span>
                    ))}
                  </div>
                )}
                <p className="text-[7px] italic line-clamp-3">&ldquo;{deps[0].texto}&rdquo;</p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <div className="w-5 h-5 rounded-full overflow-hidden flex items-center justify-center text-[6px] font-bold text-white shrink-0" style={{ background: `linear-gradient(135deg, ${primaryColor || '#4DB5FF'}, ${secondaryColor || '#4DB5FF'})` }}>
                    {deps[0].foto ? <img src={deps[0].foto} className="w-full h-full object-cover" alt="" /> : (deps[0].nome?.[0]?.toUpperCase() || '?')}
                  </div>
                  <p className="text-[6px] font-bold opacity-70 truncate">{deps[0].nome}{deps[0].cargo ? ` · ${deps[0].cargo}` : ''}</p>
                </div>
              </div>
            </div>
          ) : null;

          const wifiBlock = (cat === 'BUSINESS' && wifiSsid) ? (
            <div className="w-full flex items-center gap-2 px-2.5 py-2" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
              <span className="text-[8px]">📶</span>
              <span className="text-[7px] font-bold flex-1 truncate">{wifiSsid}</span>
            </div>
          ) : null;

          const pixBlock = (form.chavePix || pixQrImage) ? (
            <div className="w-full flex items-center gap-2 px-2.5 py-2" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
              <span className="text-[8px]">💰</span>
              <span className="text-[7px] font-bold flex-1 truncate">Pagar via Pix</span>
            </div>
          ) : null;

          const apoioTEABlock = (cat === 'TEA' && (form.grauSuporte || form.comoAjudar || form.gatilhos || form.estrategiasAcalmar || form.sensibilidades || form.nivelComunicacao)) ? (
            <div
              className="relative overflow-hidden px-3 py-3 space-y-1.5"
              style={{ borderRadius: br, background: isLight ? `linear-gradient(155deg, ${primaryColor || '#4DB5FF'}10, ${secondaryColor || '#4DB5FF'}10)` : `linear-gradient(155deg, ${primaryColor || '#4DB5FF'}20, ${secondaryColor || '#4DB5FF'}16)`, border: `1px solid ${primaryColor || '#4DB5FF'}30` }}
            >
              <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>🧩 Cartão de Apoio · TEA</p>
              {form.grauSuporte && <p className="text-[8px] font-black" style={{ color: accentText }}>{form.grauSuporte}</p>}
              {form.nivelComunicacao && <p className="text-[7px] opacity-80">Comunicação: {form.nivelComunicacao}</p>}
              {form.comoAjudar && <p className="text-[7px] leading-relaxed line-clamp-2">{form.comoAjudar}</p>}
              {form.gatilhos && <p className="text-[6px] opacity-70 line-clamp-1">Gatilhos: {form.gatilhos}</p>}
              {form.estrategiasAcalmar && <p className="text-[6px] opacity-70 line-clamp-1">Acalmar: {form.estrategiasAcalmar}</p>}
            </div>
          ) : null;

          const whatsappBlock = (form.whatsapp || form.whatsappTutor || form.telefone || form.telefoneResponsavel || form.telefoneResp1) ? (
            <div
              className={`w-full py-2 flex items-center justify-center gap-1.5 shadow ${buttonStyle || 'rounded-2xl'}`}
              style={{ backgroundColor: buttonColor || primaryColor || '#4DB5FF', borderRadius: br }}
            >
              <span className="text-[8px] font-bold" style={{ color: btnFg }}>
                {cat === 'PET' ? 'Falar com o tutor' : cat === 'TEA' || cat === 'KIDS' ? 'Contatar responsável' : 'Botão de Contato'}
              </span>
            </div>
          ) : null;

          const segPreview = cat === 'BUSINESS' ? getSegment(form.__segment) : undefined;
          const segPresetPreview = getSegmentPreset(segPreview);
          const segRows = segPreview ? segPresetPreview.fields.filter(f => form[f.key]) : [];
          const segmentoInfoBlock = segRows.length > 0 ? (
            <div className="space-y-1">
              <p className={`text-[6px] font-bold uppercase tracking-widest ${t.sub}`}>{segPresetPreview.detailsTitle}</p>
              <div className="space-y-1">
                {segRows.map(f => (
                  <div key={f.key} className="flex flex-col gap-0.5 px-2 py-1.5" style={{ backgroundColor: cardBgSoft, borderRadius: br }}>
                    <span className="text-[6px] font-bold uppercase tracking-wide" style={{ color: accentText }}>{f.label}</span>
                    <span className="text-[7px] font-semibold line-clamp-2 leading-snug">{String(form[f.key])}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null;

          const BLOCK_MAP: Record<string, any> = {
            segmentoInfo: segmentoInfoBlock,
            midia: midiaBlock,
            vitrine: vitrineBlock,
            petStats: petStatsBlock,
            social: socialBlock,
            linksLivres: linksLivresBlock,
            contato: contatoBlock,
            maisInfo: maisInfoBlock,
            sobreEmpresa: sobreEmpresaBlock,
            atracoes: atracoesBlockPreview,
            promocoes: promocoesBlockPreview,
            noticias: noticiasBlockPreview,
            catalogo: catalogoBlock,
            catalogoPro: catalogoProBlock,
            agendamento: agendamentoBlock,
            avaliacaoGoogle: avaliacaoGoogleBlock,
            depoimentos: depoimentosBlock,
            wifi: wifiBlock,
            pix: pixBlock,
            apoioTEA: apoioTEABlock,
          };

          const order: string[] = Array.isArray(blockOrder) && blockOrder.length ? blockOrder : DEFAULT_BLOCK_ORDER;
          const hidden: string[] = Array.isArray(hiddenBlocks) ? hiddenBlocks : [];
          const orderedIds = [...new Set([...order, ...DEFAULT_BLOCK_ORDER])].filter(id => !hidden.includes(id));

          return (
            <>
              {orderedIds.map(id => BLOCK_MAP[id] ? <div key={id}>{BLOCK_MAP[id]}</div> : null)}
              {whatsappBlock}
            </>
          );
        })()}

        <div className="flex flex-col items-center mt-1">
          <div className="bg-white p-1 rounded shadow" style={{ borderRadius: `${(borderRadius || 16) / 2}px` }}>
            <QRCodeSVG value="airnext.com" size={28} />
          </div>
          <p className="text-[6px] opacity-20 mt-1 tracking-[.2em] font-bold uppercase">AirNext</p>
        </div>
      </div>
    </div>
  );
}

/* ─── FORM FIELD ─────────────────────────────────────────── */
function FormField({ label, hint, icon: Icon, children }: { label: string; hint?: string; icon?: any; children: React.ReactNode }) {
  return (
    <div className="group/field">
      <label className="flex items-center gap-1.5 text-[11.5px] font-bold text-zinc-500 uppercase tracking-wider mb-2.5 transition-colors group-focus-within/field:text-neon-400">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] text-zinc-600 mt-2 leading-relaxed">{hint}</p>}
    </div>
  );
}

const inputCls = "w-full bg-white/[0.04] border border-white/10 rounded-2xl px-[18px] py-3.5 text-white text-[15px] placeholder:text-zinc-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-white/20 hover:bg-white/[0.05] focus:outline-none focus:ring-4 focus:ring-neon-500/15 focus:border-neon-500/50 focus:bg-white/[0.06] transition-all duration-200";
const textareaCls = `${inputCls} resize-none min-h-[110px] leading-relaxed`;

/* ─── CARTÃO DE SEÇÃO PREMIUM (agrupa campos relacionados) ───
   Wrapper visual usado para transformar blocos soltos de campos
   em cartões elegantes, com cabeçalho de ícone + título/descrição,
   inspirado no padrão Apple/Stripe de "grouped settings cards". */
export function SectionCard({
  title, description, icon: Icon, tone = 'neutral', children,
}: { title?: string; description?: string; icon?: any; tone?: 'neutral' | 'blue' | 'emerald' | 'violet' | 'amber' | 'sky' | 'pink' | 'red'; children: React.ReactNode }) {
  const tones: Record<string, { ring: string; bg: string; icon: string }> = {
    neutral: { ring: 'border-white/8', bg: 'bg-white/[0.025]', icon: 'bg-white/8 text-zinc-300' },
    blue: { ring: 'border-white/15', bg: 'bg-gradient-to-b from-white/[0.05] to-transparent', icon: 'bg-white/[0.07] text-neon-400' },
    emerald: { ring: 'border-emerald-500/15', bg: 'bg-gradient-to-b from-emerald-500/[0.06] to-transparent', icon: 'bg-emerald-500/15 text-emerald-400' },
    violet: { ring: 'border-white/15', bg: 'bg-gradient-to-b from-white/[0.05] to-transparent', icon: 'bg-white/[0.07] text-neon-400' },
    amber: { ring: 'border-orange-500/15', bg: 'bg-gradient-to-b from-orange-500/[0.06] to-transparent', icon: 'bg-orange-500/15 text-orange-400' },
    sky: { ring: 'border-white/15', bg: 'bg-gradient-to-b from-white/[0.05] to-transparent', icon: 'bg-white/[0.07] text-neon-400' },
    pink: { ring: 'border-red-500/15', bg: 'bg-gradient-to-b from-red-500/[0.06] to-transparent', icon: 'bg-red-500/15 text-red-400' },
    red: { ring: 'border-red-500/20', bg: 'bg-gradient-to-b from-red-500/[0.06] to-transparent', icon: 'bg-red-500/15 text-red-400' },
  };
  const t = tones[tone] || tones.neutral;
  return (
    <div className={`rounded-2xl border ${t.ring} ${t.bg} p-5 shadow-sm shadow-black/20 space-y-4 scale-in`}>
      {(title || Icon) && (
        <div className="flex items-start gap-3">
          {Icon && (
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${t.icon}`}>
              <Icon className="h-[18px] w-[18px]" />
            </div>
          )}
          <div className="min-w-0 pt-0.5">
            {title && <p className="text-sm font-bold text-white">{title}</p>}
            {description && <p className="text-[11.5px] text-zinc-500 mt-0.5 leading-relaxed">{description}</p>}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

/* ─── COLOR SWATCH FIELD (nome / bio / texto / botões / apps) ───────── */
function ColorField({
  label, hint, value, onChange, autoLabel = 'Automática', allowAuto = true, against, minContrast, autoPreview, suggestions,
}: {
  label: string; hint?: string; value: string; onChange: (v: string) => void; autoLabel?: string; allowAuto?: boolean;
  against?: { hexes: string[]; label: string }; minContrast?: number; autoPreview?: string; suggestions?: string[];
}) {
  return (
    <ColorPicker
      label={label} hint={hint} value={value} onChange={onChange} autoLabel={autoLabel} allowAuto={allowAuto}
      against={against} minContrast={minContrast} autoPreview={autoPreview} suggestions={suggestions}
    />
  );
}

/* ─── TOGGLE ─────────────────────────────────────────────── */
function Toggle({ value, onChange, danger }: { value: boolean; onChange: (v: boolean) => void; danger?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className={`relative w-12 h-6 shrink-0 rounded-full shadow-inner transition-all duration-300 ${value ? (danger ? 'bg-gradient-to-r from-red-500 to-red-500 shadow-red-500/25' : 'bg-gradient-to-r from-neon-500 to-neon-500 shadow-neon-500/25') : 'bg-zinc-700/70'}`}
    >
      <div className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-md transition-transform duration-300 ease-out ${value ? 'translate-x-7' : 'translate-x-1'}`} />
    </button>
  );
}

/* ─── SEÇÃO COLAPSÁVEL (aparência compacta) ─────────────────
   Mostra um cabeçalho clicável com uma prévia resumida; ao
   clicar, expande e revela todos os controles completos. Isso
   evita que a aba "Visual" fique gigante e difícil de rolar. */
function CollapsibleSection({
  title, subtitle, preview, defaultOpen = false, icon: Icon, children,
}: { title: string; subtitle?: string; preview?: React.ReactNode; defaultOpen?: boolean; icon?: any; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`rounded-2xl border transition-all duration-300 ${open ? 'border-white/15 bg-gradient-to-b from-white/[0.05] to-white/[0.02] shadow-lg shadow-neon-500/5' : 'border-white/8 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.03]'} overflow-hidden`}>
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-3 p-4 text-left active:scale-[0.99] transition-transform">
        {Icon && (
          <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-300 ${open ? 'bg-white/[0.07] text-zinc-300' : 'bg-white/6 text-zinc-500'}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white">{title}</p>
          {subtitle && <p className="text-[10.5px] text-zinc-500 mt-0.5 truncate">{subtitle}</p>}
        </div>
        {preview && <div className="shrink-0 flex items-center gap-1">{preview}</div>}
        <ChevronRight className={`h-4 w-4 text-zinc-500 shrink-0 transition-transform duration-300 ${open ? 'rotate-90 text-zinc-300' : ''}`} />
      </button>
      {open && <div className="p-4 pt-1 space-y-4 border-t border-white/5 scale-in">{children}</div>}
    </div>
  );
}

/* ─── MAIN COMPONENT ─────────────────────────────────────── */
export default function Perfil() {
  const { productId } = useParams<{ productId: string }>();
  const { user, products, updateProfile, updateTheme, updateVisibility } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const product = products.find(p => p.id === productId);

  const [step, setStep] = useState(0);
  const [mobileMode, setMobileMode] = useState<'edit' | 'preview'>('edit');
  const [isSaving, setIsSaving] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [imageEditorOpen, setImageEditorOpen] = useState(false);
  const [imageEditorKey, setImageEditorKey] = useState('');

  // Form
  const [form, setForm] = useState<Record<string, any>>({});
  const [mediaItems, setMediaItems] = useState<ProfileMediaItem[]>([]);
  const [mediaItems2, setMediaItems2] = useState<ProfileMediaItem[]>([]);
  const [mediaVitrine, setMediaVitrine] = useState<ProfileMediaItem[]>([]);
  const [vitrineTitulo, setVitrineTitulo] = useState('');
  const [videoSheet, setVideoSheet] = useState<null | 'main' | 'vitrine'>(null);
  const [openLinkId, setOpenLinkId] = useState<string | null>(null);

  // Visual
  const [theme, setTheme] = useState<ProfileTheme>('escuro');
  const [wallpaper, setWallpaper] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#4DB5FF');
  const [secondaryColor, setSecondaryColor] = useState('#4DB5FF');
  const [blurAmount, setBlurAmount] = useState(0);
  const [opacity, setOpacity] = useState(90);
  const [borderRadius, setBorderRadius] = useState(20);
  const [buttonStyle, setButtonStyle] = useState('rounded-2xl');
  const [linkStyle, setLinkStyle] = useState<'grid' | 'list'>('grid');
  const [sosMode, setSosMode] = useState(false);
  const [verified, setVerified] = useState(false);
  const [wallpaperTab, setWallpaperTab] = useState<'gradient' | 'solid' | 'custom' | 'imagem'>('gradient');
  const [showAdvancedColors, setShowAdvancedColors] = useState(false);
  const [bgOpen, setBgOpen] = useState(false);
  const [, setTextColor] = useState('');
  const [nameColor, setNameColor] = useState('');
  const [bioColor, setBioColor] = useState('');
  const [mainTextColor, setMainTextColor] = useState('');
  const [labelColor, setLabelColor] = useState('');
  const [buttonColor, setButtonColor] = useState('');
  const [appsColor, setAppsColor] = useState('');
  const [vcardNome, setVcardNome] = useState('');
  const [vcardEmpresa, setVcardEmpresa] = useState('');
  const [vcardCargo, setVcardCargo] = useState('');
  const [vcardTelefone, setVcardTelefone] = useState('');
  const [vcardTelefone2, setVcardTelefone2] = useState('');
  const [vcardEmail, setVcardEmail] = useState('');
  const [vcardSite, setVcardSite] = useState('');
  const [vcardEndereco, setVcardEndereco] = useState('');
  const [vcardObservacoes, setVcardObservacoes] = useState('');
  const [layout, setLayout] = useState<ProfileLayout>('center');
  const [cardTheme, setCardTheme] = useState<CardTheme>('glass');
  const [fontFamily, setFontFamily] = useState('inter');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiQrImage, setWifiQrImage] = useState('');
  const [wifiSecurity, setWifiSecurity] = useState<WifiSecurity>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);
  const [wifiColor, setWifiColor] = useState(WIFI_DEFAULT_COLOR);
  const [pixQrImage, setPixQrImage] = useState('');
  const [businessHours, setBusinessHours] = useState<{ day: number; open: string; close: string; closed: boolean }[]>(DEFAULT_BUSINESS_HOURS);
  const [horariosAlwaysOpen, setHorariosAlwaysOpen] = useState(false);
  const [horariosDisplayMode, setHorariosDisplayMode] = useState<'tabela' | 'descricao'>('tabela');
  const [horariosDescricao, setHorariosDescricao] = useState('');
  const [paymentMethods, setPaymentMethods] = useState<string[]>([]);
  const [catalogoPro, setCatalogoPro] = useState<CatalogItem[]>([]);
  const [blockOrder, setBlockOrder] = useState<string[]>(DEFAULT_BLOCK_ORDER);
  const [hiddenBlocks, setHiddenBlocks] = useState<string[]>([]);
  const [hiddenFields, setHiddenFields] = useState<string[]>([]);
  const [segmentOpen, setSegmentOpen] = useState(false);
  const [segmentOrderApplied, setSegmentOrderApplied] = useState(false);

  // Pré-carrega todas as fontes do catálogo (usadas nos botões do seletor
  // de Fonte, na aba Visual) para que cada opção já mostre sua própria
  // tipografia em tempo real, sem esperar o clique.
  useEffect(() => {
    FONT_OPTIONS.forEach(f => loadGoogleFont(f.id));
  }, []);

  // Abre direto na aba pedida em ?tab=... (ex.: depois de ativar, a ActivationPage manda ?tab=visual).
  const tabAppliedRef = useRef(false);
  useEffect(() => {
    if (!product || tabAppliedRef.current) return;
    tabAppliedRef.current = true;
    let saved: string | null = null;
    try { saved = sessionStorage.getItem(`perfil-step:${product.id}`); } catch { /* storage indisponível */ }
    const wanted = new URLSearchParams(window.location.search).get('tab') || saved;
    if (!wanted) return;
    const c = product.category || 'PERSONAL';
    const steps = STEPS.filter(st => (st.id !== 'sos' || HAS_SOS.includes(c)) && (st.id !== 'depoimentos' || HAS_TESTIMONIALS.includes(c)) && (st.id !== 'novidades' || c === 'BUSINESS'));
    const idx = steps.findIndex(st => st.id === wanted);
    if (idx >= 0) setStep(idx);
  }, [product]);

  useEffect(() => {
    if (product) {
      const data: any = product.profileData ? { ...(product.profileData as any) } : {};
      setForm(data);
      setTheme((product.theme as ProfileTheme) || 'escuro');
      setWallpaper(data.__wallpaper || '');
      {
        const wv = String(data.__wallpaper || '');
        if (wv.startsWith('http') || wv.startsWith('data:')) setWallpaperTab('imagem');
        else if (isCssBackground(wv)) setWallpaperTab('custom');
      }
      setTextColor(data.__textColor || '');
      setNameColor(data.__nameColor || data.__textColor || '');
      setBioColor(data.__bioColor || data.__textColor || '');
      setMainTextColor(data.__mainTextColor || data.__textColor || '');
      setLabelColor(data.__labelColor || '');
      setButtonColor(data.__buttonColor || '');
      setAppsColor(data.__appsColor || '');
      setVcardNome(data.__vcard?.nome || '');
      setVcardEmpresa(data.__vcard?.empresa || '');
      setVcardCargo(data.__vcard?.cargo || '');
      setVcardTelefone(data.__vcard?.telefone || '');
      setVcardTelefone2(data.__vcard?.telefone2 || '');
      setVcardEmail(data.__vcard?.email || '');
      setVcardSite(data.__vcard?.site || '');
      setVcardEndereco(data.__vcard?.endereco || '');
      setVcardObservacoes(data.__vcard?.observacoes || '');
      setLayout((data.__layout as ProfileLayout) || 'center');
      setCardTheme(isCardTheme(data.__cardTheme) ? data.__cardTheme : 'glass');
      setFontFamily(data.__fontFamily || 'inter');
      setWifiSsid(data.__wifiSsid || '');
      setWifiPassword(data.__wifiPassword || '');
      setWifiQrImage(data.__wifiQrImage || '');
      setWifiSecurity(data.__wifiSecurity === 'WEP' || data.__wifiSecurity === 'nopass' ? data.__wifiSecurity : 'WPA');
      setWifiHidden(!!data.__wifiHidden);
      setWifiColor(normalizeWifiColor(data.__wifiColor));
      setPixQrImage(data.__pixQrImage || '');
      setBusinessHours(Array.isArray(data.__horarios) && data.__horarios.length === 7 ? data.__horarios : DEFAULT_BUSINESS_HOURS);
      setHorariosAlwaysOpen(!!data.__horariosAlwaysOpen);
      setHorariosDisplayMode(data.__horariosDisplayMode === 'descricao' ? 'descricao' : 'tabela');
      setHorariosDescricao(data.__horariosDescricao || '');
      setPaymentMethods(Array.isArray(data.__formasPagamento) ? data.__formasPagamento : []);
      setCatalogoPro(parseCatalogo(data.__catalogoPro));
      setPrimaryColor(data.__primaryColor || '#4DB5FF');
      setSecondaryColor(data.__secondaryColor || '#4DB5FF');
      setBlurAmount(data.__blurAmount ?? 0);
      setOpacity(data.__opacity ?? 90);
      setBorderRadius(data.__borderRadius ?? 20);
      setButtonStyle(data.__buttonStyle || 'rounded-2xl');
      setLinkStyle(data.__linkStyle || 'grid');
      setSosMode(data.__sosMode || false);
      setVerified(data.__verified || false);
      setMediaItems(product.mediaCarousel || []);
      // BUGFIX: "Sobre a Empresa" (galeria2/mediaCarousel2) é persistido dentro
      // de profile_data (é assim que PublicProfile.tsx já lê: d.mediaCarousel2),
      // e NÃO como coluna própria do produto — mapProduct() nunca populou
      // product.mediaCarousel2, então ao recarregar a página o array voltava
      // sempre vazio e as fotos "somiam" mesmo tendo sido salvas corretamente.
      setMediaItems2(Array.isArray(data.mediaCarousel2) ? data.mediaCarousel2 : []);
      setMediaVitrine(Array.isArray(data.mediaVitrine) ? data.mediaVitrine : []);
      setVitrineTitulo(typeof data.__vitrineTitulo === 'string' ? data.__vitrineTitulo : '');
      const cat0 = product.category || 'PERSONAL';
      const allowedIds = BLOCK_DEFS.filter(b => !b.catFilter || b.catFilter(cat0)).map(b => b.id);
      const savedOrder: string[] = Array.isArray(data.__blockOrder) ? data.__blockOrder.filter((id: string) => allowedIds.includes(id)) : [];
      const missing = allowedIds.filter(id => !savedOrder.includes(id));
      // Perfil sem ordem própria e com ramo definido começa pela ordem sugerida do ramo;
      // quem já personalizou a ordem mantém exatamente a que salvou.
      const seg0 = cat0 === 'BUSINESS' ? getSegment(data.__segment) : undefined;
      setBlockOrder(savedOrder.length ? [...savedOrder, ...missing] : suggestBlockOrder(seg0, allowedIds));
      setHiddenBlocks(Array.isArray(data.__hiddenBlocks) ? data.__hiddenBlocks : []);
      setHiddenFields(Array.isArray(data.__hiddenFields) ? data.__hiddenFields : []);
    }
  }, [product?.id]);

  // Navegação do Estúdio: aba ativa sempre visível, conteúdo volta ao topo e a etapa fica salva por produto.
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stepScrollRef = useRef<HTMLDivElement>(null);
  const stepIdRef = useRef('');
  useEffect(() => {
    tabRefs.current[step]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    stepScrollRef.current?.scrollTo({ top: 0 });
    if (product?.id && stepIdRef.current) {
      try { sessionStorage.setItem(`perfil-step:${product.id}`, stepIdRef.current); } catch { /* storage indisponível */ }
    }
  }, [step, product?.id]);

  if (product && isLinkBio(product)) return <Navigate to="/dashboard/link-bio" replace />;

  if (!product) return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-white/15 border-t-neon-500 animate-spin" />
        <p className="text-zinc-500 text-sm">Carregando perfil...</p>
      </div>
    </div>
  );

  const cat = product.category || 'PERSONAL';
  const catLabel = { PERSONAL: 'Personal', BUSINESS: 'Business', PET: 'Pet', KIDS: 'Kids', SENIOR: 'Senior', TEA: 'TEA' }[cat] || cat;
  const visibility = product.visibility || 'public';
  const segment = cat === 'BUSINESS' ? getSegment(form.__segment) : undefined;
  const segmentPreset = getSegmentPreset(segment);
  const baseFields = FIELDS[cat] || FIELDS.PERSONAL;
  // Só troca o texto dos rótulos (catálogo e agendamento) conforme o ramo; as chaves salvas não mudam.
  const fields = cat === 'BUSINESS'
    ? baseFields.map(f => f.key === 'catalogo' ? { ...f, label: segmentPreset.catalogFieldLabel }
      : f.key === 'linkAgendamento' ? { ...f, label: segmentPreset.bookingFieldLabel } : f)
    : baseFields;
  const hasSOS = HAS_SOS.includes(cat);
  const hasTestimonials = HAS_TESTIMONIALS.includes(cat);
  const activeSteps = STEPS.filter(s => (s.id !== 'sos' || hasSOS) && (s.id !== 'depoimentos' || hasTestimonials) && (s.id !== 'novidades' || cat === 'BUSINESS'));

  const setField = (k: string, v: any) => setForm(prev => ({ ...prev, [k]: v }));

  const handleBlockDrop = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setBlockOrder(prev => {
      const next = [...prev];
      const from = next.indexOf(sourceId);
      const to = next.indexOf(targetId);
      if (from === -1 || to === -1) return prev;
      next.splice(from, 1);
      next.splice(to, 0, sourceId);
      return next;
    });
  };
  const moveBlock = (id: string, dir: -1 | 1) =>
    setBlockOrder(prev => {
      const i = prev.indexOf(id);
      const j = i + dir;
      if (i === -1 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const toggleBlockHidden = (id: string) => setHiddenBlocks(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleFieldHidden = (key: string) => setHiddenFields(prev => prev.includes(key) ? prev.filter(x => x !== key) : [...prev, key]);

  const depoimentos: { id: string; nome: string; cargo?: string; texto: string; estrelas?: number; foto?: string }[] = Array.isArray(form.depoimentos) ? form.depoimentos : [];
  const addDepoimento = () => setField('depoimentos', [...depoimentos, { id: `d${Date.now()}`, nome: '', cargo: '', texto: '', estrelas: 5, foto: '' }]);
  const updateDepoimento = (id: string, patch: any) => setField('depoimentos', depoimentos.map(t => t.id === id ? { ...t, ...patch } : t));
  const removeDepoimento = (id: string) => setField('depoimentos', depoimentos.filter(t => t.id !== id));

  const atracoes: { id: string; titulo: string; subtitulo?: string; imagem?: string; link?: string; tag?: string }[] = Array.isArray(form.atracoes) ? form.atracoes : [];
  const atracoesScrollRef = useRef<HTMLDivElement>(null);
  const scrollCarouselToEnd = (ref: React.RefObject<HTMLDivElement | null>) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = ref.current;
        if (el) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
      });
    });
  };
  const addAtracao = () => { setField('atracoes', [...atracoes, { id: `atr${Date.now()}`, titulo: '', subtitulo: '', imagem: '', link: '', tag: '' }]); scrollCarouselToEnd(atracoesScrollRef); };
  const updateAtracao = (id: string, patch: any) => setField('atracoes', atracoes.map(a => a.id === id ? { ...a, ...patch } : a));
  const removeAtracao = (id: string) => setField('atracoes', atracoes.filter(a => a.id !== id));

  // Estúdio de Ícones — tudo fica em form.__iconStudio e é salvo junto com o perfil (handleSave faz ...form).
  const studio: IconStudioConfig = parseStudio(form.__iconStudio) ?? DEFAULT_STUDIO;
  const setStudio = (next: IconStudioConfig) => setField('__iconStudio', next);
  const setNetLook = (id: string, patch: Partial<IconLook> | null) => {
    const redes = { ...studio.redes };
    if (patch === null) delete redes[id];
    else redes[id] = { ...(redes[id] || {}), ...patch };
    setStudio({ ...studio, redes });
  };
  /* ── Cores: fonte única (marca + estilo) → tudo derivado, sem conflito ─────────────────── */
  const palette: PaletteMeta = form.__palette && typeof form.__palette === 'object' ? form.__palette : {};
  const resolved = resolveProfileColors({ primary: primaryColor, secondary: secondaryColor, wallpaper, buttonColor, appsColor, palette });
  const studioLight = isLightBackground(resolved.wallpaper || getDefaultBackground(cat));
  const bgSamples = backgroundSamples(resolved.wallpaper || getDefaultBackground(cat));
  const bgAgainst = { hexes: bgSamples, label: 'fundo' };
  const autoTextHex = studioLight ? '#18181b' : '#ffffff';
  const logoColors: string[] = (Array.isArray(palette.colors) ? palette.colors : []).map((c: unknown) => normHexColor(String(c))).filter(Boolean).slice(0, 8);
  const brandColors: string[] = Array.from(new Set([primaryColor, secondaryColor, ...logoColors].map(c => normHexColor(String(c))).filter(Boolean))).slice(0, 8) as string[];
  const buttonBaseHex = normHexColor(resolved.buttonColor) || '#4DB5FF';
  const hasImageBg = wallpaper.startsWith('http') || wallpaper.startsWith('data:');
  const manualOverrides = [nameColor, bioColor, mainTextColor, labelColor, buttonColor, appsColor].filter(Boolean).length + (wallpaper && !hasImageBg ? 1 : 0);

  /** Troca o fundo e corrige sozinho as cores de texto/botão que ficariam ilegíveis sobre o novo fundo. */
  const changeWallpaper = (value: string) => {
    setWallpaper(value);
    const samples = backgroundSamples(value || resolved.theme?.wallpaper || getDefaultBackground(cat));
    let fixed = 0;
    const fix = (cur: string, set: (v: string) => void) => {
      const c = normHexColor(cur);
      if (c && worstContrast(c, samples) < 3) { set(''); fixed++; }
    };
    fix(nameColor, setNameColor);
    fix(bioColor, setBioColor);
    fix(mainTextColor, setMainTextColor);
    fix(labelColor, setLabelColor);
    const btn = normHexColor(buttonColor);
    if (btn && worstContrast(btn, samples) < 1.6) { setButtonColor(''); fixed++; }
    if (fixed > 0) toast.show(`${fixed} cor(es) voltaram para automático para manter a leitura sobre o novo fundo.`, 'success');
  };

  /**
   * Identidade (cores da marca + estilo). Trocar paleta/logo/estilo é um "re-tema": limpa os ajustes manuais de
   * cor para tudo voltar a derivar da marca. Só ajustar uma cor da marca mantém seus ajustes manuais.
   */
  const applyIdentity = (next: IdentityChange) => {
    const retheme = next.source !== 'manual' || next.mode !== (palette.auto && isThemeMode(palette.mode) ? palette.mode : null);
    setPrimaryColor(next.primary);
    setSecondaryColor(next.secondary);
    if (retheme) {
      setNameColor(''); setBioColor(''); setMainTextColor(''); setLabelColor('');
      setButtonColor(''); setAppsColor('');
      if (!hasImageBg) { setWallpaper(''); setBgOpen(false); }
    }
    setField('__palette', { auto: true, mode: next.mode, colors: next.colors, source: next.source });
  };

  const resetToAuto = () => applyIdentity({
    primary: primaryColor,
    secondary: secondaryColor,
    mode: isThemeMode(palette.mode) ? palette.mode : (studioLight ? 'light' : 'dark'),
    colors: logoColors,
    source: 'preset',
  });
  const catalogCfg = parseCatalogConfig(form.__catalogoConfig);
  const agenda = parseAgenda(form.__agendamento);
  const socialLabels: Record<string, string> = Object.fromEntries(SOCIAL_NETWORKS.map(n => [n.id, n.label]));
  const filledSocialKeys = SOCIAL_NETWORKS.map(n => n.id).filter(k => !!form[k]);

  // Links livres (Profissional / Business)
  const linksLivres: FreeLinkEx[] = Array.isArray(form.linksLivres) ? form.linksLivres : [];
  const addFreeLink = () => { if (linksLivres.length < MAX_FREE_LINKS) setField('linksLivres', [...linksLivres, newFreeLink()]); };
  const updateFreeLink = (id: string, patch: Partial<FreeLinkEx>) => setField('linksLivres', linksLivres.map(l => l.id === id ? { ...l, ...patch } : l));
  const removeFreeLink = (id: string) => setField('linksLivres', linksLivres.filter(l => l.id !== id));
  const moveFreeLink = (id: string, dir: -1 | 1) => {
    const i = linksLivres.findIndex(l => l.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= linksLivres.length) return;
    const next = [...linksLivres];
    [next[i], next[j]] = [next[j], next[i]];
    setField('linksLivres', next);
  };

  const promocoes: { id: string; titulo: string; descricao?: string; imagem?: string; precoDe?: string; precoPor?: string; validade?: string; link?: string; tag?: string }[] = Array.isArray(form.promocoes) ? form.promocoes : [];
  const promocoesScrollRef = useRef<HTMLDivElement>(null);
  const addPromocao = () => { setField('promocoes', [...promocoes, { id: `promo${Date.now()}`, titulo: '', descricao: '', imagem: '', precoDe: '', precoPor: '', validade: '', link: '', tag: '' }]); scrollCarouselToEnd(promocoesScrollRef); };
  const updatePromocao = (id: string, patch: any) => setField('promocoes', promocoes.map(p => p.id === id ? { ...p, ...patch } : p));
  const removePromocao = (id: string) => setField('promocoes', promocoes.filter(p => p.id !== id));

  const noticias: { id: string; titulo: string; resumo?: string; imagem?: string; data?: string; link?: string }[] = Array.isArray(form.noticias) ? form.noticias : [];
  const noticiasScrollRef = useRef<HTMLDivElement>(null);
  const addNoticia = () => { setField('noticias', [...noticias, { id: `news${Date.now()}`, titulo: '', resumo: '', imagem: '', data: '', link: '' }]); scrollCarouselToEnd(noticiasScrollRef); };
  const updateNoticia = (id: string, patch: any) => setField('noticias', noticias.map(n => n.id === id ? { ...n, ...patch } : n));
  const removeNoticia = (id: string) => setField('noticias', noticias.filter(n => n.id !== id));

  const updateBusinessHour = (day: number, patch: Partial<{ open: string; close: string; closed: boolean }>) =>
    setBusinessHours(prev => prev.map(h => h.day === day ? { ...h, ...patch } : h));
  const togglePaymentMethod = (id: string) =>
    setPaymentMethods(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveState('saving');
    const result = await updateProfile(product.id, {
      ...form,
      __wallpaper: wallpaper,
      __textColor: nameColor, // mantém compatibilidade com leitores antigos do campo
      __nameColor: nameColor,
      __bioColor: bioColor,
      __mainTextColor: mainTextColor,
      __labelColor: labelColor,
      __buttonColor: buttonColor,
      __appsColor: appsColor,
      __vcard: {
        nome: vcardNome,
        empresa: vcardEmpresa,
        cargo: vcardCargo,
        telefone: vcardTelefone,
        telefone2: vcardTelefone2,
        email: vcardEmail,
        site: vcardSite,
        endereco: vcardEndereco,
        observacoes: vcardObservacoes,
      },
      __layout: layout,
      __cardTheme: cardTheme,
      __fontFamily: fontFamily,
      __wifiSsid: wifiSsid,
      __wifiPassword: wifiPassword,
      __wifiQrImage: wifiQrImage,
      __wifiSecurity: wifiSecurity,
      __wifiHidden: wifiHidden,
      __wifiColor: wifiColor,
      __pixQrImage: pixQrImage,
      __horarios: businessHours,
      __horariosAlwaysOpen: horariosAlwaysOpen,
      __horariosDisplayMode: horariosDisplayMode,
      __horariosDescricao: horariosDescricao,
      __formasPagamento: paymentMethods,
      __catalogoPro: catalogoPro,
      __primaryColor: primaryColor,
      __secondaryColor: secondaryColor,
      __blurAmount: blurAmount,
      __opacity: opacity,
      __borderRadius: borderRadius,
      __buttonStyle: buttonStyle,
      __linkStyle: linkStyle,
      __sosMode: sosMode,
      __verified: verified,
      __blockOrder: blockOrder,
      __hiddenBlocks: hiddenBlocks,
      __hiddenFields: hiddenFields,
      mediaCarousel: mediaItems,
      mediaCarousel2: mediaItems2,
      mediaVitrine,
      __vitrineTitulo: vitrineTitulo.trim(),
    });
    await updateTheme(product.id, theme);
    setIsSaving(false);
    if (result?.ok !== false) {
      setSaveState('saved');
      toast.show('Perfil salvo! ✨', 'success');
      setTimeout(() => setSaveState('idle'), 3000);
    } else {
      setSaveState('error');
      toast.show('Erro ao salvar. Tente novamente.', 'error');
      setTimeout(() => setSaveState('idle'), 3000);
    }
  };

  const openImageEditor = (key: string) => { setImageEditorKey(key); setImageEditorOpen(true); };
  const handleImageSave = (url: string) => {
    if (imageEditorKey === '__galeria') {
      setMediaItems(prev => [...prev, { id: `m${Date.now()}`, type: 'image', url }]);
    } else if (imageEditorKey === '__vitrine') {
      setMediaVitrine(prev => [...prev, { id: `mv${Date.now()}`, type: 'image', url }]);
    } else if (imageEditorKey === '__galeria2') {
      setMediaItems2(prev => [...prev, { id: `m2${Date.now()}`, type: 'image', url }]);
    } else if (imageEditorKey === '__wallpaperImage') {
      setWallpaper(url);
    } else if (imageEditorKey === '__pixQr') {
      setPixQrImage(url);
    } else if (imageEditorKey === '__wifiQr') {
      setWifiQrImage(url);
    } else if (imageEditorKey.startsWith('__atracaoImg__')) {
      updateAtracao(imageEditorKey.replace('__atracaoImg__', ''), { imagem: url });
    } else if (imageEditorKey.startsWith('__promocaoImg__')) {
      updatePromocao(imageEditorKey.replace('__promocaoImg__', ''), { imagem: url });
    } else if (imageEditorKey.startsWith('__noticiaImg__')) {
      updateNoticia(imageEditorKey.replace('__noticiaImg__', ''), { imagem: url });
    } else if (imageEditorKey.startsWith('__catalogoFoto__')) {
      const pid = imageEditorKey.replace('__catalogoFoto__', '');
      setCatalogoPro(prev => prev.map(i => (i.id === pid ? { ...i, fotos: [...i.fotos, url].slice(0, 8) } : i)));
    } else if (imageEditorKey.startsWith('__catalogoImg__')) {
      const pid = imageEditorKey.replace('__catalogoImg__', '');
      setCatalogoPro(prev => prev.map(i => (i.id === pid ? { ...i, imagem: url } : i)));
    } else {
      setField(imageEditorKey, url);
    }
    setImageEditorOpen(false);
  };

  const IMAGE_EDITOR_CONFIG: Record<string, { aspect: number; title: string; helperText: string }> = {
    foto: { aspect: 1, title: 'Foto de Perfil', helperText: 'Formato quadrado · recomendado 1080×1080px' },
    capa: { aspect: 3, title: 'Foto de Capa', helperText: 'Formato largo (3:1) · recomendado 1200×400px' },
    __galeria: { aspect: 1, title: 'Foto da Galeria', helperText: 'Formato quadrado · recomendado 1200×1200px' },
    __vitrine: { aspect: 4 / 5, title: 'Foto da Galeria em Destaque', helperText: 'Retrato (4:5) · recomendado 1200×1500px' },
    __galeria2: { aspect: 1, title: 'Foto — Sobre a Empresa', helperText: 'Formato quadrado · recomendado 900×900px' },
    __wallpaperImage: { aspect: 9 / 16, title: 'Imagem de Fundo', helperText: 'Retrato (9:16) · recomendado 1080×1920px' },
    __pixQr: { aspect: 1, title: 'QR Code do Pix', helperText: 'Envie o print/foto do QR gerado pelo seu banco' },
    __wifiQr: { aspect: 1, title: 'QR Code do Wi-Fi', helperText: 'Envie o print/foto do QR do seu roteador, se preferir' },
  };
  const getImageEditorConfig = (key: string) => {
    if (key.startsWith('__atracaoImg__')) return { aspect: 4 / 5, title: 'Foto do Destaque', helperText: 'Retrato (4:5) · recomendado 1000×1250px' };
    if (key.startsWith('__promocaoImg__')) return { aspect: 16 / 9, title: 'Foto da Promoção', helperText: 'Formato largo (16:9) · recomendado 1200×675px' };
    if (key.startsWith('__catalogoFoto__')) return { aspect: 1, title: 'Foto extra do Produto', helperText: 'Quadrada (1:1) · aparece na aba de detalhes' };
    if (key.startsWith('__catalogoImg__')) return { aspect: 1, title: 'Foto do Produto', helperText: 'Quadrada (1:1) · recomendado 800×800px' };
    if (key.startsWith('__noticiaImg__')) return { aspect: 4 / 3, title: 'Foto da Notícia', helperText: 'Formato 4:3 · recomendado 1000×750px' };
    return IMAGE_EDITOR_CONFIG[key] || { aspect: 1, title: 'Imagem', helperText: '' };
  };

  const isLastStep = step === activeSteps.length - 1;
  const currentStep = activeSteps[step];
  stepIdRef.current = currentStep?.id || '';

  // Status real de cada etapa (true = preenchida, false = falta, null = sem critério / opcional).
  const SOCIAL_KEYS = ['whatsapp', 'instagram', 'telefone', 'email', 'site', 'tiktok', 'youtube', 'facebook', 'linkedin', 'twitter', 'spotify'];
  const stepFilled = (id: string): boolean | null => {
    switch (id) {
      case 'foto': return !!form.foto;
      case 'info': return !!(String(form.nome || '').trim() || String(form.nomeEmpresa || '').trim());
      case 'social': return SOCIAL_KEYS.some(k => String(form[k] || '').trim());
      case 'midia': return mediaItems.length > 0;
      case 'novidades': return atracoes.length + promocoes.length + noticias.length > 0;
      case 'depoimentos': return depoimentos.length > 0;
      default: return null;
    }
  };
  const trackedSteps = activeSteps.filter(s => stepFilled(s.id) !== null);
  const filledSteps = trackedSteps.filter(s => stepFilled(s.id)).length;
  const completePct = trackedSteps.length ? Math.round((filledSteps / trackedSteps.length) * 100) : 100;
  const nextStepLabel = activeSteps[step + 1]?.label;
  const NEXT_STEP_TEXT: Record<string, string> = {
    foto: 'Adicionar sua foto',
    info: 'Preencher nome e descrição',
    social: 'Adicionar contatos e redes',
    midia: 'Adicionar fotos ou vídeos',
    novidades: 'Criar um destaque',
    depoimentos: 'Adicionar uma avaliação',
  };
  const checklist = trackedSteps.map(st => ({ id: st.id, text: NEXT_STEP_TEXT[st.id] || st.label, done: !!stepFilled(st.id), index: activeSteps.findIndex(x => x.id === st.id) }));

  /* ─── STEP RENDERS ─── */
  const renderStep = () => {
    const sid = currentStep?.id;

    /* FOTO */
    if (sid === 'foto') return (
      <div className="space-y-5">
        {/* Avatar Upload */}
        <div>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-3">Foto de Perfil</p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => openImageEditor('foto')}
              className="relative group w-32 h-32 sm:w-36 sm:h-36 rounded-3xl bg-white/[0.03] border-2 border-dashed border-white/10 flex flex-col items-center justify-center overflow-hidden hover:border-neon-500/50 transition-all shrink-0"
            >
              {form.foto
                ? (<><img src={form.foto} className="w-full h-full object-cover" /><div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"><Camera className="h-6 w-6 text-white" /></div></>)
                : (<><Camera className="h-7 w-7 text-zinc-600 mb-1" /><span className="text-[10px] text-zinc-600">Adicionar</span></>)
              }
            </button>
            <div className="flex-1">
              <p className="text-sm font-bold text-white">{form.foto ? 'Foto adicionada ✓' : 'Sem foto'}</p>
              <p className="text-[11px] text-zinc-600 mt-1">Toque para adicionar ou alterar. Recomendamos quadrado, mínimo 400×400px.</p>
              {form.foto && (
                <button onClick={() => setField('foto', '')} className="mt-2 text-[11px] text-red-400 hover:text-red-300 transition-colors">
                  Remover foto
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Cover Upload */}
        <div>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-3">Foto de Capa</p>
          <button
            onClick={() => openImageEditor('capa')}
            className="relative group w-full aspect-[3/1] rounded-2xl bg-white/[0.03] border-2 border-dashed border-white/10 flex flex-col items-center justify-center overflow-hidden hover:border-neon-500/50 transition-all"
          >
            {form.capa
              ? (<><img src={form.capa} className="w-full h-full object-cover" /><div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"><Camera className="h-6 w-6 text-white" /></div></>)
              : (<><ImageIcon className="h-6 w-6 text-zinc-600 mb-1.5" /><span className="text-[11px] text-zinc-600">Adicionar Capa · 3:1 recomendado</span></>)
            }
          </button>
          {form.capa && <button onClick={() => setField('capa', '')} className="mt-1.5 text-[11px] text-red-400 hover:text-red-300 transition-colors">Remover capa</button>}
        </div>

        {/* Layout do topo + formato da foto */}
        <div>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-3">Layout do topo</p>
          <div className="grid grid-cols-3 gap-2">
            {HEADER_STYLES.map(opt => {
              const on = normHeaderStyle(form.__headerStyle) === opt.id;
              const needsFoto = opt.id === 'hero' && !form.foto;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setField('__headerStyle', opt.id)}
                  aria-pressed={on}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-2.5 text-center transition-all ${on ? 'border-neon-500/60 bg-neon-500/10' : 'border-white/10 bg-white/[0.03] hover:border-white/20'}`}
                >
                  <span className="relative block h-16 w-full overflow-hidden rounded-lg bg-white/[0.06]" aria-hidden>
                    {opt.id === 'cover' && (<><span className="absolute inset-x-0 top-0 h-6 bg-white/20" /><span className="absolute left-1/2 top-3 h-6 w-6 -translate-x-1/2 rounded-full border-2 border-zinc-900 bg-white/60" /></>)}
                    {opt.id === 'clean' && (<span className="absolute left-1/2 top-2 h-9 w-9 -translate-x-1/2 rounded-full bg-white/60" />)}
                    {opt.id === 'hero' && (<><span className="absolute inset-0 bg-white/30" /><span className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/70 to-transparent" /></>)}
                    <span className="absolute inset-x-3 bottom-1.5 h-1 rounded bg-white/40" />
                  </span>
                  <span className="text-[11px] font-bold leading-tight text-white">{opt.label}</span>
                  {needsFoto && <span className="text-[9px] leading-tight text-amber-400">precisa de foto</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-zinc-600">{HEADER_STYLES.find(o => o.id === normHeaderStyle(form.__headerStyle))?.desc}</p>
        </div>

        <div>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-3">Formato da foto</p>
          <div className="grid grid-cols-3 gap-2">
            {AVATAR_SHAPES.map(opt => {
              const on = normAvatarShape(form.__avatarShape) === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setField('__avatarShape', opt.id)}
                  aria-pressed={on}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition-all ${on ? 'border-neon-500/60 bg-neon-500/10' : 'border-white/10 bg-white/[0.03] hover:border-white/20'}`}
                >
                  <span
                    aria-hidden
                    className={`block bg-white/60 ${opt.id === 'portrait' ? 'h-14 w-11' : 'h-12 w-12'}`}
                    style={{ borderRadius: opt.id === 'circle' ? 9999 : opt.id === 'portrait' ? 10 : 14 }}
                  />
                  <span className="text-[11px] font-bold leading-tight text-white">{opt.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-zinc-600">{AVATAR_SHAPES.find(o => o.id === normAvatarShape(form.__avatarShape))?.desc}</p>
        </div>

        {/* Verified badge */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-white/[0.07] flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-zinc-300" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Emblema Verificado</p>
              <p className="text-[10px] text-zinc-600">Selo azul na foto de perfil</p>
            </div>
          </div>
          <Toggle value={verified} onChange={setVerified} />
        </div>
      </div>
    );

    /* INFO — agrupamento inteligente por categoria */
    if (sid === 'info') {
      const FIELD_GROUPS: Record<string, { title: string; hint: string; keys: string[]; accent: string }[]> = {
        PET: [
          { title: 'Identidade do pet', hint: 'Nome, raça e características básicas.', keys: ['nome', 'raca', 'idade', 'peso', 'sexo', 'cor', 'microchip'], accent: 'from-emerald-500/[0.1] to-emerald-500/[0.02] border-emerald-500/20' },
          { title: 'Tutor e contato', hint: 'Quem cuida e como falar com você.', keys: ['tutor', 'whatsappTutor', 'enderecoTutor', 'contatoAlternativo'], accent: 'from-neon-500/[0.1] to-white/[0.02] border-white/15' },
          { title: 'Saúde', hint: 'Vacinas, alergias e veterinário.', keys: ['veterinario', 'clinica', 'vacinas', 'alergias', 'medicamentos'], accent: 'from-red-500/[0.1] to-red-500/[0.02] border-red-500/20' },
          { title: 'Se perder', hint: 'Ajuda quem encontrar o pet a agir rápido.', keys: ['recompensa', 'valorRecompensa', 'ultimoLocalVisto', 'caracteristicasMarcantes', 'observacoes'], accent: 'from-orange-500/[0.1] to-orange-500/[0.02] border-orange-500/20' },
        ],
        TEA: [
          { title: 'Identificação', hint: 'Dados principais e comunicação.', keys: ['nome', 'grauSuporte', 'tipoTEA', 'cid', 'nivelComunicacao'], accent: 'from-neon-500/[0.1] to-white/[0.02] border-white/15' },
          { title: 'Responsáveis', hint: 'Contatos prioritários em qualquer situação.', keys: ['responsavel', 'telefoneResponsavel', 'contatoEmergencia', 'telefoneEmergencia'], accent: 'from-neon-500/[0.1] to-white/[0.02] border-white/15' },
          { title: 'Como ajudar', hint: 'Orientações práticas para quem está por perto.', keys: ['preferenciaComunicacao', 'comoAjudar', 'sensibilidades', 'gatilhos', 'estrategiasAcalmar', 'itemConforto', 'riscoFuga', 'localHabitual'], accent: 'from-neon-500/[0.1] to-white/[0.02] border-white/15' },
          { title: 'Saúde e terapias', hint: 'Acompanhamento clínico e medicamentos.', keys: ['comorbidades', 'medicamentos', 'terapias', 'medicoResponsavel', 'observacoes'], accent: 'from-red-500/[0.1] to-red-500/[0.02] border-red-500/20' },
        ],
        KIDS: [
          { title: 'Criança', hint: 'Identificação e escola.', keys: ['nome', 'escola'], accent: 'from-red-500/[0.1] to-red-500/[0.02] border-red-500/20' },
          { title: 'Responsáveis', hint: 'Quem acionar em emergência.', keys: ['responsavel1', 'telefoneResp1', 'responsavel2', 'telefoneResp2'], accent: 'from-neon-500/[0.1] to-white/[0.02] border-white/15' },
          { title: 'Saúde', hint: 'Alergias, sangue e plano.', keys: ['alergias', 'tipoSanguineo', 'medicoResponsavel', 'planoSaude', 'observacoes'], accent: 'from-red-500/[0.1] to-red-500/[0.02] border-red-500/20' },
        ],
      };
      const groups = FIELD_GROUPS[cat];
      // A chave Pix tem editor próprio (PixEditor), mais abaixo.
      const renderField = (f: (typeof fields)[number]) => f.key === 'chavePix' ? null : (
        <FormField key={f.key} label={f.label}>
          {f.type === 'textarea'
            ? <textarea value={form[f.key] || ''} onChange={e => setField(f.key, e.target.value)} placeholder={f.placeholder} className={textareaCls} rows={3} />
            : <input type={f.type || 'text'} value={form[f.key] || ''} onChange={e => setField(f.key, e.target.value)} placeholder={f.placeholder} className={inputCls} />
          }
        </FormField>
      );
      return (
      <div className="space-y-3">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#4DB5FF]/[0.12] to-[#4DB5FF]/[0.04] border border-[#4DB5FF]/25 shadow-sm shadow-neon-500/10">
          <p className="text-xs font-bold text-white mb-0.5">Informações · {catLabel}</p>
          <p className="text-[11px] text-zinc-400">
            {cat === 'PET' ? 'Organize os dados do pet em blocos claros — identidade, tutor, saúde e busca.'
              : cat === 'TEA' ? 'Preencha por prioridade: quem é, quem contatar e como ajudar.'
              : cat === 'KIDS' ? 'Dados da criança, responsáveis e saúde em seções separadas.'
              : 'Preencha os dados que aparecerão no perfil.'}
          </p>
        </div>
        {cat === 'BUSINESS' && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-500/[0.08] to-orange-500/[0.02] border border-orange-500/20 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-white mb-0.5">Ramo de atividade</p>
                <p className="text-[11px] text-zinc-400">
                  {segment
                    ? <>Seu perfil está adaptado para <strong className="text-zinc-200">{getSegmentDisplayName(segment, form.__segmentOutro) || segment.label}</strong>.</>
                    : 'Escolha o ramo do negócio para adaptar títulos, ordem e campos do perfil.'}
                </p>
              </div>
              {segment && (
                <button
                  type="button"
                  onClick={() => setSegmentOpen(o => !o)}
                  aria-expanded={segmentOpen}
                  className="shrink-0 min-h-[44px] px-3 rounded-xl border border-white/10 bg-white/[0.04] text-[11px] font-bold text-zinc-200 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CC8FF]"
                >
                  {segmentOpen ? 'Fechar' : 'Alterar'}
                </button>
              )}
            </div>
            {(segmentOpen || !segment) && (
              <SegmentPicker
                value={form.__segment}
                otherText={form.__segmentOutro}
                onChange={id => { setField('__segment', id); setSegmentOrderApplied(false); setSegmentOpen(id === 'outro'); }}
                onOtherTextChange={t => setField('__segmentOutro', t)}
              />
            )}
            {segment && segmentPreset.blockPriority.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setBlockOrder(prev => suggestBlockOrder(segment, prev)); setSegmentOrderApplied(true); }}
                  className="min-h-[44px] px-3 rounded-xl border border-orange-500/30 bg-orange-500/10 text-[11px] font-bold text-orange-200 hover:bg-orange-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CC8FF]"
                >
                  Aplicar ordem sugerida para o ramo
                </button>
                {segmentOrderApplied && (
                  <span role="status" className="text-[11px] text-emerald-300">Ordem aplicada. Ajuste em “Organizar” e salve.</span>
                )}
              </div>
            )}
          </div>
        )}

        {cat === 'BUSINESS' && segment && segmentPreset.fields.length > 0 && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/15 space-y-3">
            <div>
              <p className="text-xs font-bold text-white mb-0.5">{segmentPreset.detailsTitle}</p>
              <p className="text-[11px] text-zinc-500">Campos opcionais específicos de {getSegmentDisplayName(segment, form.__segmentOutro) || segment.label.toLowerCase()}. Aparecem no perfil só quando preenchidos.</p>
            </div>
            {segmentPreset.fields.map(f => (
              <FormField key={f.key} label={f.label}>
                {f.type === 'textarea'
                  ? <textarea value={form[f.key] || ''} onChange={e => setField(f.key, e.target.value)} placeholder={f.placeholder} className={textareaCls} rows={3} />
                  : <input value={form[f.key] || ''} onChange={e => setField(f.key, e.target.value)} placeholder={f.placeholder} className={inputCls} />}
              </FormField>
            ))}
          </div>
        )}

        {groups ? groups.map(g => {
          const groupFields = fields.filter(f => g.keys.includes(f.key));
          if (groupFields.length === 0) return null;
          return (
            <div key={g.title} className={`p-3.5 rounded-2xl bg-gradient-to-br border space-y-3 ${g.accent}`}>
              <div>
                <p className="text-xs font-bold text-white">{g.title}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{g.hint}</p>
              </div>
              {groupFields.map(renderField)}
            </div>
          );
        }) : cat === 'BUSINESS' ? (
          <>
            {/* O negócio é o título principal; o responsável e o cargo ficam em seção própria — nenhum substitui o outro. */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-neon-500/[0.1] to-white/[0.02] border border-white/15 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-white">Negócio</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Aparece como título principal do perfil.</p>
                </div>
                <span className="shrink-0 rounded-full bg-white/[0.07] border border-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-neon-300">Principal</span>
              </div>
              {fields.filter(f => ['nomeEmpresa', 'dataFundacao'].includes(f.key)).map(renderField)}
            </div>
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-neon-500/[0.1] to-white/[0.02] border border-white/15 space-y-3">
              <div>
                <p className="text-xs font-bold text-white">Responsável</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">Aparece logo abaixo do nome do negócio. Você pode ocultar em Organizar → Campos individuais.</p>
              </div>
              {fields.filter(f => ['nome', 'cargo'].includes(f.key)).map(renderField)}
            </div>
            {fields.filter(f => !['nomeEmpresa', 'dataFundacao', 'nome', 'cargo'].includes(f.key)).map(renderField)}
          </>
        ) : fields.map(renderField)}

        {fields.some(f => f.key === 'chavePix') && (
          <PixEditor
            value={form.chavePix || ''}
            onChange={v => setField('chavePix', v)}
            city={form.__pixCity || ''}
            onCityChange={v => setField('__pixCity', v)}
            receiverName={form.nomeEmpresa || form.nome || ''}
            qrImage={pixQrImage}
            onUploadQr={() => openImageEditor('__pixQr')}
            onRemoveQr={() => setPixQrImage('')}
          />
        )}

        {cat === 'BUSINESS' && (
          <WifiEditor
            ssid={wifiSsid} onSsid={setWifiSsid}
            password={wifiPassword} onPassword={setWifiPassword}
            security={wifiSecurity} onSecurity={setWifiSecurity}
            hidden={wifiHidden} onHidden={setWifiHidden}
            color={wifiColor} onColor={setWifiColor}
            qrImage={wifiQrImage}
            onUploadQr={() => openImageEditor('__wifiQr')}
            onRemoveQr={() => setWifiQrImage('')}
          />
        )}

        {cat === 'BUSINESS' && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-500/[0.07] to-orange-500/[0.02] border border-orange-500/15 shadow-sm shadow-orange-500/5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-500/15 flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4 text-orange-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-white mb-0.5">Horário de Funcionamento</p>
                <p className="text-[11px] text-zinc-500">O perfil mostra automaticamente "Aberto agora" ou "Fechado agora" com base nesses horários.</p>
              </div>
            </div>

            {/* Sempre aberto */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/8 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-white">Sempre Aberto</p>
                <p className="text-[10px] text-zinc-600">Atendimento 24h, todos os dias. Ignora os horários abaixo.</p>
              </div>
              <Toggle value={horariosAlwaysOpen} onChange={setHorariosAlwaysOpen} />
            </div>

            {/* Modo de exibição: tabela completa ou apenas descrição */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/8 space-y-2">
              <p className="text-xs font-bold text-white">Como exibir no perfil</p>
              <div className="flex gap-0.5 bg-white/5 p-0.5 rounded-lg border border-white/5 w-fit">
                <button
                  onClick={() => setHorariosDisplayMode('tabela')}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-bold transition-all ${horariosDisplayMode === 'tabela' ? 'bg-orange-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  Tabela completa
                </button>
                <button
                  onClick={() => setHorariosDisplayMode('descricao')}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-bold transition-all ${horariosDisplayMode === 'descricao' ? 'bg-orange-500 text-black' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  Somente descrição
                </button>
              </div>
              {(horariosDisplayMode === 'descricao' || horariosAlwaysOpen) && (
                <textarea
                  className={textareaCls}
                  value={horariosDescricao}
                  onChange={e => setHorariosDescricao(e.target.value)}
                  placeholder={horariosAlwaysOpen ? 'Ex.: Atendimento 24 horas, todos os dias da semana.' : 'Ex.: Segunda a sexta, das 9h às 18h. Sábados, das 9h às 13h.'}
                />
              )}
            </div>

            {horariosDisplayMode === 'tabela' && !horariosAlwaysOpen && (
            <div className="space-y-1.5">
              {businessHours.map(h => (
                <div key={h.day} className="flex items-center gap-2 py-1.5">
                  <span className="text-[11px] font-bold text-zinc-400 w-16 shrink-0">{DAY_LABELS[h.day].slice(0, 3)}</span>
                  <button
                    onClick={() => updateBusinessHour(h.day, { closed: !h.closed })}
                    className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg shrink-0 transition-colors ${h.closed ? 'bg-red-500/15 text-red-400' : 'bg-emerald-500/15 text-emerald-400'}`}
                  >
                    {h.closed ? 'Fechado' : 'Aberto'}
                  </button>
                  {!h.closed && (
                    <>
                      <input
                        type="time"
                        value={h.open}
                        onChange={e => updateBusinessHour(h.day, { open: e.target.value })}
                        className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-[11px] focus:outline-none focus:border-orange-500/40"
                      />
                      <span className="text-zinc-600 text-[11px]">–</span>
                      <input
                        type="time"
                        value={h.close}
                        onChange={e => updateBusinessHour(h.day, { close: e.target.value })}
                        className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-[11px] focus:outline-none focus:border-orange-500/40"
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
            )}
          </div>
        )}

        {cat === 'BUSINESS' && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/[0.07] to-emerald-500/[0.02] border border-emerald-500/15 shadow-sm shadow-emerald-500/5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                <CreditCard className="h-4 w-4 text-emerald-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-white mb-0.5">Formas de Pagamento Aceitas</p>
                <p className="text-[11px] text-zinc-500">Selecione as opções que seu negócio aceita.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_METHOD_OPTIONS.map(m => {
                const active = paymentMethods.includes(m.id);
                return (
                  <button
                    key={m.id}
                    onClick={() => togglePaymentMethod(m.id)}
                    className={`text-[11px] font-bold px-3 py-2 rounded-xl border transition-all active:scale-95 ${active ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-white/[0.03] border-white/10 text-zinc-500'}`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {cat === 'BUSINESS' && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-red-500/[0.07] to-red-500/[0.02] border border-red-500/15 shadow-sm shadow-red-500/5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-red-500/15 flex items-center justify-center shrink-0">
                <ShoppingBag className="h-4 w-4 text-red-400" />
              </div>
              <div>
                <p className="text-xs font-bold text-white mb-0.5">Catálogo Profissional</p>
                <p className="text-[11px] text-zinc-500">Cardápio ou vitrine com fotos, preços e pedido pelo WhatsApp (usa o WhatsApp comercial do perfil).</p>
              </div>
            </div>
            <FormField label="Título da seção" hint='Nome que aparece acima dos itens no seu perfil. Deixe vazio para usar "Cardápio".'>
              <input
                type="text"
                maxLength={30}
                value={form.__catalogoTitulo ?? ''}
                onChange={e => setField('__catalogoTitulo', e.target.value)}
                placeholder="Cardápio"
                className={inputCls}
              />
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {['Cardápio', 'Catálogo', 'Produtos', 'Serviços', 'Vitrine', 'Menu'].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setField('__catalogoTitulo', n)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${(form.__catalogoTitulo || 'Cardápio') === n ? 'border-neon-500 bg-white/[0.07] text-white' : 'border-white/10 text-zinc-500 hover:text-white hover:border-white/25'}`}
                  >{n}</button>
                ))}
              </div>
            </FormField>
            <FormField label="Texto do botão do link do catálogo" hint={`Aparece no botão do campo "${segmentPreset.catalogFieldLabel}". Vazio = "${segmentPreset.catalogTitle}".`}>
              <input
                type="text"
                maxLength={40}
                value={form.__catalogoBotao ?? ''}
                onChange={e => setField('__catalogoBotao', e.target.value)}
                placeholder={segmentPreset.catalogTitle}
                className={inputCls}
              />
            </FormField>
            <CatalogoProEditor
              items={catalogoPro}
              onChange={setCatalogoPro}
              config={catalogCfg}
              onConfigChange={c => setField('__catalogoConfig', c)}
              onPickImage={id => openImageEditor(`__catalogoImg__${id}`)}
              onPickExtraImage={id => openImageEditor(`__catalogoFoto__${id}`)}
            />
          </div>
        )}

        {(cat === 'BUSINESS' || cat === 'PERSONAL') && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/15 shadow-sm shadow-neon-500/5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/[0.07] flex items-center justify-center shrink-0">
                <CalendarCheck className="h-4 w-4 text-zinc-300" />
              </div>
              <div>
                <p className="text-xs font-bold text-white mb-0.5">Agendamento Inteligente</p>
                <p className="text-[11px] text-zinc-500">Para qualquer atendimento: escolha a categoria, personalize os textos e o cliente marca o horário e confirma pelo WhatsApp.</p>
              </div>
            </div>
            <AgendamentoProEditor
              config={agenda}
              onChange={c => setField('__agendamento', c)}
              segmentId={form.__segment}
              perfilWhatsapp={pickWhatsapp(form.whatsapp, form.telefone, vcardTelefone, vcardTelefone2)}
            />
          </div>
        )}
      </div>
    );
    }

    /* VISUAL */
    if (sid === 'visual') return (
      <div className="space-y-3">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-red-500/[0.07] to-red-500/[0.02] border border-red-500/15 shadow-sm shadow-red-500/5">
          <p className="text-xs font-bold text-white mb-0.5">🎨 Aparência</p>
          <p className="text-[11px] text-zinc-500">Toque em cada seção para abrir e personalizar. Fica mais compacto e fácil de navegar.</p>
        </div>

        {/* Identidade & Paleta — tema inteligente */}
        <CollapsibleSection
          title="Identidade & Paleta"
          subtitle="Cores da marca + estilo: o resto se ajusta sozinho"
          defaultOpen
          preview={
            <div className="flex -space-x-1.5">
              <div className="w-6 h-6 rounded-full border-2 border-[#141416]" style={{ backgroundColor: primaryColor }} />
              <div className="w-6 h-6 rounded-full border-2 border-[#141416]" style={{ backgroundColor: secondaryColor }} />
            </div>
          }
        >
          <PaletteStudio
            logoUrl={form.foto || ''}
            primary={primaryColor}
            secondary={secondaryColor}
            mode={resolved.mode}
            fallbackMode={studioLight ? 'light' : 'dark'}
            brand={logoColors}
            onChange={applyIdentity}
          />

          {/* Estado + ajustes avançados */}
          <div className={`mt-4 flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-[11.5px] ${manualOverrides ? 'bg-orange-500/10 text-orange-300' : 'bg-white/[0.03] text-zinc-400'}`}>
            <span>{manualOverrides ? `${manualOverrides} ajuste(s) manual(is) de cor ativo(s).` : 'Nenhum ajuste manual: tudo automático e combinando.'}</span>
            {manualOverrides > 0 && (
              <button type="button" onClick={resetToAuto} className="shrink-0 rounded-lg bg-orange-500/20 px-2.5 py-1 font-bold text-orange-200 hover:bg-orange-500/30">Voltar ao automático</button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowAdvancedColors(v => !v)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-left text-[11.5px] font-bold text-zinc-300 hover:border-white/25"
          >
            {showAdvancedColors ? '▲ Ocultar ajustes avançados de cor' : '▼ Ajustes avançados de cor (textos, botões e apps)'}
          </button>
        </CollapsibleSection>

        {/* Tema do card */}
        <CollapsibleSection
          title="Tema do Card"
          subtitle={CARD_THEMES.find(t => t.id === cardTheme)?.label || 'Vidro'}
        >
          <div className="grid grid-cols-2 gap-2">
            {CARD_THEMES.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCardTheme(t.id)}
                className={`p-2.5 rounded-2xl border-2 text-left transition-all ${cardTheme === t.id ? 'border-neon-500 bg-white/[0.07]' : 'border-white/8 bg-white/[0.02] hover:border-white/20'}`}
              >
                <div
                  className="h-10 w-full rounded-xl mb-2"
                  style={{
                    ...getCardThemeStyle(t.id, { primary: primaryColor || '#4DB5FF', secondary: secondaryColor || '#4DB5FF', light: false }),
                    ...(t.id === 'glass' ? { background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' } : {}),
                    ...(t.id === 'minimal' ? { background: 'transparent' } : {}),
                    ...(t.id === 'outline' ? { background: 'transparent' } : {}),
                    ...(t.id === 'frosted' ? { background: 'rgba(255,255,255,0.14)' } : {}),
                  }}
                />
                <p className="text-xs font-bold text-white">{t.label}</p>
                <p className="text-[10px] text-zinc-500 mt-0.5 leading-snug">{t.desc}</p>
              </button>
            ))}
          </div>
          <p className="text-[10px] text-zinc-600 mt-2">Muda o material do card do seu perfil (moldura, brilho e botões). As cores vêm da sua paleta.</p>
        </CollapsibleSection>

        {/* Fonte */}
        <CollapsibleSection
          title="Fonte do Perfil"
          subtitle={getFontOption(fontFamily).label}
          preview={<span className="text-sm font-bold text-white" style={{ fontFamily: getFontOption(fontFamily).family }}>Aa</span>}
        >
          <div className="grid grid-cols-2 gap-2">
            {FONT_OPTIONS.map(f => (
              <button
                key={f.id}
                onClick={() => setFontFamily(f.id)}
                className={`p-3 rounded-2xl border-2 text-left transition-all ${fontFamily === f.id ? 'border-neon-500 bg-white/[0.07]' : 'border-white/8 bg-white/[0.02] hover:border-white/20'}`}
                style={{ fontFamily: f.family }}
              >
                <p className="text-base font-bold text-white leading-none">Aa</p>
                <p className="text-[10px] text-zinc-500 mt-1.5 truncate">{f.label}</p>
              </button>
            ))}
          </div>
          <p className="text-[10px] text-zinc-600 mt-2">Aplicada em tempo real ao nome, textos e botões do perfil.</p>
        </CollapsibleSection>

        {/* Custom Background */}
        <CollapsibleSection
          title="Fundo"
          defaultOpen
          subtitle={hasImageBg ? 'Imagem' : wallpaper ? 'Cor ou degradê personalizado' : resolved.auto ? 'Automático (da sua marca)' : 'Automático (padrão da categoria)'}
          preview={
            wallpaper
              ? (wallpaper.startsWith('http') || wallpaper.startsWith('data:')
                  ? <div className="w-7 h-7 rounded-full border border-white/20 bg-cover bg-center" style={{ backgroundImage: `url(${wallpaper})` }} />
                  : <div className={`w-7 h-7 rounded-full border border-white/20 ${isCssBackground(wallpaper) ? '' : wallpaper}`} style={isCssBackground(wallpaper) ? { background: sanitizeCssBackground(wallpaper) || undefined } : undefined} />)
              : <div className="w-7 h-7 rounded-full border border-white/20 bg-zinc-800" />
          }
        >
          {wallpaper && (
            <button type="button" onClick={() => changeWallpaper('')} className="mb-3 text-[11px] font-bold text-neon-400 hover:text-neon-300">↺ Usar o fundo automático</button>
          )}
          <div className="flex gap-1 bg-white/[0.03] p-1 rounded-xl mb-3 border border-white/5">
            {(['gradient', 'solid', 'custom', 'imagem'] as const).map(t => (
              <button
                key={t}
                onClick={() => setWallpaperTab(t)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${wallpaperTab === t ? 'bg-white/10 text-white' : 'text-zinc-600 hover:text-zinc-400'}`}
              >
                {t === 'gradient' ? 'Gradientes' : t === 'solid' ? 'Cores' : t === 'custom' ? 'Personalizar' : 'Imagem'}
              </button>
            ))}
          </div>

          {wallpaperTab === 'custom' ? (
            <BackgroundStudio value={wallpaper || resolved.wallpaper} onChange={changeWallpaper} suggestions={brandColors} />
          ) : wallpaperTab === 'imagem' ? (
            <div>
              <button
                onClick={() => openImageEditor('__wallpaperImage')}
                className="relative group w-full h-32 rounded-2xl bg-white/[0.03] border-2 border-dashed border-white/10 flex flex-col items-center justify-center overflow-hidden hover:border-neon-500/50 transition-all"
              >
                {wallpaper && (wallpaper.startsWith('http') || wallpaper.startsWith('data:'))
                  ? (<><img src={wallpaper} className="w-full h-full object-cover" /><div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"><Camera className="h-6 w-6 text-white" /></div></>)
                  : (<><ImageIcon className="h-6 w-6 text-zinc-600 mb-1.5" /><span className="text-[11px] text-zinc-600">Enviar imagem de fundo · Retrato 9:16 recomendado</span></>)
                }
              </button>
              {wallpaper && (wallpaper.startsWith('http') || wallpaper.startsWith('data:')) && (
                <button onClick={() => changeWallpaper('')} className="mt-1.5 text-[11px] text-red-400 hover:text-red-300 transition-colors">Remover imagem de fundo</button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-1.5">
              <button
                onClick={() => changeWallpaper('')}
                className={`aspect-square rounded-xl flex items-center justify-center bg-zinc-900 border-2 transition-all ${!wallpaper ? 'border-neon-500' : 'border-white/5 hover:border-white/15'}`}
              >
                <span className="text-[8px] text-zinc-500 font-bold">Auto</span>
              </button>
              {(wallpaperTab === 'gradient' ? GRADIENTS : [...SOLID_COLORS, ...EXTRA_SOLID_HEX]).map(w => (
                <button
                  key={w.id}
                  onClick={() => changeWallpaper(w.value)}
                  className={`aspect-square rounded-xl overflow-hidden border-2 relative transition-all ${wallpaper === w.value ? 'border-neon-500 scale-[1.05]' : 'border-white/5 hover:border-white/15'}`}
                >
                  <div className={`absolute inset-0 ${isCssBackground(w.value) ? '' : w.value}`} style={isCssBackground(w.value) ? { background: w.value } : undefined} />
                  {wallpaper === w.value && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Check className="h-3.5 w-3.5 text-white drop-shadow" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </CollapsibleSection>

        {/* Colors */}
        {showAdvancedColors && (
        <CollapsibleSection
          title="Cores & Textos"
          subtitle="Avançado: nome, bio, textos e títulos"
          preview={
            <div className="flex -space-x-1.5">
              <div className="w-6 h-6 rounded-full border-2 border-[#141416]" style={{ backgroundColor: primaryColor }} />
              <div className="w-6 h-6 rounded-full border-2 border-[#141416]" style={{ backgroundColor: secondaryColor }} />
            </div>
          }
        >
          <div className="space-y-5 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
            <p className="text-xs font-bold text-white -mb-1">🎨 Cores do Texto</p>
            <ColorField label="Cor do Nome" against={bgAgainst} autoPreview={autoTextHex} suggestions={brandColors} value={nameColor} onChange={setNameColor} hint="Aplica-se ao nome / nome da empresa exibido no topo do perfil." />
            <ColorField label="Cor da Bio" against={bgAgainst} autoPreview={autoTextHex} suggestions={brandColors} value={bioColor} onChange={setBioColor} hint="Aplica-se à bio curta e à descrição abaixo do nome." />
            <ColorField label="Cor do Texto Principal" against={bgAgainst} autoPreview={autoTextHex} suggestions={brandColors} value={mainTextColor} onChange={setMainTextColor} hint="Aplica-se aos textos de contato, mais informações e depoimentos." />
            <ColorField label="Cor dos Títulos de Seção" against={bgAgainst} autoPreview={autoTextHex} suggestions={brandColors} value={labelColor} onChange={setLabelColor} hint='Aplica-se apenas aos títulos das seções (ex.: "Telefone", "Redes & Contato", "Mais Informações"), separado da cor dos valores preenchidos.' />
          </div>
        </CollapsibleSection>
        )}

        {/* Opacity & Blur */}
        <CollapsibleSection
          title="Opacidade & Desfoque"
          subtitle={`Cartões ${opacity}% · Desfoque ${blurAmount}px`}
        >
          <div className="grid grid-cols-1 gap-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Opacidade do Fundo dos Cartões</p>
                <span className="text-[11px] text-zinc-400 font-mono">{opacity}%</span>
              </div>
              <input type="range" min={10} max={100} value={opacity} onChange={e => setOpacity(Number(e.target.value))} className="w-full accent-neon-500" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Desfoque do Fundo</p>
                <span className="text-[11px] text-zinc-400 font-mono">{blurAmount}px</span>
              </div>
              <input type="range" min={0} max={40} value={blurAmount} onChange={e => setBlurAmount(Number(e.target.value))} className="w-full accent-neon-500" />
            </div>
          </div>
        </CollapsibleSection>

        {/* Button style */}
        <CollapsibleSection
          title="Botões & Apps"
          subtitle={BUTTON_STYLES.find(b => b.id === buttonStyle)?.label || 'Estilo dos botões'}
          preview={<div className={`w-9 h-5 border-2 border-white/20 ${buttonStyle}`} style={{ backgroundColor: buttonColor || primaryColor }} />}
        >
          <div>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Estilo dos Botões</p>
            <div className="grid grid-cols-4 gap-2">
              {BUTTON_STYLES.map(b => (
                <button
                  key={b.id}
                  onClick={() => setButtonStyle(b.id)}
                  className={`p-2.5 border-2 transition-all ${b.id} ${buttonStyle === b.id ? 'border-neon-500 bg-white/[0.07]' : 'border-white/5 bg-white/[0.02] hover:border-white/10'}`}
                >
                  <div className={`h-3 w-full bg-white/20 ${b.id} mb-1`} />
                  <p className="text-[8px] text-zinc-500 font-bold">{b.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-5 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
            <p className="text-xs font-bold text-white -mb-1">🔘 Cores dos Botões &amp; Apps</p>
            <ColorField label="Cor dos Botões" value={buttonColor} onChange={setButtonColor} autoLabel="Automática (combina com o tema)" against={bgAgainst} minContrast={3} autoPreview={resolved.theme?.buttonColor || primaryColor} suggestions={brandColors} hint="Aplica-se aos botões de ação (salvar contato, catálogo, avaliações etc). Se não escolher, usa a Cor Principal." />
            <ColorField label="Cor dos Apps" value={appsColor} onChange={setAppsColor} suggestions={brandColors} hint="Aplica-se aos ícones de redes sociais (grade de aplicativos) do perfil." />
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <span className="text-[11px] leading-snug text-zinc-400">Texto do botão: automático, sempre legível sobre a cor escolhida.</span>
              <span className="shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-bold" style={{ backgroundColor: buttonBaseHex, color: readableText(buttonBaseHex) }}>Salvar contato</span>
            </div>
          </div>
        </CollapsibleSection>

        {/* Border radius + Link style */}
        <CollapsibleSection
          title="Arredondamento & Layout dos Links"
          subtitle={`${borderRadius}px · ${linkStyle === 'grid' ? 'Grade' : 'Lista'}`}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Arredondamento</p>
              <span className="text-[11px] text-zinc-400 font-mono">{borderRadius}px</span>
            </div>
            <input type="range" min={0} max={40} value={borderRadius} onChange={e => setBorderRadius(Number(e.target.value))} className="w-full accent-neon-500" />
          </div>

          <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-white">Layout dos Links</p>
              <p className="text-[10px] text-zinc-600">Grade ou listagem vertical</p>
            </div>
            <div className="flex gap-0.5 bg-white/5 p-0.5 rounded-lg border border-white/5">
              <button onClick={() => setLinkStyle('grid')} className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all ${linkStyle === 'grid' ? 'bg-neon-600 text-white' : 'text-zinc-600 hover:text-zinc-400'}`}>Grade</button>
              <button onClick={() => setLinkStyle('list')} className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all ${linkStyle === 'list' ? 'bg-neon-600 text-white' : 'text-zinc-600 hover:text-zinc-400'}`}>Lista</button>
            </div>
          </div>
        </CollapsibleSection>

        {/* Salvar Contato (vCard) */}
        <CollapsibleSection
          title="Botão Salvar Contato"
          subtitle={vcardNome || vcardTelefone ? 'Personalizado' : 'Usando dados padrão do perfil'}
        >
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/15 shadow-sm shadow-neon-500/5">
            <p className="text-xs font-bold text-white mb-0.5">📇 Dados do Cartão de Contato</p>
            <p className="text-[11px] text-zinc-500">
              Preencha aqui o que deve ir no arquivo .vcf gerado quando o visitante toca em "Salvar Contato".
              Campos deixados em branco usam automaticamente os dados já preenchidos no perfil (nome, telefone, e-mail etc).
            </p>
          </div>
          <FormField label="Nome completo">
            <input className={inputCls} value={vcardNome} onChange={e => setVcardNome(e.target.value)} placeholder={form.nome || form.nomeEmpresa || 'Nome que aparecerá no contato salvo'} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Empresa">
              <input className={inputCls} value={vcardEmpresa} onChange={e => setVcardEmpresa(e.target.value)} placeholder="Nome da empresa" />
            </FormField>
            <FormField label="Cargo">
              <input className={inputCls} value={vcardCargo} onChange={e => setVcardCargo(e.target.value)} placeholder="Cargo / função" />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Telefone principal">
              <input className={inputCls} value={vcardTelefone} onChange={e => setVcardTelefone(e.target.value)} placeholder="(11) 99999-9999" />
            </FormField>
            <FormField label="Telefone secundário">
              <input className={inputCls} value={vcardTelefone2} onChange={e => setVcardTelefone2(e.target.value)} placeholder="Opcional" />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="E-mail">
              <input type="email" className={inputCls} value={vcardEmail} onChange={e => setVcardEmail(e.target.value)} placeholder="contato@email.com" />
            </FormField>
            <FormField label="Site">
              <input className={inputCls} value={vcardSite} onChange={e => setVcardSite(e.target.value)} placeholder="https://" />
            </FormField>
          </div>
          <FormField label="Endereço">
            <input className={inputCls} value={vcardEndereco} onChange={e => setVcardEndereco(e.target.value)} placeholder="Endereço completo (opcional)" />
          </FormField>
          <FormField label="Observações">
            <textarea className={textareaCls} value={vcardObservacoes} onChange={e => setVcardObservacoes(e.target.value)} placeholder="Nota extra salva junto ao contato (opcional)" />
          </FormField>
        </CollapsibleSection>
      </div>
    );
    if (sid === 'social') return (
      <div className="space-y-3">
        <IconStudioPanel
          studio={studio}
          onChange={setStudio}
          linkStyle={linkStyle}
          onLinkStyleChange={setLinkStyle}
          filledKeys={filledSocialKeys}
          labels={socialLabels}
          primary={primaryColor}
          secondary={secondaryColor}
          light={studioLight}
        />

        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/[0.07] to-emerald-500/[0.02] border border-emerald-500/15 shadow-sm shadow-emerald-500/5">
          <p className="text-xs font-bold text-white mb-0.5">⚡ Contato rápido</p>
          <p className="text-[11px] text-zinc-500">Ligar, e-mail, SMS, blog, loja, agenda… vira um ícone — o visitante toca e pronto, sem ver o link.</p>
        </div>
        {EXTRA_NETWORKS.map(n => (
          <SocialRow
            key={n.id}
            id={n.id}
            label={n.label}
            placeholder={n.placeholder}
            value={form[n.id] || ''}
            onValue={v => setField(n.id, v)}
            look={studio.redes[n.id]}
            onLook={patch => setNetLook(n.id, patch)}
            studio={studio}
            primary={primaryColor}
            secondary={secondaryColor}
            light={studioLight}
            inputCls={inputCls}
          />
        ))}

        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/15 shadow-sm shadow-neon-500/5">
          <p className="text-xs font-bold text-white mb-0.5">🔗 Redes Sociais</p>
          <p className="text-[11px] text-zinc-500">Cole o link ou @ de cada rede. Toque em <span className="text-zinc-300">⚙</span> para trocar ícone, cor, fundo, estilo e nome.</p>
        </div>
        {SOCIAL_NETWORKS.filter(n => !EXTRA_BY_ID[n.id]).map(s => (
          <SocialRow
            key={s.id}
            id={s.id}
            label={s.label}
            placeholder={`Link ou @ do ${s.label}`}
            value={form[s.id] || ''}
            onValue={v => setField(s.id, v)}
            look={studio.redes[s.id]}
            onLook={patch => setNetLook(s.id, patch)}
            studio={studio}
            primary={primaryColor}
            secondary={secondaryColor}
            light={studioLight}
            inputCls={inputCls}
          />
        ))}
        {FREE_LINK_CATEGORIES.includes(cat) && (
          <div className="pt-2 space-y-3">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/15">
              <p className="text-xs font-bold text-white mb-0.5">✨ Links livres</p>
              <p className="text-[11px] text-zinc-500">
                Adicione quantos links quiser (até {MAX_FREE_LINKS}): agenda, portfólio, loja, cardápio, grupo, PDF, e-mail… Escolha o título, o ícone (toque nele para personalizar cor, fundo e estilo) e, se quiser, destaque como botão cheio.
              </p>
            </div>

            {linksLivres.map((l, i) => {
              const open = openLinkId === l.id;
              return (
                <div key={l.id} className="p-3 rounded-2xl bg-white/[0.03] border border-white/8 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setOpenLinkId(open ? null : l.id)}
                      aria-expanded={open}
                      aria-label="Personalizar ícone do link"
                      className={`shrink-0 rounded-xl border p-1.5 transition-all ${open ? 'border-neon-500/60' : 'border-white/10 hover:border-white/25'}`}
                      style={{ background: studioLight ? '#f4f4f5' : '#0b0b0f' }}
                    >
                      <StudioTile look={resolveLook(studio, l.look)} primary={primaryColor} secondary={secondaryColor} light={studioLight} size="sm" boxPx={38} iconPx={19} legacyEmoji={l.icone} />
                    </button>
                    <input
                      type="text"
                      value={l.titulo}
                      onChange={e => updateFreeLink(l.id, { titulo: e.target.value })}
                      placeholder="Título (ex.: Agende uma conversa)"
                      maxLength={60}
                      className={inputCls}
                    />
                  </div>
                  <input
                    type="text"
                    inputMode="url"
                    value={l.url}
                    onChange={e => updateFreeLink(l.id, { url: e.target.value })}
                    placeholder="https://… ou e-mail ou telefone"
                    className={inputCls}
                  />
                  {open && (
                    <IconLookEditor
                      look={l.look || {}}
                      onChange={patch => updateFreeLink(l.id, { look: { ...(l.look || {}), ...patch } })}
                      onReset={() => updateFreeLink(l.id, { look: undefined, icone: '' })}
                      studio={studio}
                      primary={primaryColor}
                      secondary={secondaryColor}
                      light={studioLight}
                      showButton={!!l.destaque}
                      legacyEmoji={l.icone}
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => updateFreeLink(l.id, { destaque: !l.destaque })}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${l.destaque ? 'bg-neon-600 border-neon-500 text-white' : 'border-white/10 text-zinc-400 hover:text-white'}`}
                    >
                      {l.destaque ? '★ Botão em destaque' : '☆ Destacar'}
                    </button>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveFreeLink(l.id, -1)} disabled={i === 0} aria-label="Subir" className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                      <button type="button" onClick={() => moveFreeLink(l.id, 1)} disabled={i === linksLivres.length - 1} aria-label="Descer" className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                      <button type="button" onClick={() => removeFreeLink(l.id)} aria-label="Remover link" className="p-2 rounded-lg text-red-400 hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={addFreeLink}
              disabled={linksLivres.length >= MAX_FREE_LINKS}
              className="w-full py-3.5 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] text-sm font-bold text-zinc-500 hover:text-white transition-all flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" /> Adicionar link
            </button>
          </div>
        )}

        {cat === 'PET' && (
          <FormField label="WhatsApp Tutor">
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2">
                <BrandIcon name="whatsapp" className="h-4 w-4" />
              </div>
              <input
                type="text"
                value={form.whatsappTutor || ''}
                onChange={e => setField('whatsappTutor', e.target.value)}
                placeholder="5511999999999"
                className={`${inputCls} pl-9`}
              />
            </div>
          </FormField>
        )}

        {cat === 'BUSINESS' && (
          <div className="pt-2">
            <div className="p-3.5 rounded-2xl mb-3" style={{ background: 'linear-gradient(135deg, rgba(251,188,5,0.12), rgba(234,67,53,0.12))', border: '1px solid rgba(251,188,5,0.25)' }}>
              <p className="text-xs font-bold text-white mb-0.5">⭐ Avaliação Google</p>
              <p className="text-[11px] text-zinc-500">Cole o link direto do formulário de avaliação do Google (Google Meu Negócio). Aparece como um botão de destaque no perfil.</p>
            </div>
            <FormField label="Link de Avaliação Google">
              <input
                type="text"
                value={form.googleReview || ''}
                onChange={e => setField('googleReview', e.target.value)}
                placeholder="https://g.page/r/SEU-CODIGO/review"
                className={inputCls}
              />
            </FormField>
          </div>
        )}
      </div>
    );

    /* MIDIA */
    if (sid === 'midia') return (
      <div className="space-y-4">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-orange-500/[0.07] to-orange-500/[0.02] border border-orange-500/15 shadow-sm shadow-orange-500/5">
          <p className="text-xs font-bold text-white mb-0.5">🖼 Galeria de Mídia</p>
          <p className="text-[11px] text-zinc-500">
            {cat === 'BUSINESS'
              ? 'Fotos e vídeos dos seus produtos/ambiente. Este slide fica parado: o cliente desliza com o dedo. Você pode descrever cada item.'
              : 'Slide principal de fotos e vídeos. Fica parado: o cliente desliza com o dedo.'}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => openImageEditor('__galeria')}
            className="p-4 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] flex flex-col items-center gap-2 transition-all active:scale-95"
          >
            <ImageIcon className="h-6 w-6 text-zinc-600" />
            <span className="text-xs text-zinc-500 font-bold">+ Foto</span>
          </button>
          <button
            onClick={() => setVideoSheet('main')}
            className="p-4 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] flex flex-col items-center gap-2 transition-all active:scale-95"
          >
            <Film className="h-6 w-6 text-zinc-600" />
            <span className="text-xs text-zinc-500 font-bold">+ Vídeo</span>
          </button>
        </div>
        {mediaItems.length === 0 && (
          <div className="text-center py-8 text-zinc-700">
            <ImageIcon className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-xs">Nenhuma mídia adicionada</p>
          </div>
        )}
        <MediaListEditor
          items={mediaItems}
          onChange={setMediaItems}
          captionPlaceholder={cat === 'BUSINESS' ? 'Descrição do produto/serviço (opcional)' : 'Legenda (opcional)'}
        />

        {/* Galeria grande, em bloco separado */}
        <div className="pt-5 mt-2 border-t border-white/5 space-y-4">
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/15">
            <p className="text-xs font-bold text-white mb-0.5">🎞 Galeria em Destaque</p>
            <p className="text-[11px] text-zinc-500">Cartões grandes (retrato 4:5) em um bloco só dela, com fotos e vídeos. Em Organizar você escolhe onde ela aparece.</p>
          </div>
          <FormField label="Título do bloco" hint="Deixe vazio para usar “Galeria”.">
            <input value={vitrineTitulo} onChange={e => setVitrineTitulo(e.target.value)} maxLength={40} placeholder="Galeria" className={inputCls} />
          </FormField>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => openImageEditor('__vitrine')}
              className="p-4 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] flex flex-col items-center gap-2 transition-all active:scale-95"
            >
              <ImageIcon className="h-6 w-6 text-zinc-600" />
              <span className="text-xs text-zinc-500 font-bold">+ Foto</span>
            </button>
            <button
              onClick={() => setVideoSheet('vitrine')}
              className="p-4 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] flex flex-col items-center gap-2 transition-all active:scale-95"
            >
              <Film className="h-6 w-6 text-zinc-600" />
              <span className="text-xs text-zinc-500 font-bold">+ Vídeo</span>
            </button>
          </div>
          <MediaListEditor
            items={mediaVitrine}
            onChange={setMediaVitrine}
            captionPlaceholder="Legenda (opcional)"
            thumbAspect="aspect-[4/5]"
          />
        </div>

        {cat === 'BUSINESS' && (
          <div className="pt-5 mt-2 border-t border-white/5 space-y-4">
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/15 shadow-sm shadow-neon-500/5">
              <p className="text-xs font-bold text-white mb-0.5">🏢 Galeria — Sobre a Empresa</p>
              <p className="text-[11px] text-zinc-500">Fotos extras (ambiente, equipe, bastidores) exibidas em grade dentro do bloco "Sobre a Empresa", no perfil público.</p>
            </div>
            <button
              onClick={() => openImageEditor('__galeria2')}
              className="w-full p-4 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <ImageIcon className="h-5 w-5 text-zinc-600" />
              <span className="text-xs text-zinc-500 font-bold">+ Adicionar Foto</span>
            </button>
            {mediaItems2.length > 0 && (
              <div className="space-y-3">
                {mediaItems2.map(m => (
                  <div key={m.id} className="flex gap-3 p-2.5 rounded-2xl bg-white/[0.02] border border-white/5">
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-zinc-900 shrink-0 group">
                      <img src={m.url} className="w-full h-full object-cover" />
                      <button
                        onClick={() => setMediaItems2(prev => prev.filter(x => x.id !== m.id))}
                        aria-label="Remover foto"
                        className="absolute top-1 right-1 h-6 w-6 bg-black/70 rounded-full flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity hover:bg-red-500/80 active:scale-90"
                      >
                        <X className="h-3.5 w-3.5 text-white" />
                      </button>
                    </div>
                    <input
                      value={m.caption || ''}
                      onChange={e => setMediaItems2(prev => prev.map(x => x.id === m.id ? { ...x, caption: e.target.value } : x))}
                      placeholder="Legenda elegante (ex: Nossa equipe, Ambiente, Bastidores...)"
                      className={`${inputCls} flex-1 self-center`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );

    /* NOVIDADES (Destaques / Promoções / Notícias — só BUSINESS) */
    if (sid === 'novidades') return (
      <div className="space-y-8">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-orange-500/[0.07] to-orange-500/[0.02] border border-orange-500/15 shadow-sm shadow-orange-500/5">
          <p className="text-xs font-bold text-white mb-0.5">✨ Destaques do Negócio</p>
          <p className="text-[11px] text-zinc-500">Cartões grandes e clicáveis, em carrossel, para chamar atenção para atrações, promoções e novidades. Aparecem no perfil público como blocos que você pode reordenar em "Organizar".</p>
        </div>

        {/* ATRAÇÕES / DESTAQUES */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-orange-400" />
            <p className="text-xs font-bold text-white">Atrações / Destaques</p>
          </div>
          <p className="text-[11px] text-zinc-500 -mt-1">Ex.: novo espaço, serviço-carro-chefe, diferencial da empresa.</p>

          {atracoes.length === 0 && (
            <div className="text-center py-6 text-zinc-700">
              <Sparkles className="h-7 w-7 mx-auto mb-2 opacity-30" />
              <p className="text-xs">Nenhum destaque adicionado</p>
            </div>
          )}

          {atracoes.length > 1 && (
            <p className="text-[10.5px] text-zinc-600 -mb-1 flex items-center gap-1">Arraste para o lado para ver todos <ChevronRight className="h-3 w-3" /></p>
          )}
          {atracoes.length > 0 && (
            <div ref={atracoesScrollRef} className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar -mx-1 px-1">
              {atracoes.map(a => (
                <div key={a.id} className="snap-start shrink-0 w-[300px] sm:w-[320px] p-4 rounded-2xl bg-white/[0.03] border border-white/8 space-y-3">
                  <div className="flex gap-3">
                    <button
                      onClick={() => openImageEditor(`__atracaoImg__${a.id}`)}
                      className="relative shrink-0 w-20 aspect-[4/5] rounded-xl overflow-hidden bg-white/[0.03] border-2 border-dashed border-white/10 hover:border-neon-500/40 flex items-center justify-center transition-all active:scale-95"
                    >
                      {a.imagem ? <img src={a.imagem} className="w-full h-full object-cover" /> : <ImageIcon className="h-5 w-5 text-zinc-600" />}
                    </button>
                    <div className="flex-1 space-y-2 min-w-0">
                      <input value={a.titulo} onChange={e => updateAtracao(a.id, { titulo: e.target.value })} placeholder="Título (ex: Conheça nosso novo espaço)" className={inputCls} />
                      <input value={a.tag || ''} onChange={e => updateAtracao(a.id, { tag: e.target.value })} placeholder="Selo (opcional, ex: NOVO)" className={inputCls} />
                    </div>
                  </div>
                  <textarea value={a.subtitulo || ''} onChange={e => updateAtracao(a.id, { subtitulo: e.target.value })} placeholder="Descrição curta (opcional)" className={textareaCls} rows={2} />
                  <div className="flex gap-2 items-center">
                    <input value={a.link || ''} onChange={e => updateAtracao(a.id, { link: e.target.value })} placeholder="Link ao clicar (opcional)" className={`${inputCls} flex-1`} />
                    <button onClick={() => removeAtracao(a.id)} className="shrink-0 p-3 text-zinc-600 hover:text-red-400 transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={addAtracao}
            className="w-full py-3.5 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] text-sm font-bold text-zinc-500 hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="h-4 w-4" /> Adicionar Destaque
          </button>
        </div>

        {/* PROMOÇÕES */}
        <div className="space-y-3 pt-6 border-t border-white/5">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-orange-400" />
            <p className="text-xs font-bold text-white">Promoções</p>
          </div>
          <p className="text-[11px] text-zinc-500 -mt-1">Ofertas com preço De/Por e validade, ótimo para gerar conversão.</p>

          {promocoes.length === 0 && (
            <div className="text-center py-6 text-zinc-700">
              <Megaphone className="h-7 w-7 mx-auto mb-2 opacity-30" />
              <p className="text-xs">Nenhuma promoção adicionada</p>
            </div>
          )}

          {promocoes.length > 1 && (
            <p className="text-[10.5px] text-zinc-600 -mb-1 flex items-center gap-1">Arraste para o lado para ver todas <ChevronRight className="h-3 w-3" /></p>
          )}
          {promocoes.length > 0 && (
            <div ref={promocoesScrollRef} className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar -mx-1 px-1">
              {promocoes.map(p => (
                <div key={p.id} className="snap-start shrink-0 w-[300px] sm:w-[340px] p-4 rounded-2xl bg-white/[0.03] border border-white/8 space-y-3">
                  <div className="flex gap-3">
                    <button
                      onClick={() => openImageEditor(`__promocaoImg__${p.id}`)}
                      className="relative shrink-0 w-24 aspect-video rounded-xl overflow-hidden bg-white/[0.03] border-2 border-dashed border-white/10 hover:border-neon-500/40 flex items-center justify-center transition-all active:scale-95"
                    >
                      {p.imagem ? <img src={p.imagem} className="w-full h-full object-cover" /> : <ImageIcon className="h-5 w-5 text-zinc-600" />}
                    </button>
                    <div className="flex-1 space-y-2 min-w-0">
                      <input value={p.titulo} onChange={e => updatePromocao(p.id, { titulo: e.target.value })} placeholder="Título da oferta" className={inputCls} />
                      <input value={p.tag || ''} onChange={e => updatePromocao(p.id, { tag: e.target.value })} placeholder="Selo (opcional, ex: -20%)" className={inputCls} />
                    </div>
                  </div>
                  <textarea value={p.descricao || ''} onChange={e => updatePromocao(p.id, { descricao: e.target.value })} placeholder="Descrição da promoção (opcional)" className={textareaCls} rows={2} />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input value={p.precoDe || ''} onChange={e => updatePromocao(p.id, { precoDe: e.target.value })} placeholder="Preço De (opcional)" className={inputCls} />
                    <input value={p.precoPor || ''} onChange={e => updatePromocao(p.id, { precoPor: e.target.value })} placeholder="Preço Por" className={inputCls} />
                    <input value={p.validade || ''} onChange={e => updatePromocao(p.id, { validade: e.target.value })} placeholder="Válido até" className={inputCls} />
                  </div>
                  <div className="flex gap-2 items-center">
                    <input value={p.link || ''} onChange={e => updatePromocao(p.id, { link: e.target.value })} placeholder="Link ao clicar (opcional)" className={`${inputCls} flex-1`} />
                    <button onClick={() => removePromocao(p.id)} className="shrink-0 p-3 text-zinc-600 hover:text-red-400 transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={addPromocao}
            className="w-full py-3.5 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] text-sm font-bold text-zinc-500 hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <Megaphone className="h-4 w-4" /> Adicionar Promoção
          </button>
        </div>

        {/* NOTÍCIAS */}
        <div className="space-y-3 pt-6 border-t border-white/5">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-orange-400" />
            <p className="text-xs font-bold text-white">Notícias / Novidades</p>
          </div>
          <p className="text-[11px] text-zinc-500 -mt-1">Atualizações da empresa: lançamentos, eventos, conquistas.</p>

          {noticias.length === 0 && (
            <div className="text-center py-6 text-zinc-700">
              <Newspaper className="h-7 w-7 mx-auto mb-2 opacity-30" />
              <p className="text-xs">Nenhuma notícia adicionada</p>
            </div>
          )}

          {noticias.length > 1 && (
            <p className="text-[10.5px] text-zinc-600 -mb-1 flex items-center gap-1">Arraste para o lado para ver todas <ChevronRight className="h-3 w-3" /></p>
          )}
          {noticias.length > 0 && (
            <div ref={noticiasScrollRef} className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar -mx-1 px-1">
              {noticias.map(n => (
                <div key={n.id} className="snap-start shrink-0 w-[300px] sm:w-[320px] p-4 rounded-2xl bg-white/[0.03] border border-white/8 space-y-3">
                  <div className="flex gap-3">
                    <button
                      onClick={() => openImageEditor(`__noticiaImg__${n.id}`)}
                      className="relative shrink-0 w-20 aspect-[4/3] rounded-xl overflow-hidden bg-white/[0.03] border-2 border-dashed border-white/10 hover:border-neon-500/40 flex items-center justify-center transition-all active:scale-95"
                    >
                      {n.imagem ? <img src={n.imagem} className="w-full h-full object-cover" /> : <ImageIcon className="h-5 w-5 text-zinc-600" />}
                    </button>
                    <div className="flex-1 space-y-2 min-w-0">
                      <input value={n.titulo} onChange={e => updateNoticia(n.id, { titulo: e.target.value })} placeholder="Título da notícia" className={inputCls} />
                      <input value={n.data || ''} onChange={e => updateNoticia(n.id, { data: e.target.value })} placeholder="Data (ex: Jul/2026)" className={inputCls} />
                    </div>
                  </div>
                  <textarea value={n.resumo || ''} onChange={e => updateNoticia(n.id, { resumo: e.target.value })} placeholder="Resumo (opcional)" className={textareaCls} rows={2} />
                  <div className="flex gap-2 items-center">
                    <input value={n.link || ''} onChange={e => updateNoticia(n.id, { link: e.target.value })} placeholder="Link para ler mais (opcional)" className={`${inputCls} flex-1`} />
                    <button onClick={() => removeNoticia(n.id)} className="shrink-0 p-3 text-zinc-600 hover:text-red-400 transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={addNoticia}
            className="w-full py-3.5 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] text-sm font-bold text-zinc-500 hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <Newspaper className="h-4 w-4" /> Adicionar Notícia
          </button>
        </div>
      </div>
    );

    /* DEPOIMENTOS */
    if (sid === 'depoimentos') return (
      <div className="space-y-4">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-orange-500/[0.07] to-orange-500/[0.02] border border-orange-500/15 shadow-sm shadow-orange-500/5">
          <p className="text-xs font-bold text-white mb-0.5">💬 O que dizem de nós</p>
          <p className="text-[11px] text-zinc-500">Adicione avaliações e depoimentos de clientes. Aparecem como cartões no perfil público.</p>
        </div>

        {depoimentos.length === 0 && (
          <div className="text-center py-8 text-zinc-700">
            <Quote className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-xs">Nenhum depoimento adicionado</p>
          </div>
        )}

        <div className="space-y-3">
          {depoimentos.map((t) => (
            <div key={t.id} className="p-4 rounded-2xl bg-white/[0.03] border border-white/8 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button key={n} onClick={() => updateDepoimento(t.id, { estrelas: n })}>
                      <Star className={`h-4 w-4 ${(t.estrelas || 0) >= n ? 'text-orange-400 fill-orange-400' : 'text-zinc-700'}`} />
                    </button>
                  ))}
                </div>
                <button onClick={() => removeDepoimento(t.id)} className="text-zinc-600 hover:text-red-400 transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <label className="relative w-12 h-12 rounded-full overflow-hidden bg-white/5 border border-white/10 flex items-center justify-center shrink-0 cursor-pointer hover:border-neon-500/40 transition-colors">
                  {t.foto ? (
                    <img src={t.foto} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs font-bold text-zinc-500">{(t.nome?.[0] || '+').toUpperCase()}</span>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => updateDepoimento(t.id, { foto: reader.result as string });
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 min-w-0">
                  <input value={t.nome} onChange={e => updateDepoimento(t.id, { nome: e.target.value })} placeholder="Nome do cliente" className={inputCls} />
                  <input value={t.cargo || ''} onChange={e => updateDepoimento(t.id, { cargo: e.target.value })} placeholder="Empresa / Cargo (opcional)" className={inputCls} />
                </div>
              </div>
              <textarea value={t.texto} onChange={e => updateDepoimento(t.id, { texto: e.target.value })} placeholder="O que o cliente disse..." className={textareaCls} rows={2} />
              {t.foto && (
                <button type="button" onClick={() => updateDepoimento(t.id, { foto: '' })} className="text-[11px] text-zinc-500 hover:text-red-400">Remover foto</button>
              )}
            </div>
          ))}
        </div>

        <button
          onClick={addDepoimento}
          className="w-full py-3.5 rounded-2xl border-2 border-dashed border-white/10 hover:border-neon-500/40 bg-white/[0.02] text-sm font-bold text-zinc-500 hover:text-white transition-all flex items-center justify-center gap-2"
        >
          <Quote className="h-4 w-4" /> Adicionar Depoimento
        </button>
      </div>
    );

    /* ORGANIZAR (grid arrastável, estilo Apple) */
    if (sid === 'organizar') return (
      <div className="space-y-3">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-white/[0.05] to-white/[0.02] border border-white/15 shadow-sm shadow-neon-500/5">
          <p className="text-xs font-bold text-white mb-0.5">🧩 Organize seu perfil</p>
          <p className="text-[11px] text-zinc-500">Arraste os blocos para reordenar e use o interruptor para mostrar ou ocultar cada seção. A foto, nome e bio ficam sempre no topo.</p>
        </div>

        {/* Posição / alinhamento do layout */}
        <div className="mb-2">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Posição do Conteúdo</p>
          <div className="grid grid-cols-2 gap-2">
            {LAYOUT_OPTIONS.map(opt => (
              <button
                key={opt.id}
                onClick={() => setLayout(opt.id)}
                className={`p-3 rounded-2xl border-2 text-left transition-all ${layout === opt.id ? 'border-neon-500 bg-white/[0.07]' : 'border-white/8 bg-white/[0.02] hover:border-white/20'}`}
              >
                <p className="text-xs font-bold text-white">{opt.label}</p>
                <p className="text-[10px] text-zinc-500 mt-0.5">{opt.desc}</p>
              </button>
            ))}
          </div>
          <p className="text-[10px] text-zinc-600 mt-2">Deixe o layout do jeito que preferir: cada visitante verá o perfil exatamente na posição escolhida.</p>
        </div>

        {blockOrder.map(id => {
          const def = BLOCK_DEFS.find(b => b.id === id);
          if (!def) return null;
          const isHidden = hiddenBlocks.includes(id);
          const Icon = def.icon;
          return (
            <div
              key={id}
              draggable
              onDragStart={e => e.dataTransfer.setData('blockId', id)}
              onDragOver={e => e.preventDefault()}
              onDrop={e => handleBlockDrop(e.dataTransfer.getData('blockId'), id)}
              className={`flex items-center gap-3 p-4 rounded-2xl border cursor-grab active:cursor-grabbing transition-all ${isHidden ? 'bg-transparent border-white/5 opacity-40' : 'bg-white/5 border-white/8 hover:bg-white/10'}`}
            >
              <GripVertical className="h-4 w-4 text-zinc-700 shrink-0" />
              <div className="h-9 w-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4 text-zinc-400" />
              </div>
              <span className="text-sm font-bold text-white flex-1 min-w-0 truncate">{def.label}</span>
              <div className="flex shrink-0">
                <button type="button" onClick={() => moveBlock(id, -1)} aria-label={`Mover ${def.label} para cima`} className="h-11 w-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CC8FF]">
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => moveBlock(id, 1)} aria-label={`Mover ${def.label} para baixo`} className="h-11 w-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CC8FF]">
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
              <button role="switch" aria-checked={!isHidden} aria-label={`Mostrar ${def.label} no perfil`} onClick={() => toggleBlockHidden(id)} className={`relative w-11 h-6 rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CC8FF] ${isHidden ? 'bg-zinc-700' : 'bg-neon-500'}`}>
                <div className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform ${isHidden ? 'translate-x-1' : 'translate-x-6'}`} />
              </button>
            </div>
          );
        })}

        {/* Campos individuais — mostrar/ocultar cada informação preenchida, para qualquer categoria */}
        {(() => {
          // Só foto e capa ficam de fora: todo o resto (inclusive nome, cargo, empresa e redes) pode ser ocultado.
          const skipKeys = new Set(['foto', 'capa', 'emailContato']);
          const socialLabel = (id: string) => SOCIAL_NETWORKS.find(n => n.id === id)?.label || id;
          const seen = new Set<string>();
          const all: { key: string; label: string }[] = [];
          const push = (key: string, label: string) => {
            if (seen.has(key) || skipKeys.has(key) || !form[key]) return;
            seen.add(key); all.push({ key, label });
          };
          fields.forEach(f => push(f.key, f.label));
          SOCIAL_NETWORKS.forEach(n => push(n.id, n.label));
          if (all.length === 0) return null;

          const headKeys = cat === 'BUSINESS' ? ['nomeEmpresa', 'nome', 'cargo'] : ['nome', 'cargo', 'nomeEmpresa'];
          const contactKeys = new Set(['telefone', 'email', 'site', 'endereco', 'whatsapp', 'chavePix', ...SOCIAL_NETWORKS.map(n => n.id)]);
          const groups = [
            { title: 'Cabeçalho do perfil', items: headKeys.map(k => all.find(x => x.key === k)).filter(Boolean) as { key: string; label: string }[] },
            { title: 'Contato e redes', items: all.filter(x => contactKeys.has(x.key) && !headKeys.includes(x.key)) },
            { title: 'Demais informações', items: all.filter(x => !contactKeys.has(x.key) && !headKeys.includes(x.key)) },
          ].filter(g => g.items.length > 0);

          return (
            <div className="mt-2">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Campos Individuais · {catLabel}</p>
              <p className="text-[11px] text-zinc-600 mb-3">Desligue o interruptor para tirar um campo do perfil público sem apagar o conteúdo. A prévia ao lado atualiza na hora — lembre de salvar.</p>
              <div className="space-y-4">
                {groups.map(g => (
                  <div key={g.title}>
                    <p className="text-[10px] font-semibold text-zinc-400 mb-1.5 px-1">{g.title}</p>
                    <div className="rounded-2xl border border-white/8 bg-white/[0.03] divide-y divide-white/5 overflow-hidden">
                      {g.items.map(f => {
                        const isHidden = hiddenFields.includes(f.key);
                        return (
                          <div key={f.key} className="flex items-center gap-3 px-4 py-3 min-h-[52px]">
                            <div className={`min-w-0 flex-1 transition-opacity ${isHidden ? 'opacity-40' : ''}`}>
                              <p className="text-xs font-bold text-white truncate">{f.label}</p>
                              <p className="text-[11px] text-zinc-500 truncate">{String(form[f.key]).slice(0, 48)}</p>
                            </div>
                            <span className="text-[10px] font-semibold text-zinc-500 shrink-0">{isHidden ? 'Oculto' : 'Visível'}</span>
                            <Toggle value={!isHidden} onChange={() => toggleFieldHidden(f.key)} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    );

    /* SOS */
    if (sid === 'sos') return (
      <div className="space-y-4">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-red-500/[0.07] to-red-500/[0.02] border border-red-500/20 shadow-sm shadow-red-500/5">
          <p className="text-xs font-bold text-white mb-0.5">🚨 Modo SOS · {catLabel}</p>
          <p className="text-[11px] text-zinc-500">Exibe banner de emergência no topo do perfil.</p>
        </div>
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-white">Modo SOS</p>
              <p className="text-[10px] text-zinc-600">Ativar modo de emergência</p>
            </div>
            <Toggle value={sosMode} onChange={setSosMode} danger />
          </div>
          {sosMode && (
            <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
              <p className="text-[11px] text-red-300 font-bold">⚠️ Modo SOS ativo — banner visível no perfil público</p>
            </div>
          )}
        </div>
        {SOS_FIELDS[cat] && (
          <div className="space-y-3">
            <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-wider">Campos de emergência</p>
            {SOS_FIELDS[cat].map(f => {
              const fieldData = fields.find(ff => ff.key === f.key);
              return (
                <FormField key={f.key} label={f.label}>
                  <input
                    type="text"
                    value={form[f.key] || ''}
                    onChange={e => setField(f.key, e.target.value)}
                    placeholder={fieldData?.placeholder || ''}
                    className={inputCls.replace('focus:ring-neon-500/40', 'focus:ring-red-500/40').replace('focus:border-neon-500/30', 'focus:border-red-500/30')}
                  />
                </FormField>
              );
            })}
          </div>
        )}
      </div>
    );

    /* PUBLICAR */
    if (sid === 'publicar') return (
      <div className="space-y-4">
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/[0.07] to-emerald-500/[0.02] border border-emerald-500/15 shadow-sm shadow-emerald-500/5">
          <p className="text-xs font-bold text-white mb-0.5">🚀 Publicar Perfil</p>
          <p className="text-[11px] text-zinc-500">Configure visibilidade e publique.</p>
        </div>

        {/* Visibility */}
        <div className="space-y-2">
  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
    Visibilidade
  </p>

  {[
    { id: 'public', label: 'Público', desc: 'Qualquer pessoa pode acessar', icon: Globe },
    { id: 'private', label: 'Privado', desc: 'Somente você consegue ver', icon: Lock },
    { id: 'hidden', label: 'Oculto', desc: 'Não aparece em buscas', icon: EyeOff },
  ].map(v => (
    <button
      key={v.id}
      onClick={() => updateVisibility(product.id, v.id as any)}
      className={`w-full p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${
        visibility === v.id
          ? 'border-neon-500 bg-neon-500/8'
          : 'border-white/5 bg-white/[0.02] hover:border-white/10'
      }`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
          visibility === v.id ? 'bg-white/[0.07]' : 'bg-white/5'
        }`}
      >
        <v.icon
          className={`h-4 w-4 ${
            visibility === v.id ? 'text-neon-400' : 'text-zinc-600'
          }`}
        />
      </div>

      <div className="flex-1">
        <p className="text-xs font-bold text-white">{v.label}</p>
        <p className="text-[10px] text-zinc-600">{v.desc}</p>
      </div>

      {visibility === v.id && (
        <CheckCircle2 className="h-4 w-4 text-zinc-300 shrink-0" />
      )}
    </button>
  ))}
</div>
        {/* URL */}
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-2">URL Pública</p>
          <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2.5 border border-white/5">
            <Globe className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
            <span className="text-xs text-neon-400 font-mono flex-1 truncate">airnext.com.br/u/{product.slug || '...'}</span>
            <button
              onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/u/${product.slug}`); toast.show('Link copiado!', 'success'); }}
              className="text-[10px] text-zinc-500 hover:text-white transition-colors font-bold shrink-0"
            >Copiar</button>
          </div>
        </div>

        {/* QR Code */}
        {product.slug && (
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center gap-4">
            <div className="bg-white p-2.5 rounded-xl shrink-0">
              <QRCodeSVG value={`${window.location.origin}/u/${product.slug}?via=qr`} size={80} />
            </div>
            <div>
              <p className="text-sm font-bold text-white">QR Code</p>
              <p className="text-[11px] text-zinc-600 mt-0.5">Compartilhe ou imprima</p>
              <button
                onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/u/${product.slug}`); toast.show('Link copiado!', 'success'); }}
                className="mt-2 flex items-center gap-1.5 text-[11px] text-neon-400 hover:text-neon-300 font-bold transition-colors"
              >
                <Download className="h-3 w-3" /> Copiar Link
              </button>
            </div>
          </div>
        )}

        {/* Save CTA */}
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full bg-gradient-to-r from-neon-600 to-neon-600 hover:from-neon-500 hover:to-neon-500 disabled:opacity-50 text-black py-4 rounded-2xl text-sm font-black flex items-center justify-center gap-2 active:scale-[0.98] transition-all shadow-lg shadow-neon-500/20"
        >
          {isSaving ? <><Loader2 className="h-4 w-4 animate-spin" /> Salvando...</> : <><Save className="h-4 w-4" /> Salvar &amp; Publicar</>}
        </button>
      </div>
    );

    return null;
  };

  return (
    <div className="h-screen h-dvh lg:h-[calc(100dvh-3.5rem)] flex flex-col lg:flex-row bg-surface overflow-hidden">
      {/* Image Editor */}
      {imageEditorOpen && (
        <ImageUploadEditor
          initialImage={imageEditorKey === '__wallpaperImage' ? (wallpaper.startsWith('http') || wallpaper.startsWith('data:') ? wallpaper : '') : (['__galeria', '__galeria2', '__vitrine', '__pixQr', '__wifiQr'].includes(imageEditorKey) || imageEditorKey.startsWith('__atracaoImg__') || imageEditorKey.startsWith('__promocaoImg__') || imageEditorKey.startsWith('__noticiaImg__') || imageEditorKey.startsWith('__catalogoImg__') || imageEditorKey.startsWith('__catalogoFoto__') ? '' : form[imageEditorKey] || '')}
          onUploaded={handleImageSave}
          onCancel={() => setImageEditorOpen(false)}
          outputLongEdge={imageEditorKey === '__wallpaperImage' ? 2400 : undefined}
          outputQuality={imageEditorKey === '__wallpaperImage' ? 0.9 : undefined}
          aspect={getImageEditorConfig(imageEditorKey).aspect}
          title={getImageEditorConfig(imageEditorKey).title}
          helperText={getImageEditorConfig(imageEditorKey).helperText}
        />
      )}

      <VideoAddSheet
        open={videoSheet !== null}
        userId={user?.id || ''}
        onClose={() => setVideoSheet(null)}
        onAdd={({ url, poster }) => {
          const item: ProfileMediaItem = { id: `v${Date.now()}`, type: 'video', url, ...(poster ? { poster } : {}) };
          if (videoSheet === 'vitrine') setMediaVitrine(prev => [...prev, item]);
          else setMediaItems(prev => [...prev, item]);
          toast.show('Vídeo adicionado! Lembre de salvar.', 'success');
        }}
      />

      {/* ── MOBILE HEADER ── */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-white/5 bg-surface/95 backdrop-blur-xl sticky top-0 z-40 shrink-0">
        <button onClick={() => navigate('/dashboard')} aria-label="Voltar" className="flex h-12 w-12 items-center justify-center -ml-2 rounded-full hover:bg-white/5 text-zinc-300 transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/10">
          <button onClick={() => setMobileMode('edit')} aria-pressed={mobileMode === 'edit'} className={`flex min-h-[48px] items-center gap-2 px-5 sm:px-7 rounded-full text-sm sm:text-base font-bold transition-all ${mobileMode === 'edit' ? 'bg-white text-zinc-900 shadow' : 'text-zinc-400 hover:text-white'}`}><Pencil className="h-4 w-4" aria-hidden="true" /> Editar</button>
          <button onClick={() => setMobileMode('preview')} aria-pressed={mobileMode === 'preview'} className={`flex min-h-[48px] items-center gap-2 px-5 sm:px-7 rounded-full text-sm sm:text-base font-bold transition-all ${mobileMode === 'preview' ? 'bg-white text-zinc-900 shadow' : 'text-zinc-400 hover:text-white'}`}><Eye className="h-4 w-4" aria-hidden="true" /> Preview</button>
        </div>
        <div className="flex items-center gap-1">
          {saveState === 'saved' && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
          {saveState === 'saving' && <Loader2 className="h-4 w-4 text-zinc-300 animate-spin" />}
          <button onClick={handleSave} disabled={isSaving} aria-label="Salvar" className="bg-neon-600 disabled:opacity-50 text-white px-4 sm:px-5 rounded-full text-sm font-bold flex items-center gap-2 transition-all min-h-[48px]">
            <Save className="h-4 w-4" /> <span className="hidden sm:inline">Salvar</span>
          </button>
        </div>
      </header>

      {/* ── EDITOR PANEL ── */}
      <aside className={`${mobileMode === 'preview' ? 'hidden' : 'flex'} lg:flex flex-1 lg:flex-none w-full sm:max-w-2xl sm:mx-auto lg:mx-0 lg:max-w-none lg:w-[440px] xl:w-[500px] 2xl:w-[580px] flex-col border-r border-white/5 overflow-hidden min-h-0`}>
        {/* Desktop header */}
        <div className="hidden lg:flex items-center justify-between px-5 py-4 border-b border-white/5 shrink-0 bg-gradient-to-b from-white/[0.02] to-transparent">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/dashboard')} className="p-2 rounded-full hover:bg-white/8 text-zinc-500 hover:text-white transition-colors">
              <X className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-sm font-bold text-white tracking-tight">Estúdio de Perfil</h1>
              <p className="text-[10.5px] text-zinc-600">{catLabel} · Preview ao vivo</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {saveState === 'saved' && <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Salvo</span>}
            {saveState === 'saving' && <span className="text-xs text-neon-400 font-semibold flex items-center gap-1"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Salvando</span>}
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="group relative overflow-hidden bg-gradient-to-r from-neon-600 to-neon-600 hover:from-neon-500 hover:to-neon-500 disabled:opacity-50 text-black px-5 py-3 rounded-full text-sm font-bold flex items-center gap-1.5 transition-all active:scale-95 shadow-lg shadow-neon-600/25 min-h-[48px]"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <span className="relative flex items-center gap-1.5"><Save className="h-3.5 w-3.5" /> Salvar</span>
            </button>
          </div>
        </div>

        {/* Step wizard nav */}
        <div className="px-4 pt-3 pb-3 border-b border-white/5 shrink-0">
          <div className="mb-2.5 flex items-center justify-between gap-3 text-[10px] font-semibold text-zinc-500">
            <span>Perfil {completePct}% preenchido</span>
            <span>Etapa {step + 1} de {activeSteps.length}</span>
          </div>
          <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completePct} aria-label="Preenchimento do perfil">
            <div className="h-full rounded-full bg-gradient-to-r from-neon-600 to-emerald-400 transition-all duration-500" style={{ width: `${completePct}%` }} />
          </div>
          <div className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 hide-scrollbar [mask-image:linear-gradient(to_right,transparent,#000_16px,#000_calc(100%-24px),transparent)] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:[mask-image:none]">
            {activeSteps.map((s, i) => {
              const Icon = s.icon;
              const isActive = step === i;
              const filled = stepFilled(s.id);
              const isDone = filled === true;
              const isMissing = filled === false && !isActive;
              return (
                <button
                  key={s.id}
                  ref={el => { tabRefs.current[i] = el; }}
                  type="button"
                  aria-current={isActive ? 'step' : undefined}
                  title={isDone ? `${s.label}: preenchido` : isMissing ? `${s.label}: falta preencher` : s.label}
                  onClick={() => setStep(i)}
                  className={`flex min-h-[40px] items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all duration-200 shrink-0 ${
                    isActive ? 'bg-gradient-to-r from-neon-600 to-neon-600 text-black shadow-md shadow-neon-600/25 scale-[1.03]' :
                    isDone ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/15' :
                    'text-zinc-600 hover:text-zinc-300 hover:bg-white/5'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
                  {s.label}
                  {isMissing && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step content */}
        <div ref={stepScrollRef} className="flex-1 overflow-y-auto p-4 sm:p-5 pb-32 hide-scrollbar space-y-4">
          {checklist.length > 0 && filledSteps < checklist.length && (
            <details className="group rounded-2xl border border-white/10 bg-white/[0.03]">
              <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-4 text-xs font-bold text-white">
                <span>Próximos passos</span>
                <span className="text-[11px] font-semibold text-zinc-500">{filledSteps} de {checklist.length}</span>
              </summary>
              <ul className="space-y-1 px-2 pb-2">
                {checklist.map(item => (
                  <li key={item.id}>
                    <button
                      type="button"
                      disabled={item.done}
                      onClick={() => item.index >= 0 && setStep(item.index)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-xs transition-colors enabled:hover:bg-white/5"
                    >
                      <span className={item.done ? 'text-zinc-600 line-through' : 'font-semibold text-white'}>{item.text}</span>
                      {item.done
                        ? <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400"><CheckCircle2 className="h-3 w-3" /> feito</span>
                        : <span className="rounded-full bg-neon-600/20 px-2.5 py-1 text-[10px] font-bold text-neon-400">Ir</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {renderStep()}
        </div>

        {/* Nav footer */}
        <div className="shrink-0 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/5 bg-surface/90 backdrop-blur flex items-center justify-between gap-3">
          <button
            onClick={() => setStep(s => Math.max(0, s - 1))}
            disabled={step === 0}
            className="flex min-h-[44px] items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-white/8 text-xs font-bold text-zinc-400 hover:text-white hover:border-white/20 hover:bg-white/5 disabled:opacity-25 transition-all max-sm:flex-1"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Anterior
          </button>
          <div className="hidden gap-1 sm:flex">
            {activeSteps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStep(i)}
                aria-label={`Ir para ${activeSteps[i].label}`}
                aria-current={step === i ? 'step' : undefined}
                className="flex h-5 items-center px-0.5"
              >
                <span
                  className="block h-1.5 rounded-full transition-all duration-300"
                  style={{ width: step === i ? 20 : 6, backgroundColor: step === i ? '#4DB5FF' : 'rgba(255,255,255,0.15)' }}
                />
              </button>
            ))}
          </div>
          {isLastStep
            ? <button onClick={handleSave} disabled={isSaving} className="flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-gradient-to-r from-neon-600 to-neon-600 hover:from-neon-500 hover:to-neon-500 text-sm font-bold text-black disabled:opacity-50 transition-all active:scale-95 shadow-md shadow-neon-600/20 min-h-[48px] max-sm:flex-1">
                {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Publicar
              </button>
            : <button onClick={() => setStep(s => Math.min(activeSteps.length - 1, s + 1))} className="flex min-h-[44px] items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8 text-xs font-bold text-white transition-all max-sm:flex-1">
                Próximo{nextStepLabel && <span className="hidden font-medium text-zinc-400 sm:inline">· {nextStepLabel}</span>} <ChevronRight className="h-3.5 w-3.5" />
              </button>
          }
        </div>
      </aside>

      {/* ── PREVIEW PANEL ── */}
      <div className={`${mobileMode === 'edit' ? 'hidden' : 'flex'} lg:flex flex-1 items-center justify-center bg-zinc-950 p-4 sm:p-6 xl:p-8 overflow-y-auto min-h-0 relative min-w-0`}>
        {/* Ambient glow */}
        <div className="absolute inset-0 opacity-30 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-neon-600/20 blur-3xl" />
          <div className="absolute top-1/3 left-1/3 w-56 h-56 rounded-full bg-neon-600/10 blur-3xl" />
        </div>

        <div className="relative flex flex-col items-center gap-5 z-10">
          <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full border border-white/8 backdrop-blur">
            <Smartphone className="h-3.5 w-3.5 text-zinc-500" />
            <span className="text-[11px] text-zinc-500 font-semibold">Preview ao vivo</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>

          {/* Phone frame */}
          <div className="bg-[#0a0a0a] rounded-[3rem] border-[12px] border-[#1c1c1e] shadow-2xl shadow-black/70 overflow-hidden w-[280px] max-w-[88vw] h-[clamp(440px,calc(100dvh-13rem),580px)] relative ring-1 ring-white/10">
            {/* Glass reflection */}
            <div className="absolute inset-0 z-40 pointer-events-none rounded-[2.2rem] bg-gradient-to-br from-white/[0.06] via-transparent to-transparent" />
            {/* Notch */}
            <div className="absolute top-0 inset-x-0 h-9 z-50 flex justify-center pt-2.5">
              <div className="w-28 h-6 bg-black rounded-full" />
            </div>
            <div className="h-full overflow-y-auto hide-scrollbar pt-9">
              <PhonePreview
              catalogoPro={catalogoPro}
                form={form}
                theme={theme}
                mediaItems={mediaItems}
                mediaItems2={mediaItems2}
                mediaVitrine={mediaVitrine}
                vitrineTitulo={vitrineTitulo}
                depoimentos={depoimentos}
                atracoes={atracoes}
                promocoes={promocoes}
                noticias={noticias}
                wifiSsid={wifiSsid}
                pixQrImage={pixQrImage}
                blockOrder={blockOrder}
                hiddenBlocks={hiddenBlocks}
                hiddenFields={hiddenFields}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                borderRadius={borderRadius}
                buttonStyle={buttonStyle}
                wallpaper={resolved.wallpaper}
                nameColor={nameColor}
                bioColor={bioColor}
                buttonColor={resolved.buttonColor}
                appsColor={resolved.appsColor}
                fontFamily={fontFamily}
                linkStyle={linkStyle}
                cardTheme={cardTheme}
                verified={verified}
                sosMode={sosMode}
                cat={cat}
              />
            </div>
            {/* Home bar */}
            <div className="absolute bottom-2 inset-x-0 flex justify-center pointer-events-none">
              <div className="w-28 h-1 bg-white/20 rounded-full" />
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex gap-2">
            <button
              onClick={() => product.slug && window.open(`/u/${product.slug}`, '_blank', 'noopener,noreferrer')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/8 text-xs text-zinc-500 hover:text-white hover:bg-white/10 transition-all"
            >
              <Eye className="h-3.5 w-3.5" /> Ver público
            </button>
            <button
              onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/u/${product.slug}`); toast.show('Link copiado!', 'success'); }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 border border-white/8 text-xs text-zinc-500 hover:text-white hover:bg-white/10 transition-all"
            >
              <Share2 className="h-3.5 w-3.5" /> Compartilhar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}