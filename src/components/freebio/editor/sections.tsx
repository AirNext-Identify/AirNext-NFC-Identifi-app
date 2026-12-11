import { BarChart3, Camera, Clock, LayoutGrid, Link2, MousePointerClick, Palette, Type, UserRound, type LucideIcon } from 'lucide-react';

import { hasCustomDesign } from '../../../lib/bioDesign';
import { resolveLayout, type FreeBioData } from '../../../lib/freeBio';
import { visibleBioLinks } from '../../../lib/appsCatalog';

/**
 * Arquitetura do editor: quatro abas (Perfil, Links, Design, Publicar), nove seções independentes.
 *   Perfil   → quem é a pessoa
 *   Links    → o que a pessoa oferece (links, horário)
 *   Design   → como aparece (aparência, botões, layout, foto, tipografia)
 *   Publicar → compartilhar e acompanhar
 * Cada seção tem uma regra de "concluída" que aparece como ✓ no menu.
 */
export type SectionId = 'perfil' | 'links' | 'horarios' | 'aparencia' | 'botoes' | 'layout' | 'foto' | 'tipografia' | 'publicar';

export interface SectionDef {
  id: SectionId;
  label: string;
  /** Linha curta abaixo do nome, no menu. */
  hint: string;
  icon: LucideIcon;
  /** Cor do ícone no menu. */
  tint: string;
  /** Como a seção vira "concluída" (para o texto de ajuda). */
  doneWhen: string;
}

export interface SectionGroup { id: string; label: string; items: SectionDef[] }

export const SECTION_GROUPS: SectionGroup[] = [
  {
    id: 'perfil', label: 'Perfil', items: [
      { id: 'perfil', label: 'Perfil', hint: 'Foto, nome e bio', icon: UserRound, tint: '#0ea5e9', doneWhen: 'Tem nome e foto (ou logo)' },
    ],
  },
  {
    id: 'links', label: 'Links', items: [
      { id: 'links', label: 'Links e apps', hint: 'Seus botões', icon: Link2, tint: '#8b5cf6', doneWhen: 'Tem ao menos 1 link válido' },
      { id: 'horarios', label: 'Horário', hint: 'Atendimento e aberto agora', icon: Clock, tint: '#06b6d4', doneWhen: 'Horário ligado' },
    ],
  },
  {
    id: 'design', label: 'Design', items: [
      { id: 'aparencia', label: 'Aparência', hint: 'Fundo, cores e temas', icon: Palette, tint: '#ec4899', doneWhen: 'Escolheu cores, fundo ou imagem' },
      { id: 'botoes', label: 'Botões', hint: 'Estilo, cor e sombra', icon: MousePointerClick, tint: '#f97316', doneWhen: 'Ajustou o estilo dos botões' },
      { id: 'layout', label: 'Layout', hint: 'Como os links se organizam', icon: LayoutGrid, tint: '#10b981', doneWhen: 'Escolheu outro layout' },
      { id: 'foto', label: 'Foto do perfil', hint: 'Forma e tamanho', icon: Camera, tint: '#f59e0b', doneWhen: 'Ajustou a foto' },
      { id: 'tipografia', label: 'Tipografia', hint: 'Fontes e tamanhos', icon: Type, tint: '#3b82f6', doneWhen: 'Escolheu fontes ou tamanho' },
    ],
  },
  {
    id: 'publicar', label: 'Publicar', items: [
      { id: 'publicar', label: 'Link e resultados', hint: 'Compartilhar e acompanhar', icon: BarChart3, tint: '#22c55e', doneWhen: 'Perfil e links prontos' },
    ],
  },
];

export const SECTIONS: SectionDef[] = SECTION_GROUPS.flatMap(g => g.items);
export const isSectionId = (v: string): v is SectionId => SECTIONS.some(s => s.id === v);

/** Regra de "seção concluída" — só olha os dados, sem custo. */
export function sectionDone(id: SectionId, data: FreeBioData): boolean {
  const layout = resolveLayout(data);
  const d = layout.design;
  switch (id) {
    case 'perfil': return !!data.nome?.trim() && !!(data.foto || d.nameImage);
    case 'links': return visibleBioLinks(data.linksLivres).length > 0;
    case 'horarios': return !!data.__layout?.hours?.enabled;
    case 'aparencia': return !!(data.__palette?.auto || data.__wallpaper || d.bgImage);
    case 'botoes': return !!(data.__buttonColor || data.__buttonStyle) || hasCustomDesign(d, ['btnFill', 'btnShadow', 'btnText', 'btnShadowColor', 'surfaceOpacity']);
    case 'layout': return layout.links !== 'list' || hasCustomDesign(d, ['spacing', 'socials', 'cover']) || !!data.__layout?.secondary;
    case 'foto': return layout.photo !== 'round' || hasCustomDesign(d, ['showPhoto', 'photoSize', 'photoBorder']);
    case 'tipografia': return hasCustomDesign(d, ['fontTitle', 'fontBody', 'textSize', 'titleWeight', 'upperCargo']);
    case 'publicar': return sectionDone('perfil', data) && sectionDone('links', data);
  }
}
