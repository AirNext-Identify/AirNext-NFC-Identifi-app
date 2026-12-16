import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { IosSwitch } from '../../components/ui/IosSwitch';
import { IosSegmented } from '../../components/ui/IosSegmented';
import { FX_OPTIONS } from '../../lib/attention';
import { SAVE_ICONS, type SaveBtnConfig } from '../../components/profile/FloatingSaveButton';
import { parseServicos } from '../../utils/servicos';
import { useParams, useNavigate } from 'react-router-dom';
import { isFreeBio, isProBio } from '../../lib/freeBio';
import EditorFrame, { SaveControl, type FrameGroup } from '../../components/editor/EditorFrame';
import LivePreview from '../../components/editor/LivePreview';
import { Block, Panel, inputCls as uiInputCls } from '../../components/freebio/editor/ui';
import LogoAvatarStudio from '../../components/profile/LogoAvatarStudio';
import { readActiveLogo, frameless, framed } from '../../lib/logoAvatar';
import { withTimeout } from '../../lib/async';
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
  BarChart3,
  Eye,
  EyeOff,
  Phone,
  Wifi,
  ArrowLeft,
  Sparkles,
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
, PawPrint, Plus, CalendarCheck, Pencil, Boxes, MapPin as MapPinIcon } from 'lucide-react';
import CustomBlocksEditor from '../../components/dashboard/CustomBlocksEditor';
import LocationBanner, { type MapaConfig } from '../../components/profile/LocationBanner';
import { fromBlockId, isCustomBlockId, normalizeBlocks, toBlockId, type CustomBlock } from '../../lib/customBlocks';
import ResetDesignButton from '../../components/ResetDesignButton';
import { coverFadeStyle } from '../../lib/coverFade';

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
import { CardTheme, isCardTheme, cardThemeClass, getCardThemeStyle } from '../../lib/cardThemes';
import { FreeLink, FREE_LINK_CATEGORIES, MAX_FREE_LINKS, newFreeLink } from '../../lib/freeLinks';
import { IconStudioPanel, SocialRow, IconLookEditor } from '../../components/profile/IconStudioPanel';
import { StudioTile } from '../../components/profile/StudioTile';
import SocialModels from '../../components/profile/SocialModels';
import ProfileBanner from '../../components/profile/ProfileBanner';
import BannerStudio from '../../components/profile/BannerStudio';
import AppPicker from '../../components/freebio/AppPicker';
import LinksAppsManager, { type NetDef } from '../../components/dashboard/LinksAppsManager';
import ProfileCategoryPicker from '../../components/dashboard/ProfileCategoryPicker';
import { Clock as TabClock, Wifi as TabWifi, Wallet as TabWallet, CalendarCheck as TabCal, FileText as TabAbout } from 'lucide-react';
import { APP_BY_ID, type AppDef } from '../../lib/appsCatalog';
import { spotifyHint } from '../../lib/mediaEmbed';
import { parseBanner, hasBanner, bannerRatio } from '../../lib/banner';
import { activeSocialModel, SPACING_PX } from '../../lib/iconStudio';
import {
  EXTRA_NETWORKS, EXTRA_BY_ID, DEFAULT_STUDIO, parseStudio, resolveLook, sortByStudioOrder,
  visibleFreeLinksPro, featuredButtonStyle,
  type IconLook, type IconStudioConfig,
} from '../../lib/iconStudio';

/** Link livre + ajustes do Estúdio de Ícones (salvos junto, em link.look). */
type FreeLinkEx = FreeLink & { look?: IconLook; app?: string };
import { FONT_OPTIONS, loadGoogleFont, getFontOption } from '../../lib/fonts';
import { isLightBackground, getDefaultBackground, sanitizeCssBackground, isCssBackground, backgroundSamples } from '../../lib/background';
import { type IdentityChange } from '../../components/profile/PaletteStudio';
import { resolveProfileColors, cardSurface, isThemeMode, type PaletteMeta } from '../../lib/profileTheme';
import { VisualStudio } from '../../components/profile/VisualStudio';
import VerificationCard from '../../components/dashboard/VerificationCard';
import { VerifiedBadge } from '../../components/VerifiedBadge';
import { readProDesign, packProDesign } from '../../lib/proDesign';
import type { BioDesign } from '../../lib/bioDesign';
import { normHex as normHexColor, readableText, worstContrast, ensureContrast } from '../../lib/palette';

/** Música e vídeo: nos perfis com Links livres, o banner com player vem de lá (um só lugar, sem duplicar). Quem já tem valor continua vendo o campo. */
/** Blocos que podem ir para a aba Shop (vitrine, catálogos, promoções…). */
const ProfileInsights = lazy(() => import('./Statistics'));
const SHOP_BLOCKS = ['vitrine', 'catalogo', 'catalogoPro', 'promocoes', 'pagamento'];
/** Blocos da aba Shop: o Pix entra aqui quando o cliente escolhe mostrá-lo na aba Shop. */
const shopBlocksOf = (abas: any): string[] => (abas && abas.pixTab === 'shop' ? [...SHOP_BLOCKS, 'pix'] : SHOP_BLOCKS);

/** Seletor de duas opções (usado nas abas Links | Shop). */
function Segmented({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { id: string; name: string }[]; label: string }) {
  return <IosSegmented label={label} value={value} onChange={onChange} options={options.map(o => ({ id: o.id, label: o.name }))} />;
}

const MEDIA_NETWORKS = ['youtube', 'spotify', 'applemusic', 'soundcloud'];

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
/** Perfil pessoal no plano Pro libera TODOS os recursos do Business (catálogo, agenda, horários, Pix, Wi-Fi, promoções…). */
const hasBizFeatures = (cat: string, pro: boolean) => cat === 'BUSINESS' || (cat === 'PERSONAL' && pro);

const LinkBioEditorPanel = lazy(() => import('../../components/freebio/editor/EditorShell'));

const STEPS = [
  { id: 'foto', label: 'Fotos', icon: Camera },
  { id: 'info', label: 'Dados', icon: User },
  { id: 'sobre', label: 'Sobre', icon: TabAbout },
  { id: 'visual', label: 'Visual', icon: Palette },
  { id: 'social', label: 'Redes', icon: Link2 },
  { id: 'links', label: 'Links e Apps', icon: Link2 },
  { id: 'blocos', label: 'Meus blocos', icon: Boxes },
  { id: 'agendamento', label: 'Agendamento', icon: TabCal },
  { id: 'horarios', label: 'Horários', icon: TabClock },
  { id: 'wifi', label: 'Wi-Fi', icon: TabWifi },
  { id: 'pix', label: 'Pix', icon: TabWallet },
  { id: 'midia', label: 'Galeria', icon: ImageIcon },
  { id: 'shop', label: 'Shop', icon: ShoppingBag },
  { id: 'novidades', label: 'Destaques', icon: Sparkles },
  { id: 'depoimentos', label: 'Avaliações', icon: Quote },
  { id: 'organizar', label: 'Organizar', icon: LayoutGrid },
  { id: 'sos', label: 'SOS', icon: AlertTriangle },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'publicar', label: 'Publicar', icon: Globe },
];
const MODERN_ONLY = ['sobre', 'links', 'agendamento', 'horarios', 'wifi', 'pix'];
const LEGACY_ONLY = ['foto', 'social'];

/* ─── BLOCOS DO PERFIL (grid arrastável, estilo Apple) ───── */
type BlockDef = { id: string; label: string; icon: any; catFilter?: (cat: string) => boolean };
const BLOCK_DEFS: BlockDef[] = [
  { id: 'midia', label: 'Galeria de Mídia', icon: ImageIcon },
  { id: 'petStats', label: 'Resumo do Pet', icon: PawPrint, catFilter: c => c === 'PET' },
  { id: 'social', label: 'Redes & Contato', icon: Link2 },
  { id: 'linksLivres', label: 'Links livres', icon: Link2, catFilter: c => FREE_LINK_CATEGORIES.includes(c) },
  { id: 'contato', label: 'Informações de Contato', icon: Phone },
  { id: 'mapa', label: 'Mapa de localização', icon: MapPinIcon },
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
/* ─── FORM FIELD ─────────────────────────────────────────── */
function FormField({ label, hint, icon: Icon, children }: { label: string; hint?: string; icon?: any; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
        {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">{hint}</p>}
    </div>
  );
}

const inputCls = uiInputCls;
const textareaCls = `${inputCls} min-h-[110px] resize-none leading-relaxed`;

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

/* ─── TOGGLE ─────────────────────────────────────────────── */
function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void; danger?: boolean }) {
  return <IosSwitch checked={value} onChange={onChange} label="Alternar" />;
}

/* ─── MAIN COMPONENT ─────────────────────────────────────── */
export default function Perfil() {
  const { productId } = useParams<{ productId: string }>();
  const { user, products, updateProfile, updateTheme, updateVisibility } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const product = products.find(p => p.id === productId);

  const [step, setStep] = useState(0);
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
  // Selo azul: somente leitura aqui. É concedido por um administrador (products.verified); o cliente só pede em “Verificação da conta”.
  const verified = product?.verified === true;
  const [wallpaperTab, setWallpaperTab] = useState<'gradient' | 'solid' | 'custom' | 'imagem'>('gradient');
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
  const [customBlocks, setCustomBlocks] = useState<CustomBlock[]>([]);
  const [hiddenBlocks, setHiddenBlocks] = useState<string[]>([]);
  const [hiddenFields, setHiddenFields] = useState<string[]>([]);
  const [segmentOpen, setSegmentOpen] = useState(false);
  const [segmentOrderApplied, setSegmentOrderApplied] = useState(false);

  // Alterações não salvas: compara o estado editável com o que foi carregado/salvo por último.
  const [loadedId, setLoadedId] = useState('');
  const [baseline, setBaseline] = useState<{ id: string; snapshot: string } | null>(null);
  const snapshot = JSON.stringify([
    form, mediaItems, mediaItems2, mediaVitrine, vitrineTitulo, theme, wallpaper, primaryColor, secondaryColor, blurAmount, opacity,
    borderRadius, buttonStyle, linkStyle, sosMode, nameColor, bioColor, mainTextColor, labelColor, buttonColor, appsColor,
    vcardNome, vcardEmpresa, vcardCargo, vcardTelefone, vcardTelefone2, vcardEmail, vcardSite, vcardEndereco, vcardObservacoes,
    layout, cardTheme, fontFamily, wifiSsid, wifiPassword, wifiQrImage, wifiSecurity, wifiHidden, wifiColor, pixQrImage,
    businessHours, horariosAlwaysOpen, horariosDisplayMode, horariosDescricao, paymentMethods, catalogoPro, blockOrder, hiddenBlocks, hiddenFields, customBlocks,
  ]);
  useEffect(() => {
    if (loadedId && baseline?.id !== loadedId) setBaseline({ id: loadedId, snapshot });
  }, [loadedId, baseline, snapshot]);
  const dirty = !!baseline && baseline.id === product?.id && baseline.snapshot !== snapshot;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  // Salvamento automático: 3 s depois da última alteração (o botão Salvar continua valendo como "salvar agora").
  // Se der erro, para de tentar sozinho e o botão vira "Tentar de novo".
  useEffect(() => {
    if (!dirty || isSaving || saveState === 'error') return;
    const t = window.setTimeout(() => { void handleSave({ silent: true }); }, 3000);
    return () => window.clearTimeout(t);
  }, [dirty, snapshot, isSaving, saveState]);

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
    const bizC = hasBizFeatures(c, isProBio(product));
    const steps = STEPS.filter(st => (st.id !== 'sos' || HAS_SOS.includes(c)) && (st.id !== 'depoimentos' || HAS_TESTIMONIALS.includes(c) || bizC) && (st.id !== 'novidades' || bizC) && (st.id !== 'shop' || bizC || c === 'PERSONAL'));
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
      setLayout(typeof data.__layout === 'string' ? (data.__layout as ProfileLayout) : 'center'); // no link na bio Pro antigo, __layout era um objeto de design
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
      const bizC0 = hasBizFeatures(cat0, isProBio(product));
      const allowedIds = BLOCK_DEFS.filter(b => !b.catFilter || b.catFilter(bizC0 ? 'BUSINESS' : cat0)).map(b => b.id);
      const loadedCustom = normalizeBlocks(data.__customBlocks);
      setCustomBlocks(loadedCustom);
      const customIds = new Set(loadedCustom.map(b => b.id));
      // Blocos personalizados mantêm a posição salva; os que ainda não têm posição vão ao fim.
      const savedOrder: string[] = Array.isArray(data.__blockOrder) ? data.__blockOrder.filter((id: string) => allowedIds.includes(id) || String(id).startsWith('link:') || (isCustomBlockId(id) && customIds.has(fromBlockId(id)))) : [];
      const missing = [...allowedIds.filter(id => !savedOrder.includes(id)), ...loadedCustom.map(b => toBlockId(b.id)).filter(id => !savedOrder.includes(id))];
      // Perfil sem ordem própria e com ramo definido começa pela ordem sugerida do ramo;
      // quem já personalizou a ordem mantém exatamente a que salvou.
      const seg0 = bizC0 ? getSegment(data.__segment) : undefined;
      setBlockOrder(savedOrder.length ? [...savedOrder, ...missing] : [...suggestBlockOrder(seg0, allowedIds), ...loadedCustom.map(b => toBlockId(b.id))]);
      setHiddenBlocks(Array.isArray(data.__hiddenBlocks) ? data.__hiddenBlocks : []);
      setHiddenFields(Array.isArray(data.__hiddenFields) ? data.__hiddenFields : []);
      setLoadedId(product.id);
    }
  }, [product?.id]);

  // Navegação do Estúdio: aba ativa sempre visível, conteúdo volta ao topo e a etapa fica salva por produto.
  const stepIdRef = useRef('');
  useEffect(() => {
    if (product?.id && stepIdRef.current) {
      try { sessionStorage.setItem(`perfil-step:${product.id}`, stepIdRef.current); } catch { /* storage indisponível */ }
    }
  }, [step, product?.id]);

  // Link na bio GRÁTIS: mesmo editor e mesma rota, com o painel enxuto, onde os recursos Pro ficam bloqueados.
  // Link na bio PRO: abre este editor completo (catálogo, agendamento, horários, Pix, Wi-Fi, galeria etc.).
  if (product && isFreeBio(product)) {
    return (
      <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-neon-500" /></div>}>
        <LinkBioEditorPanel key={product.id} product={product} />
      </Suspense>
    );
  }

  if (!product) return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-white/15 border-t-neon-500 animate-spin" />
        <p className="text-zinc-500 text-sm">Carregando perfil...</p>
      </div>
    </div>
  );

  const cat = product.category || 'PERSONAL';
  const biz = hasBizFeatures(cat, isProBio(product));
  const catLabel = { PERSONAL: 'Personal', BUSINESS: 'Business', PET: 'Pet', KIDS: 'Kids', SENIOR: 'Senior', TEA: 'TEA' }[cat] || cat;
  const visibility = product.visibility || 'public';
  const segment = biz ? getSegment(form.__segment) : undefined;
  const segmentPreset = getSegmentPreset(segment);
  const baseFields = FIELDS[cat] || FIELDS.PERSONAL;
  // Só troca o texto dos rótulos (catálogo e agendamento) conforme o ramo; as chaves salvas não mudam.
  const fields = cat === 'BUSINESS'
    ? baseFields.map(f => f.key === 'catalogo' ? { ...f, label: segmentPreset.catalogFieldLabel }
      : f.key === 'linkAgendamento' ? { ...f, label: segmentPreset.bookingFieldLabel } : f)
    : baseFields;
  const hasSOS = HAS_SOS.includes(cat);
  const hasTestimonials = HAS_TESTIMONIALS.includes(cat) || biz;
  const activeSteps = STEPS.filter(s => (s.id !== 'sos' || hasSOS) && (s.id !== 'depoimentos' || hasTestimonials) && (s.id !== 'blocos' || FREE_LINK_CATEGORIES.includes(cat)) && (s.id !== 'novidades' || biz) && (s.id !== 'shop' || biz || cat === 'PERSONAL') && (FREE_LINK_CATEGORIES.includes(cat) ? !LEGACY_ONLY.includes(s.id) : !MODERN_ONLY.includes(s.id)) && (!['horarios', 'wifi'].includes(s.id) || biz));

  const setField = (k: string, v: any) => setForm(prev => ({ ...prev, [k]: v }));
  const patchForm = (p: Record<string, any>) => setForm(prev => ({ ...prev, ...p }));

  /** Volta o visual ao padrão (cores, fundo, botões, layout, fontes). O conteúdo do perfil não é apagado. */
  const resetDesign = () => {
    setTheme('escuro'); setWallpaper(''); setPrimaryColor('#4DB5FF'); setSecondaryColor('#4DB5FF');
    setBlurAmount(0); setOpacity(90); setBorderRadius(20); setButtonStyle('rounded-2xl'); setLinkStyle('grid');
    setTextColor(''); setNameColor(''); setBioColor(''); setMainTextColor(''); setLabelColor(''); setButtonColor(''); setAppsColor('');
    setLayout('center'); setCardTheme('glass'); setFontFamily('inter');
    setForm(prev => { const n = { ...prev }; delete n.__palette; delete n.__iconStudio; delete n.__banner; delete n.__headerStyle; return n; });
    toast.show('Aparência redefinida. Toque em Salvar para confirmar.', 'success');
  };

  const handleBlockDrop = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setBlockOrder(antes => {
      const prev = expandir(antes);
      const next = [...prev];
      const from = next.indexOf(sourceId);
      const to = next.indexOf(targetId);
      if (from === -1 || to === -1) return prev;
      next.splice(from, 1);
      next.splice(to, 0, sourceId);
      return next;
    });
  };
  // Em Organizar, as seções da loja têm aba própria: mover só troca de lugar com vizinhos do mesmo grupo.
  const [orgTab, setOrgTab] = useState<'perfil' | 'shop'>('perfil');
  // Cada link vira um item próprio; 'linksLivres' fica como âncora dos links ainda não posicionados.
  const expandir = (ordem: string[]): string[] => {
    const ids: string[] = (Array.isArray(form.linksLivres) ? form.linksLivres : []).map((l: any) => `link:${l.id}`);
    if (!ids.length || hiddenBlocks.includes('linksLivres')) return ordem;
    const limpa = ordem.filter(x => !x.startsWith('link:') || ids.includes(x));
    return limpa.flatMap(x => x === 'linksLivres' ? [...ids.filter(l => !limpa.includes(l)), x] : [x]);
  };
  const moveBlock = (id: string, dir: -1 | 1) =>
    setBlockOrder(antes => {
      const prev = expandir(antes);
      const i = prev.indexOf(id);
      const sameGroup = (x: string) => shopBlocksOf(form.__abas).includes(x) === shopBlocksOf(form.__abas).includes(id);
      let j = i + dir;
      while (j >= 0 && j < prev.length && (!sameGroup(prev[j]) || prev[j] === 'linksLivres' && id.startsWith('link:'))) j += dir;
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
  const appendLink = (extra: Partial<FreeLinkEx>) => {
    if (linksLivres.length < MAX_FREE_LINKS) setField('linksLivres', [...linksLivres, { ...newFreeLink(), ...extra }]);
  };
  const addAppLink = (app: AppDef) => appendLink({ titulo: app.label, app: app.id, look: { icone: `brand:${app.id}` } });
  const addIconLink = (icon: string, titulo: string) => appendLink({ titulo, look: { icone: `lucide:${icon}` } });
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

  const savingRef = useRef(false);
  // Tudo que vai para o perfil publicado: usado ao salvar E para desenhar a prévia (mesmos dados).
  const buildProfilePayload = () => ({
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
      ...(isProBio(product) ? { __fullProfile: true } : {}),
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
      __blockOrder: blockOrder,
      __hiddenBlocks: hiddenBlocks,
      __customBlocks: customBlocks,
      __hiddenFields: hiddenFields,
      mediaCarousel: mediaItems,
      mediaCarousel2: mediaItems2,
      mediaVitrine,
      __vitrineTitulo: vitrineTitulo.trim(),
  });

  const handleSave = async (opts?: { silent?: boolean }) => {
    // Um toque só: ignora cliques repetidos enquanto grava (e nunca deixa o botão preso).
    if (savingRef.current) return;
    savingRef.current = true;
    const savedSnapshot = snapshot; // o que está na tela agora; edições feitas durante a gravação continuam "não salvas"
    setIsSaving(true);
    setSaveState('saving');
    let ok = false;
    try {
    const result = await withTimeout(updateProfile(product.id, buildProfilePayload()));
    ok = result?.ok !== false;
    // O tema é secundário: se falhar, o perfil já foi salvo e não deve travar nem acusar erro.
    if (ok) { try { await withTimeout(updateTheme(product.id, theme), 15000); } catch (e) { console.error('Falha ao salvar o tema:', e); } }
    } catch (e) {
      console.error('Falha ao salvar o perfil:', e);
      ok = false;
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
    if (ok) {
      setBaseline({ id: product.id, snapshot: savedSnapshot });
      setSaveState('saved');
      if (!opts?.silent) toast.show('Perfil salvo! ✨', 'success');
      setTimeout(() => setSaveState(s => (s === 'saved' ? 'idle' : s)), 3000);
    } else {
      setSaveState('error');
      if (!opts?.silent) toast.show('Não foi possível salvar. Confira a conexão e tente de novo.', 'error');
    }
  };

  const openImageEditor = (key: string) => { setImageEditorKey(key); setImageEditorOpen(true); };
  const handleImageSave = (url: string, meta?: { aspect: number; coverH?: number; coverBlend?: number }) => {
    // Capa/fundo: guarda a altura da divisão e a mistura escolhidas no mockup (mesmo lugar do Visual > Capa).
    if (meta && (meta.coverH !== undefined || meta.coverBlend !== undefined)) {
      setForm(prev => {
        const cur = (prev.__design && typeof prev.__design === 'object' ? prev.__design : {}) as Record<string, any>;
        const next: Record<string, any> = { ...cur };
        if (meta.coverH !== undefined) { next.coverH = meta.coverH > 0 ? meta.coverH : undefined; next.coverTop = undefined; } // a altura do editor já é a total
        if (meta.coverBlend !== undefined) next.coverBlend = meta.coverBlend;
        return { ...prev, __design: packProDesign(next) };
      });
    }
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
    } else if (imageEditorKey.startsWith('__linkImg__')) {
      updateFreeLink(imageEditorKey.replace('__linkImg__', ''), { imagem: url });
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
    if (key === 'capa' && readProDesign(form).coverH > 0) {
      const h = readProDesign(form).coverH + readProDesign(form).coverTop;
      const aspect = Math.min(4, Math.max(0.35, 420 / h));
      return { aspect, title: 'Foto da Capa', helperText: `Altura personalizada (${h}px) · use pelo menos 1200px de largura` };
    }
    if (key === 'capa' && biz) {
      const banner = parseBanner(form.__banner);
      return { aspect: bannerRatio(banner), title: 'Foto do Banner', helperText: `Formato ${banner.formato} · use pelo menos 1200px de largura` };
    }
    if (key.startsWith('__linkImg__')) return { aspect: 1, title: 'Imagem do ícone do link', helperText: 'Quadrada (1:1) · aparece no lugar do ícone' };
    if (key.startsWith('__atracaoImg__')) return { aspect: 4 / 5, title: 'Foto do Destaque', helperText: 'Retrato (4:5) · recomendado 1000×1250px' };
    if (key.startsWith('__promocaoImg__')) return { aspect: 16 / 9, title: 'Foto da Promoção', helperText: 'Formato largo (16:9) · recomendado 1200×675px' };
    if (key.startsWith('__catalogoFoto__')) return { aspect: 1, title: 'Foto extra do Produto', helperText: 'Quadrada (1:1) · aparece na aba de detalhes' };
    if (key.startsWith('__catalogoImg__')) return { aspect: 1, title: 'Foto do Produto', helperText: 'Quadrada (1:1) · recomendado 800×800px' };
    if (key.startsWith('__noticiaImg__')) return { aspect: 4 / 3, title: 'Foto da Notícia', helperText: 'Formato 4:3 · recomendado 1000×750px' };
    return IMAGE_EDITOR_CONFIG[key] || { aspect: 1, title: 'Imagem', helperText: '' };
  };

  // Se a lista de passos encolheu (ex.: categoria mudou e o passo salvo não existe mais), cai no primeiro em vez de mostrar tela vazia.
  const currentStep = activeSteps[step] || activeSteps[0];
  stepIdRef.current = currentStep?.id || '';

  const modernCat = FREE_LINK_CATEGORIES.includes(cat);
  const renderSimpleField = (f: { key: string; label: string; type?: string; placeholder?: string }) => (
    <FormField key={f.key} label={f.label}>
      {f.type === 'textarea'
        ? <textarea value={form[f.key] || ''} onChange={e => setField(f.key, e.target.value)} placeholder={f.placeholder} className={textareaCls} rows={3} />
        : <input type={f.type || 'text'} value={form[f.key] || ''} onChange={e => setField(f.key, e.target.value)} placeholder={f.placeholder} className={inputCls} />}
    </FormField>
  );
  // Tudo que o visitante pode tocar: redes, contatos e campos que antes ficavam em “Dados”.
  const LINK_NETWORKS: NetDef[] = [
    ...SOCIAL_NETWORKS.filter(n => !(MEDIA_NETWORKS.includes(n.id) && !form[n.id])).map(n => ({ id: n.id, label: n.label, placeholder: EXTRA_BY_ID[n.id]?.placeholder })),
    { id: 'telefone', label: 'Telefone', placeholder: '(11) 99999-9999', plain: true },
    { id: 'email', label: 'E-mail', placeholder: 'contato@empresa.com', plain: true },
    { id: 'site', label: 'Site', placeholder: 'https://seusite.com', plain: true },
    ...(biz ? [
      { id: 'catalogo', label: 'Catálogo', placeholder: 'https://…', plain: true },
      { id: 'emailContato', label: 'E-mail que recebe mensagens', placeholder: 'atendimento@empresa.com', plain: true },
      { id: 'googleReview', label: 'Avaliação Google', placeholder: 'https://g.page/r/SEU-CODIGO/review', plain: true },
    ] : []),
  ];

  /* ─── STEP RENDERS ─── */
  const renderStep = () => {
    const sid = currentStep?.id;

    /* FOTO */
    const renderFotoEl = (withVerification: boolean) => (
      <div className="space-y-5">
        {/* Avatar Upload */}
        <Block title="Foto de Perfil">
          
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
              <p className="text-sm font-bold text-white">{form.foto ? 'Foto adicionada' : 'Sem foto'}</p>
              <p className="text-[11px] text-zinc-600 mt-1">Toque para adicionar ou alterar. Recomendamos quadrado, mínimo 400×400px.</p>
              {form.foto && (
                <button onClick={() => setField('foto', '')} className="mt-2 text-[11px] text-red-400 hover:text-red-300 transition-colors">
                  Remover foto
                </button>
              )}
            </div>
          </div>
        </Block>

        {/* Logo no lugar da foto: enviar, remover fundo, tamanho e posição */}
        <LogoAvatarStudio
          form={form}
          patch={patchForm}
          shape={normAvatarShape(form.__avatarShape)}
          headerStyle={normHeaderStyle(form.__headerStyle)}
          primary={primaryColor || '#4DB5FF'}
          secondary={secondaryColor || '#4DB5FF'}
        />

        {/* Cover Upload */}
        <Block title="Foto de Capa">
          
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
        </Block>

        {biz && (
          <BannerStudio
            value={form.__banner}
            capa={form.capa}
            primary={primaryColor}
            secondary={secondaryColor}
            // Modelo e altura só aparecem no layout "Banner": escolher aqui já o ativa.
            onChange={next => setForm(prev => ({ ...prev, __banner: next, __headerStyle: 'cover' }))}
          />
        )}

        {/* Layout do topo + formato da foto */}
        <Block title="Layout do topo">
          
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
                  {needsFoto && <span className="text-[9px] leading-tight text-rose-300">precisa de foto</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-zinc-600">{HEADER_STYLES.find(o => o.id === normHeaderStyle(form.__headerStyle))?.desc}</p>
        </Block>

        <Block title="Formato da foto">
          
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
        </Block>

        {/* Verificação da conta: solicitação enviada para análise administrativa (nada é automático) */}
        {withVerification && <VerificationCard product={product} />}
      </div>
    );
    if (sid === 'foto') return renderFotoEl(true);

    /* DADOS (Profissional/Business): só o essencial. Contatos e links ficam em “Links e Apps”. */
    if (sid === 'info' && modernCat) {
      const TIPOS = ['MEI', 'Autônomo', 'Empreendedor', 'Empresa (Ltda/SA)', 'Profissional liberal'];
      const card = 'rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4';
      const tipo: string = form.__tipoNegocio || '';
      return (
        <div className="space-y-5">
          <div className={card}>
            <div><p className="text-sm font-bold text-white">Identificação</p><p className="text-xs text-zinc-500">É o que aparece como título do seu perfil.</p></div>
            <FormField label="Nome do perfil"><input className={inputCls} value={form.nome || ''} onChange={e => setField('nome', e.target.value)} placeholder={biz ? 'Seu nome ou do responsável' : 'Seu nome'} /></FormField>
            {biz && <FormField label="Nome da empresa"><input className={inputCls} value={form.nomeEmpresa || ''} onChange={e => setField('nomeEmpresa', e.target.value)} placeholder="Ex: Barbearia Alpha" /></FormField>}
          </div>

          {biz && (
            <div className={card}>
              <div><p className="text-sm font-bold text-white">Dados da empresa</p><p className="text-xs text-zinc-500">CNPJ e razão social aparecem no rodapé do perfil.</p></div>
              <FormField label="Razão social"><input className={inputCls} value={form.razaoSocial || ''} onChange={e => setField('razaoSocial', e.target.value)} placeholder="Empresa Comércio e Serviços Ltda" /></FormField>
              <FormField label="CNPJ"><input className={inputCls} inputMode="numeric" value={form.cnpj || ''} onChange={e => setField('cnpj', e.target.value)} placeholder="00.000.000/0000-00" /></FormField>
              <div>
                <p className="mb-1.5 text-[11px] font-bold text-zinc-400">Tipo</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de negócio">
                  {TIPOS.map(t => (
                    <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setField('__tipoNegocio', tipo === t ? '' : t)}
                      className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold transition-all ${tipo === t ? 'border-neon-500/70 bg-neon-500/15 text-white' : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25'}`}>{t}</button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Data de fundação"><input className={inputCls} value={form.dataFundacao || ''} onChange={e => setField('dataFundacao', e.target.value)} placeholder="Ex: 2019 ou 03/2019" /></FormField>
                <FormField label="Clientes já atendidos"><input className={inputCls} value={form.numeroClientes || ''} onChange={e => setField('numeroClientes', e.target.value)} placeholder="Ex: 500+" /></FormField>
              </div>
            </div>
          )}

          <div className={card}>
            <div><p className="text-sm font-bold text-white">Categoria</p><p className="text-xs text-zinc-500">Escolha uma em destaque ou toque na lupa para pesquisar.</p></div>
            <ProfileCategoryPicker
              segment={form.__segment} categoria={form.__categoriaPerfil}
              onPickSegment={id => { setForm(prev => ({ ...prev, __segment: id, __categoriaPerfil: '' })); setSegmentOrderApplied(false); }}
              onPickCategoria={label => setForm(prev => ({ ...prev, __categoriaPerfil: label, __segment: '' }))}
              onClear={() => setForm(prev => ({ ...prev, __categoriaPerfil: '', __segment: '' }))}
            />
            {segment && (
              <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4">
                <span className="text-sm font-semibold text-zinc-200">Ocultar categoria na página</span>
                <Toggle value={!!form.__hideSegment} onChange={v => setField('__hideSegment', v)} />
              </label>
            )}
          </div>

          <div>
            <p className="mb-2 text-sm font-bold text-white">Verificação</p>
            <VerificationCard product={product} />
          </div>
        </div>
      );
    }

    /* SOBRE: texto do perfil (sem nenhum link) */
    if (sid === 'sobre') return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
          {fields.filter(f => ['bio', 'descricao', 'servicos', 'especialidade', 'endereco'].includes(f.key)).map(renderSimpleField)}
        </div>
        {fields.some(f => f.key === 'endereco') && (() => {
          const mapa: MapaConfig = (form.__mapa && typeof form.__mapa === 'object' ? form.__mapa : {}) as MapaConfig;
          const setMapa = (p: Partial<MapaConfig>) => setField('__mapa', { ...mapa, ...p });
          const addr = ((mapa.endereco || '').trim() || (form.endereco || '').trim());
          return (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white">Mapa interativo no perfil</p>
                  <p className="mt-0.5 text-[12px] leading-snug text-zinc-500">Mostra só o mapa (banner) dentro da página, sem botões. Digite o endereço completo (rua, número, cidade).</p>
                </div>
                <Toggle value={!!mapa.on} onChange={v => setMapa({ on: v })} />
              </div>
              {mapa.on && (
                <>
                  <FormField label="Endereço do mapa" hint="Rua, número, bairro e cidade. Se deixar vazio, usa o endereço do perfil.">
                    <input className={inputCls} value={mapa.endereco || ''} maxLength={160} onChange={e => setMapa({ endereco: e.target.value })} placeholder={(form.endereco || '').trim() || 'Ex.: Av. Atlântica, 1000 - Balneário Camboriú, SC'} />
                  </FormField>
                  {addr.length < 5 ? (
                    <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-300">Digite o endereço acima para o mapa aparecer.</p>
                  ) : (
                    <>
                      <LocationBanner preview address={addr} cfg={mapa} light={false} accent={primaryColor} radius={20} />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <div className="mb-1.5 flex items-center justify-between text-xs"><span className="font-semibold text-zinc-300">Zoom</span><span className="font-mono text-zinc-400">{mapa.zoom ?? 16}</span></div>
                          <input type="range" min={11} max={19} value={mapa.zoom ?? 16} onChange={e => setMapa({ zoom: Number(e.target.value) })} aria-label="Zoom do mapa" className="h-2 w-full cursor-pointer accent-[#4DB5FF]" />
                          <p className="mt-1 text-[11px] text-zinc-500">Menor = região; maior = rua.</p>
                        </div>
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-zinc-300">Visão</p>
                          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1">
                            {([[false, 'Mapa'], [true, 'Satélite']] as const).map(([v, l]) => (
                              <button key={l} type="button" onClick={() => setMapa({ sat: v })} aria-pressed={!!mapa.sat === v}
                                className={`min-h-[40px] rounded-lg text-xs font-bold transition ${!!mapa.sat === v ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-white'}`}>{l}</button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          );
        })()}
      </div>
    );

    /* LINKS E APPS: uma lista só, com busca */
    if (sid === 'links') return (
      <LinksAppsManager
        form={form} setField={setField}
        links={linksLivres}
        networks={LINK_NETWORKS}
        studio={studio} setNetLook={setNetLook}
        primary={primaryColor} secondary={secondaryColor} light={studioLight}
        inputCls={inputCls}
        onAddBlank={addFreeLink} onAddApp={addAppLink} onAddStudio={addIconLink}
        onUpdate={updateFreeLink} onRemove={removeFreeLink} onMove={moveFreeLink}
        onPickImage={id => openImageEditor(`__linkImg__${id}`)}
      />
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
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">Informações · {catLabel}</p>
          <p className="text-xs leading-relaxed text-zinc-500">
            {cat === 'PET' ? 'Organize os dados do pet em blocos claros — identidade, tutor, saúde e busca.'
              : cat === 'TEA' ? 'Preencha por prioridade: quem é, quem contatar e como ajudar.'
              : cat === 'KIDS' ? 'Dados da criança, responsáveis e saúde em seções separadas.'
              : 'Preencha os dados que aparecerão no perfil.'}
          </p>
        </div>
        {biz && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">Ramo de atividade</p>
                <p className="text-xs leading-relaxed text-zinc-500">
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
            {segment && (
              <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-zinc-200">Ocultar categoria na página</span>
                  <span className="mt-0.5 block text-xs text-zinc-500">O selo com o ramo some do perfil público. A adaptação dos blocos continua.</span>
                </span>
                <IosSwitch checked={!!form.__hideSegment} onChange={v => setField('__hideSegment', v)} label="Ocultar categoria na página" />
              </label>
            )}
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

        {biz && segment && segmentPreset.fields.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
            <div>
              <p className="text-sm font-bold text-white">{segmentPreset.detailsTitle}</p>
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
            <div key={g.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
              <div>
                <p className="text-xs font-bold text-white">{g.title}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{g.hint}</p>
              </div>
              {groupFields.map(renderField)}
            </div>
          );
        }) : biz ? (
          <>
            {/* O negócio é o título principal; o responsável e o cargo ficam em seção própria — nenhum substitui o outro. */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-white">Negócio</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Aparece como título principal do perfil.</p>
                </div>
                <span className="shrink-0 rounded-full bg-white/[0.07] border border-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-neon-300">Principal</span>
              </div>
              {fields.filter(f => ['nomeEmpresa', 'dataFundacao'].includes(f.key)).map(renderField)}
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
              <div>
                <p className="text-xs font-bold text-white">Responsável</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">Aparece logo abaixo do nome do negócio. Você pode ocultar em Organizar → Campos individuais.</p>
              </div>
              {fields.filter(f => ['nome', 'cargo'].includes(f.key)).map(renderField)}
            </div>
            {fields.filter(f => !['nomeEmpresa', 'dataFundacao', 'nome', 'cargo'].includes(f.key)).map(renderField)}
          </>
        ) : fields.map(renderField)}






      </div>
    );
    }

    if (sid === 'pix') {
      const abasP: { on?: boolean; homeLabel?: string; shopLabel?: string; first?: string; pixTab?: string } = form.__abas && typeof form.__abas === 'object' ? form.__abas : {};
      const setAbasP = (patch: Record<string, any>) => setField('__abas', { ...abasP, ...patch });
      const hasPix2 = form.chavePix2 != null;
      const tabHome = (abasP.homeLabel || '').trim() || 'Links';
      const tabShop = (abasP.shopLabel || '').trim() || 'Shop';
      return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">Pix</p>
          <p className="text-xs leading-relaxed text-zinc-500">Sua chave Pix e o QR Code para receber pagamentos. Você pode ter até dois Pix na página.</p>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">Em qual aba o Pix aparece?</p>
          <Segmented
            label="Aba do Pix"
            value={abasP.pixTab === 'shop' ? 'shop' : 'home'}
            onChange={v => setAbasP({ pixTab: v })}
            options={[{ id: 'home', name: `Aba ${tabHome}` }, { id: 'shop', name: `Aba ${tabShop}` }]}
          />
          <p className="text-[11px] leading-relaxed text-zinc-500">
            {abasP.pixTab === 'shop'
              ? `O Pix sai da aba ${tabHome} e fica na aba ${tabShop}. Se a página ainda não tinha loja, a aba ${tabShop} passa a aparecer só com ele.`
              : `O Pix aparece na aba ${tabHome}, junto com o restante da página.`}
            {abasP.on === false ? ' As abas estão desligadas na seção Shop, então o Pix aparece junto com as demais seções.' : ''}
          </p>
        </div>

        {fields.some(f => f.key === 'chavePix') && (
          <>
            <FormField label="Nome do 1º Pix (opcional)" hint='Vazio = "Pagar com Pix".'>
              <input type="text" maxLength={28} value={form.__pixLabel ?? ''} onChange={e => setField('__pixLabel', e.target.value)} placeholder="Pagar com Pix" className={inputCls} />
            </FormField>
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

            {hasPix2 ? (
              <div className="space-y-5 rounded-[28px] border border-white/10 bg-white/[0.02] p-3 sm:p-4">
                <div className="flex items-center justify-between gap-3 px-1 pt-1">
                  <p className="text-sm font-bold text-white">2º Pix</p>
                  <button type="button" onClick={() => { setField('chavePix2', undefined); setField('__pixCity2', undefined); setField('__pixLabel2', undefined); }}
                    className="min-h-[44px] px-2 text-sm font-semibold text-red-400">Remover este Pix</button>
                </div>
                <FormField label="Nome do 2º Pix (opcional)" hint='Ex.: "Pix da loja". Vazio = "Pagar com Pix".'>
                  <input type="text" maxLength={28} value={form.__pixLabel2 ?? ''} onChange={e => setField('__pixLabel2', e.target.value)} placeholder="Pagar com Pix" className={inputCls} />
                </FormField>
                <PixEditor
                  value={form.chavePix2 || ''}
                  onChange={v => setField('chavePix2', v)}
                  city={form.__pixCity2 || ''}
                  onCityChange={v => setField('__pixCity2', v)}
                  receiverName={form.nomeEmpresa || form.nome || ''}
                  qrImage=""
                  onUploadQr={() => {}}
                  onRemoveQr={() => {}}
                  hideQrUpload
                />
              </div>
            ) : (
              <button type="button" onClick={() => setField('chavePix2', '')}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-white/15 text-sm font-bold text-zinc-200 transition hover:border-emerald-400/40 active:scale-[0.98]">
                <Plus className="h-5 w-5" aria-hidden="true" />Adicionar mais um Pix
              </button>
            )}
          </>
        )}
      </div>
      );
    }
    if (sid === 'wifi') return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">Wi-Fi</p>
          <p className="text-xs leading-relaxed text-zinc-500">Rede e senha para o cliente conectar com um toque.</p>
        </div>
        {biz && (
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
      </div>
    );
    if (sid === 'horarios') return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">Horários de atendimento</p>
          <p className="text-xs leading-relaxed text-zinc-500">Dias e horários em que você atende.</p>
        </div>
        {biz && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-500/15 flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4 text-orange-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Horário de Funcionamento</p>
                <p className="text-[11px] text-zinc-500">O perfil mostra automaticamente "Aberto agora" ou "Fechado agora" com base nesses horários.</p>
              </div>
            </div>

            {/* Mostrar / ocultar o horário no perfil público */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/8 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-white">Mostrar horário no perfil</p>
                <p className="text-[10px] text-zinc-600">Desligado, o horário e o “Aberto/Fechado” somem do perfil público. Os dados ficam guardados.</p>
              </div>
              <Toggle
                value={!hiddenFields.includes('horarios')}
                onChange={v => setHiddenFields(prev => (v ? prev.filter(k => k !== 'horarios') : prev.includes('horarios') ? prev : [...prev, 'horarios']))}
              />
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
      </div>
    );
    if (sid === 'agendamento') return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">Agendamento inteligente</p>
          <p className="text-xs leading-relaxed text-zinc-500">Deixe o cliente marcar horário direto pelo seu perfil.</p>
        </div>
        {(biz || cat === 'PERSONAL') && (
          <div className="space-y-4">
            <div>
              <p className="text-base font-bold text-white">Agendamento Inteligente</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">Escolha a categoria, cadastre serviços e horários. O cliente marca e confirma pelo WhatsApp.</p>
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

    /* SHOP — tudo da loja num lugar só: catálogo, promoções, galeria em destaque e pagamento. Vira a aba "Shop" na página. */
    if (sid === 'shop') {
      const abas: { on?: boolean; homeLabel?: string; shopLabel?: string } = form.__abas && typeof form.__abas === 'object' ? form.__abas : {};
      const setAbas = (patch: Partial<typeof abas>) => setField('__abas', { ...abas, ...patch });
      return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-white">🛍 Aba “Shop” na página</p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                Ligado (padrão), logo depois da bio a página ganha o seletor <b className="text-zinc-300">{(abas.homeLabel || '').trim() || 'Links'} | {(abas.shopLabel || '').trim() || 'Shop'}</b> (igual ao Linktree). Tudo desta seção sai da página inicial e fica só na aba da loja. Só aparece quando houver algo na loja. Desligado, tudo aparece junto na página.
              </p>
            </div>
            <IosSwitch checked={abas.on !== false} onChange={v => setAbas({ on: v })} label="Ativar a aba Shop" />
          </div>
          {abas.on !== false && (
            <div className="space-y-2">
              <p className="text-sm font-bold text-white">Qual aba abre primeiro?</p>
              <Segmented
                label="Aba inicial"
                value={(abas as any).first === 'shop' ? 'shop' : 'home'}
                onChange={v => setAbas({ first: v } as any)}
                options={[{ id: 'home', name: `Aba ${(abas.homeLabel || '').trim() || 'Links'}` }, { id: 'shop', name: `Aba ${(abas.shopLabel || '').trim() || 'Shop'}` }]}
              />
              <p className="text-[11px] leading-relaxed text-zinc-500">É a aba que o visitante vê assim que a página abre. Ele pode trocar quando quiser.</p>
            </div>
          )}
          {abas.on !== false && (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Nome da 1ª aba" hint='Vazio = "Links".'>
                <input type="text" maxLength={14} value={abas.homeLabel ?? ''} onChange={e => setAbas({ homeLabel: e.target.value })} placeholder="Links" className={inputCls} />
              </FormField>
              <FormField label="Nome da aba da loja" hint='Vazio = "Shop".'>
                <input type="text" maxLength={14} value={abas.shopLabel ?? ''} onChange={e => setAbas({ shopLabel: e.target.value })} placeholder="Shop" className={inputCls} />
              </FormField>
            </div>
          )}
        </div>

        {biz && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
            <FormField label={segmentPreset.catalogFieldLabel} hint="Se você já tem um catálogo ou loja online, cole o link aqui. Ele vira um botão na aba Shop.">
              <input type="url" value={form.catalogo ?? ''} onChange={e => setField('catalogo', e.target.value)} placeholder="https://..." className={inputCls} />
            </FormField>
          </div>
        )}

        {biz && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-red-500/15 flex items-center justify-center shrink-0">
                <ShoppingBag className="h-4 w-4 text-red-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Catálogo Profissional</p>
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

        {biz && (<>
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

        </>)}

        {/* Galeria grande, em bloco separado */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
            <p className="text-sm font-bold text-white">🎞 Galeria em Destaque</p>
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


        {biz && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                <CreditCard className="h-4 w-4 text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Formas de Pagamento Aceitas</p>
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
      </div>
      );
    }

    /* VISUAL — Estúdio Visual (modelos + painéis). Estado continua aqui; ver components/profile/VisualStudio.tsx */
    const renderVisualEl = () => (
      <VisualStudio c={{
        cat,
        logoUrl: form.foto || '',
        previewName: (biz ? form.nomeEmpresa : '') || form.nome || '',
        previewBio: form.bio || form.descricao || '',
        primaryColor, secondaryColor, palette, resolved, logoColors, brandColors, studioLight, bgAgainst, autoTextHex,
        hasImageBg, manualOverrides, applyIdentity, resetToAuto, verified,
        wallpaper, coverUrl: form.capa || '', setWallpaper, changeWallpaper, wallpaperTab, setWallpaperTab,
        openWallpaperUpload: () => openImageEditor('__wallpaperImage'),
        fontFamily, setFontFamily,
        nameColor, setNameColor, bioColor, setBioColor, mainTextColor, setMainTextColor, labelColor, setLabelColor,
        buttonStyle, setButtonStyle, buttonColor, setButtonColor, appsColor, setAppsColor, linkStyle, setLinkStyle,
        cardTheme, setCardTheme, opacity, setOpacity, blurAmount, setBlurAmount, borderRadius, setBorderRadius,
        // Mesmas opções do editor do link na bio (botões, fontes, foto, espaço). `{}` limpa de verdade ao salvar.
        design: {
          value: readProDesign(form),
          raw: (form.__design && typeof form.__design === 'object' ? form.__design : {}) as BioDesign,
          set: (patch: Partial<BioDesign>) => setForm(prev => ({ ...prev, __design: packProDesign({ ...(prev.__design || {}), ...patch }) || {} })),
        },
        vcardCustom: !!(vcardNome || vcardTelefone),
        vcardHidden: hiddenFields.includes('salvarContato'),
        vcardSlot: (
          <div className="space-y-4">

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
              <div className="min-w-0">
                <p className="text-sm font-bold text-white">Mostrar o botão “Salvar Contato”</p>
                <p className="text-[11px] text-zinc-500">Desligado, o botão some do seu perfil público. Os dados abaixo ficam guardados.</p>
              </div>
              <Toggle
                value={!hiddenFields.includes('salvarContato')}
                onChange={v => setHiddenFields(prev => (v ? prev.filter(k => k !== 'salvarContato') : prev.includes('salvarContato') ? prev : [...prev, 'salvarContato']))}
              />
            </div>

            {(() => {
              const cfg: SaveBtnConfig = form.__saveBtn && typeof form.__saveBtn === 'object' ? form.__saveBtn : {};
              const set = (patch: SaveBtnConfig) => setField('__saveBtn', { ...cfg, ...patch });
              const field = 'w-full min-h-[44px] rounded-xl border border-white/10 bg-zinc-900 px-3 text-sm text-white';
              return (
                <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                  <p className="text-sm font-bold text-white">Balão flutuante</p>
                  <input className={field} aria-label="Nome do botão" maxLength={28} placeholder="Mensagem" value={cfg.texto || ''} onChange={e => set({ texto: e.target.value })} />
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(SAVE_ICONS) as (keyof typeof SAVE_ICONS)[]).map(k => {
                      const I = SAVE_ICONS[k];
                      const on = (cfg.icone || 'message') === k;
                      return <button key={k} type="button" aria-label={`Ícone ${k}`} aria-pressed={on} onClick={() => set({ icone: k })} className={`flex h-11 w-11 items-center justify-center rounded-xl border ${on ? 'border-sky-400 bg-sky-400/15 text-sky-200' : 'border-white/10 text-zinc-400'}`}><I className="h-5 w-5" /></button>;
                    })}
                  </div>
                  <select className={field} aria-label="Efeito do botão" value={cfg.efeito || ''} onChange={e => set({ efeito: e.target.value })}>
                    {FX_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                  </select>
                </div>
              );
            })()}

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
              <p className="text-sm font-bold text-white">📇 Dados do Cartão de Contato</p>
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
          </div>
        ),
      }} />
    );
    // Páginas Profissional/Business: fotos + capa + aparência ficam juntas numa só aba “Visual”.
    if (sid === 'visual') return modernCat
      ? (<div className="space-y-8">{renderFotoEl(false)}{renderVisualEl()}</div>)
      : renderVisualEl();
    if (sid === 'social') return (
      <div className="space-y-5">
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
          extraModels={biz}
        />

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">⚡ Contato rápido</p>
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

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">🔗 Redes Sociais</p>
          <p className="text-[11px] text-zinc-500">Cole o link ou @ de cada rede. Toque em <span className="text-zinc-300">⚙</span> para trocar ícone, cor, fundo, estilo e nome.</p>
        </div>
        {SOCIAL_NETWORKS.filter(n => !EXTRA_BY_ID[n.id]).filter(n => !(FREE_LINK_CATEGORIES.includes(cat) && MEDIA_NETWORKS.includes(n.id) && !form[n.id])).map(s => (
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
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
              <p className="text-sm font-bold text-white">✨ Links livres</p>
              <p className="text-[11px] text-zinc-500">
                Adicione quantos links quiser (até {MAX_FREE_LINKS}): agenda, portfólio, loja, cardápio, grupo, PDF, e-mail… Escolha o título, o ícone (toque nele para personalizar cor, fundo e estilo) e, se quiser, destaque como botão cheio.
              </p>
              <p className="mt-2 text-[11px] text-emerald-300/90">
                🎵 Música e vídeo: cole aqui o link de um álbum, playlist, música ou vídeo (YouTube, Spotify, Apple Music, SoundCloud, Deezer, Vimeo) e ele vira um player completo na página (no Spotify, com a lista de faixas navegável). Link de canal ou perfil aparece só como botão.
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
                    placeholder={(l.app && APP_BY_ID[l.app]?.placeholder) || 'https://… ou e-mail ou telefone'}
                    aria-label={l.app ? `Endereço do ${APP_BY_ID[l.app]?.label || 'app'}` : 'Endereço do link'}
                    className={inputCls}
                  />
                  {spotifyHint(l.url) && <p role="alert" className="-mt-1 text-[11px] font-semibold text-amber-300">{spotifyHint(l.url)}</p>}
                  {open && (
                    <IconLookEditor
                      look={l.look || {}}
                      onChange={patch => updateFreeLink(l.id, { look: { ...(l.look || {}), ...patch } })}
                      onReset={() => updateFreeLink(l.id, { look: l.app ? { icone: `brand:${l.app}` } : undefined, icone: '' })}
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

            {biz && (
              <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div>
                  <h3 className="text-sm font-bold text-white">Apps</h3>
                  <p className="mt-0.5 text-xs text-zinc-500">Busque o app e toque para adicionar. Ele entra nos seus links com o logo oficial.</p>
                </div>
                <AppPicker used={linksLivres.length} max={MAX_FREE_LINKS} onAddApp={addAppLink} onAddStudio={addIconLink} />
              </div>
            )}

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

        {biz && (
          <div className="pt-2">
            <div className="p-3.5 rounded-2xl mb-3" style={{ background: 'linear-gradient(135deg, rgba(251,188,5,0.12), rgba(234,67,53,0.12))', border: '1px solid rgba(251,188,5,0.25)' }}>
              <p className="text-sm font-bold text-white">⭐ Avaliação Google</p>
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
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">🖼 Galeria de Mídia</p>
          <p className="text-[11px] text-zinc-500">
            {biz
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
          captionPlaceholder={biz ? 'Descrição do produto/serviço (opcional)' : 'Legenda (opcional)'}
        />

        {biz && (
          <div className="pt-5 mt-2 border-t border-white/5 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
              <p className="text-sm font-bold text-white">🏢 Galeria — Sobre a Empresa</p>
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
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">✨ Destaques do Negócio</p>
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
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">💬 O que dizem de nós</p>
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
    /* BLOCOS PERSONALIZADOS */
    if (sid === 'blocos') return (
      <CustomBlocksEditor
        blocks={customBlocks} setBlocks={setCustomBlocks}
        blockOrder={blockOrder} setBlockOrder={setBlockOrder}
        hiddenBlocks={hiddenBlocks} setHiddenBlocks={setHiddenBlocks}
      />
    );

    /* INSIGHTS: estatísticas só deste perfil */
    if (sid === 'insights') return (
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-white/5" />}>
        <ProfileInsights productId={productId} embedded />
      </Suspense>
    );

    if (sid === 'organizar') return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">🧩 Organize seu perfil</p>
          <p className="text-[11px] text-zinc-500">Arraste os blocos para reordenar e use o interruptor para mostrar ou ocultar cada seção. A foto, nome e bio ficam sempre no topo.</p>
        </div>

        {/* Abas: seções do perfil x seções da loja (Shop) */}
        {(() => {
          const shopCount = blockOrder.filter(x => shopBlocksOf(form.__abas).includes(x)).length;
          const profCount = blockOrder.length - shopCount;
          const tabs: { id: 'perfil' | 'shop'; label: string; n: number; Icon: typeof LayoutGrid }[] = [
            { id: 'perfil', label: 'Perfil', n: profCount, Icon: LayoutGrid },
            { id: 'shop', label: 'Loja (Shop)', n: shopCount, Icon: ShoppingBag },
          ];
          return (
            <IosSegmented
              kind="tablist"
              label="Grupos de seções"
              value={orgTab}
              onChange={id => setOrgTab(id as 'perfil' | 'shop')}
              options={tabs.map(t => ({ id: t.id, label: t.label, badge: t.n, icon: <t.Icon className="h-4 w-4 shrink-0" aria-hidden="true" /> }))}
            />
          );
        })()}
        {orgTab === 'shop' && (
          <p className="-mt-2 px-1 text-[11px] leading-relaxed text-zinc-500">
            {form.__abas?.on === false
              ? 'As abas do perfil estão desligadas, então estas seções aparecem junto com as demais. A ordem abaixo vale do mesmo jeito.'
              : 'Estas seções aparecem na aba Shop do perfil público. Reordene e mostre ou oculte só o que é da loja, sem mexer no resto.'}
          </p>
        )}

        {/* Posição / alinhamento do layout */}
        {orgTab === 'perfil' && <Block title="Posição do Conteúdo" className="mb-2">
          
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
        </Block>}

        {expandir(blockOrder).filter(x => (orgTab === 'shop') === shopBlocksOf(form.__abas).includes(x)).map(id => {
          const link: any = id.startsWith('link:') ? (form.linksLivres || []).find((l: any) => `link:${l.id}` === id) : undefined;
          if (id === 'linksLivres' && expandir(blockOrder).some(x => x.startsWith('link:'))) return null;
          const cb = isCustomBlockId(id) ? customBlocks.find(b => b.id === fromBlockId(id)) : undefined;
          const def = BLOCK_DEFS.find(b => b.id === id) || (link ? { id, label: link.titulo || 'Link sem título', icon: Link2 } : cb ? { id, label: cb.nome || 'Bloco sem nome', icon: Boxes } : undefined);
          if (!def) return null;
          const isHidden = hiddenBlocks.includes(id);
          const Icon = def.icon;
          const inShop = form.__abas?.on !== false && shopBlocksOf(form.__abas).includes(id);
          return (
            <div
              key={id}
              draggable
              onDragStart={e => e.dataTransfer.setData('blockId', id)}
              onDragOver={e => e.preventDefault()}
              onDrop={e => handleBlockDrop(e.dataTransfer.getData('blockId'), id)}
              className={`flex items-center gap-2 sm:gap-3 p-3 sm:p-4 rounded-2xl border cursor-grab active:cursor-grabbing transition-all ${isHidden ? 'bg-transparent border-white/5 opacity-40' : 'bg-white/5 border-white/8 hover:bg-white/10'}`}
            >
              <GripVertical className="h-4 w-4 text-zinc-700 shrink-0" />
              <div className="h-9 w-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4 text-zinc-400" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-white">{def.label}</span>
                {inShop && <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400"><ShoppingBag className="h-3 w-3" aria-hidden="true" /> Aba Shop</span>}
              </div>
              <select value={form.__blockFx?.[id] || ''} onChange={e => setField('__blockFx', { ...(form.__blockFx || {}), [id]: e.target.value })} aria-label={`Efeito de ${def.label}`} className="min-h-[40px] w-[76px] shrink-0 rounded-lg border border-white/10 bg-zinc-900 px-1 text-[11px] text-zinc-300">
                {FX_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
              <div className="flex shrink-0">
                <button type="button" onClick={() => moveBlock(id, -1)} aria-label={`Mover ${def.label} para cima`} className="h-11 w-8 sm:w-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CC8FF]">
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => moveBlock(id, 1)} aria-label={`Mover ${def.label} para baixo`} className="h-11 w-8 sm:w-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7CC8FF]">
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
              <IosSwitch checked={!isHidden} onChange={() => toggleBlockHidden(id)} label={`Mostrar ${def.label} no perfil`} />
            </div>
          );
        })}

        {/* Campos individuais — mostrar/ocultar cada informação preenchida, para qualquer categoria */}
        {orgTab === 'perfil' && (() => {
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
              <p className="mb-3 text-sm font-bold text-white">Campos Individuais · {catLabel}</p>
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
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">🚨 Modo SOS · {catLabel}</p>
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
          <Block title="Campos de emergência">
            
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
          </Block>
        )}
      </div>
    );

    /* PUBLICAR */
    if (sid === 'publicar') return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
          <p className="text-sm font-bold text-white">🚀 Publicar Perfil</p>
          <p className="text-[11px] text-zinc-500">Configure visibilidade e publique.</p>
        </div>

        {/* Visibility */}
        <Block title="Visibilidade">
  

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
</Block>
        {/* URL */}
        <Block title="URL Pública">
          
          <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2.5 border border-white/5">
            <Globe className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
            <span className="text-xs text-neon-400 font-mono flex-1 truncate">airnext.com.br/u/{product.slug || '...'}</span>
            <button
              onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/u/${product.slug}`); toast.show('Link copiado!', 'success'); }}
              className="text-[10px] text-zinc-500 hover:text-white transition-colors font-bold shrink-0"
            >Copiar</button>
          </div>
        </Block>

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

  const isBiz = cat === 'BUSINESS';

  // Mesmas seções e mesmo quadro do editor do link na bio: grupos Conteúdo / Personalizar / Publicar.
  const STEP_META: Record<string, { hint: string; tint: string; group: string }> = {
    foto: { hint: 'Foto de perfil e capa', tint: '#0ea5e9', group: 'perfil' },
    info: { hint: modernCat ? 'Nome, empresa, categoria e verificação' : 'Nome, descrição e contato', tint: '#8b5cf6', group: 'perfil' },
    sobre: { hint: 'Bio, descrição, serviços e endereço', tint: '#a78bfa', group: 'perfil' },
    visual: { hint: modernCat ? 'Foto, capa, cores, fundo, botões e fontes' : 'Cores, fundo, botões e fontes', tint: '#10b981', group: 'design' },
    social: { hint: 'Redes sociais e links', tint: '#ec4899', group: 'links' },
    links: { hint: 'Todos os links, redes e apps em uma lista só', tint: '#ec4899', group: 'links' },
    blocos: { hint: 'Crie categorias, links e itens do seu jeito', tint: '#a855f7', group: 'links' },
    agendamento: { hint: 'Agendamento inteligente', tint: '#3b82f6', group: 'links' },
    horarios: { hint: 'Horários de atendimento', tint: '#f97316', group: 'links' },
    wifi: { hint: 'Rede e senha do Wi-Fi', tint: '#06b6d4', group: 'links' },
    pix: { hint: 'Chave Pix e QR Code', tint: '#22c55e', group: 'links' },
    shop: { hint: 'Catálogo, promoções e loja', tint: '#14b8a6', group: 'loja' },
    midia: { hint: 'Fotos e vídeos', tint: '#f59e0b', group: 'conteudo' },
    novidades: { hint: 'Promoções e novidades', tint: '#f97316', group: 'conteudo' },
    depoimentos: { hint: 'Avaliações de clientes', tint: '#eab308', group: 'conteudo' },
    sos: { hint: 'Modo de emergência', tint: '#ef4444', group: 'conteudo' },
    organizar: { hint: 'Ordem e blocos do perfil', tint: '#3b82f6', group: 'design' },
    insights: { hint: 'Acessos, cliques e canais deste perfil', tint: '#8b5cf6', group: 'insights' },
    publicar: { hint: 'Link, QR Code e resultados', tint: '#22c55e', group: 'publicar' },
  };
  const frameGroups: FrameGroup[] = [
    { id: 'perfil', label: 'Perfil' },
    { id: 'links', label: 'Links' },
    { id: 'conteudo', label: 'Conteúdo' },
    { id: 'loja', label: 'Loja' },
    { id: 'design', label: 'Design' },
    { id: 'insights', label: 'Insights' },
    { id: 'publicar', label: 'Publicar' },
  ].map(g => ({
    ...g,
    items: activeSteps
      .filter(st => STEP_META[st.id]?.group === g.id)
      .map(st => ({ id: st.id, label: st.label, hint: STEP_META[st.id].hint, icon: st.icon, tint: STEP_META[st.id].tint, })),
  })).filter(g => g.items.length > 0);
  const goStep = (id: string) => { const i = activeSteps.findIndex(st => st.id === id); if (i >= 0) setStep(i); };
  // Rascunho = exatamente o que seria publicado; a prévia o desenha com a página pública real.
  const draftProduct = { ...product, theme, mediaCarousel: mediaItems, profileData: buildProfilePayload() };
  const frameStatus = isSaving ? 'saving' : saveState === 'error' ? 'error' : dirty ? 'dirty' : 'saved';

  return (
    <>
      {/* Image Editor */}
      {imageEditorOpen && (
        <ImageUploadEditor
          initialImage={imageEditorKey === '__wallpaperImage' ? (wallpaper.startsWith('http') || wallpaper.startsWith('data:') ? wallpaper : '') : (['__galeria', '__galeria2', '__vitrine', '__pixQr', '__wifiQr'].includes(imageEditorKey) || imageEditorKey.startsWith('__atracaoImg__') || imageEditorKey.startsWith('__promocaoImg__') || imageEditorKey.startsWith('__noticiaImg__') || imageEditorKey.startsWith('__catalogoImg__') || imageEditorKey.startsWith('__catalogoFoto__') ? '' : form[imageEditorKey] || '')}
          onUploaded={handleImageSave}
          kind={imageEditorKey === 'capa' ? 'cover' : imageEditorKey === 'foto' ? 'avatar' : imageEditorKey === '__wallpaperImage' ? 'wallpaper' : imageEditorKey.startsWith('__galeria') || imageEditorKey === '__vitrine' ? 'gallery' : 'generic'}
          mockup={{
            cover: form.capa || undefined,
            wallpaper: wallpaper && (wallpaper.startsWith('http') || wallpaper.startsWith('data:') || wallpaper.includes('gradient(') || wallpaper.startsWith('#')) ? wallpaper : undefined,
            avatar: form.foto || undefined,
            name: (biz ? form.nomeEmpresa : '') || form.nome || undefined,
            primary: primaryColor,
            avatarShape: normAvatarShape(form.__avatarShape),
            coverH: readProDesign(form).coverH > 0 ? readProDesign(form).coverH + readProDesign(form).coverTop : 0,
            coverBlend: readProDesign(form).coverBlend,
          }}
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


      <EditorFrame
        title={`Meu perfil ${catLabel}`}
        subtitle={catLabel}
        openHref={product.slug ? `/u/${product.slug}` : undefined}
        groups={frameGroups}
        active={currentStep?.id || ''}
        onSelect={goStep}
        actions={(
          <>
            <ResetDesignButton onConfirm={resetDesign} />
            <SaveControl status={frameStatus} onSave={() => void handleSave()} />
          </>
        )}
        previewKind="live"
        renderPreview={({ device }) => <LivePreview product={draftProduct} version={snapshot} device={device} />}
      >
        <Panel title={currentStep?.label || ''} description={STEP_META[currentStep?.id || '']?.hint}>
          {renderStep()}
        </Panel>
      </EditorFrame>
    </>
  );
}