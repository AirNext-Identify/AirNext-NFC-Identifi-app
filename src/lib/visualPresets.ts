/**
 * Temas prontos do Estúdio Visual (estilo Linktree / onne.link).
 *
 * Um modelo é um "look" COMPLETO e já combinado: cores da marca, fundo, fonte, formato dos botões,
 * material do cartão e arredondamento. Um toque aplica tudo junto — por isso nenhuma peça fica
 * desencontrada (botão claro em fundo claro, texto sem contraste etc.).
 *
 * Os textos, botões e apps ficam em AUTOMÁTICO: são derivados do fundo/cores em `resolveProfileColors`.
 */
import type { CardTheme } from './cardThemes';
import type { ThemeMode } from './palette';

export interface VisualPreset {
  id: string;
  nome: string;
  desc: string;
  mode: ThemeMode;
  primary: string;
  secondary: string;
  /** Fundo em CSS (degradê hex) — sempre compatível com `sanitizeCssBackground`. */
  wallpaper: string;
  fontFamily: string;
  /** Classe do botão: 'rounded-full' | 'rounded-2xl' | 'rounded-lg' | 'rounded-none'. */
  buttonStyle: string;
  cardTheme: CardTheme;
  borderRadius: number;
  opacity: number;
  blur: number;
}

const g = (angle: number, a: string, b: string) => `linear-gradient(${angle}deg, ${a} 0%, ${b} 100%)`;

export const VISUAL_PRESETS: VisualPreset[] = [
  { id: 'oceano-noturno', nome: 'Oceano', desc: 'Azul profundo, vidro e brilho suave', mode: 'dark', primary: '#2997ff', secondary: '#5ac8fa', wallpaper: g(160, '#06101f', '#0b2a4a'), fontFamily: 'inter', buttonStyle: 'rounded-2xl', cardTheme: 'glass', borderRadius: 20, opacity: 70, blur: 16 },
  { id: 'grafite', nome: 'Grafite', desc: 'Escuro minimalista, botão claro', mode: 'dark', primary: '#e5e7eb', secondary: '#9ca3af', wallpaper: g(160, '#0a0a0b', '#1c1c1f'), fontFamily: 'manrope', buttonStyle: 'rounded-full', cardTheme: 'minimal', borderRadius: 16, opacity: 80, blur: 0 },
  { id: 'perola', nome: 'Pérola', desc: 'Claro, limpo e elegante', mode: 'light', primary: '#111827', secondary: '#6b7280', wallpaper: g(160, '#ffffff', '#eef2f7'), fontFamily: 'dm-sans', buttonStyle: 'rounded-2xl', cardTheme: 'solid', borderRadius: 18, opacity: 90, blur: 0 },
  { id: 'nuvem', nome: 'Nuvem', desc: 'Céu claro com vidro fosco', mode: 'light', primary: '#2563eb', secondary: '#0ea5e9', wallpaper: g(160, '#f0f7ff', '#dbeafe'), fontFamily: 'plus-jakarta', buttonStyle: 'rounded-full', cardTheme: 'frosted', borderRadius: 24, opacity: 70, blur: 20 },
  { id: 'aurora', nome: 'Aurora', desc: 'Roxo e ciano com borda em degradê', mode: 'dark', primary: '#8b5cf6', secondary: '#22d3ee', wallpaper: g(150, '#0f0a2a', '#1e1b4b'), fontFamily: 'sora', buttonStyle: 'rounded-2xl', cardTheme: 'aurora', borderRadius: 22, opacity: 70, blur: 18 },
  { id: 'por-do-sol', nome: 'Pôr do sol', desc: 'Laranja e rosa quentes', mode: 'brand', primary: '#f97316', secondary: '#ec4899', wallpaper: g(160, '#ea580c', '#9d174d'), fontFamily: 'poppins', buttonStyle: 'rounded-full', cardTheme: 'frosted', borderRadius: 24, opacity: 60, blur: 20 },
  { id: 'vinho', nome: 'Vinho', desc: 'Sofisticado, serifa e contorno', mode: 'dark', primary: '#fb7185', secondary: '#fda4af', wallpaper: g(160, '#1c0a10', '#4c0519'), fontFamily: 'playfair', buttonStyle: 'rounded-lg', cardTheme: 'outline', borderRadius: 12, opacity: 80, blur: 0 },
  { id: 'ouro', nome: 'Ouro', desc: 'Preto com dourado, premium', mode: 'dark', primary: '#d4a017', secondary: '#fbbf24', wallpaper: g(160, '#0a0a0a', '#1c1917'), fontFamily: 'fraunces', buttonStyle: 'rounded-lg', cardTheme: 'outline', borderRadius: 10, opacity: 85, blur: 0 },
  { id: 'natureza', nome: 'Natureza', desc: 'Verde profundo e calmo', mode: 'dark', primary: '#34d399', secondary: '#a7f3d0', wallpaper: g(160, '#04201a', '#0b3b2e'), fontFamily: 'outfit', buttonStyle: 'rounded-2xl', cardTheme: 'glass', borderRadius: 20, opacity: 70, blur: 14 },
  { id: 'candy', nome: 'Candy', desc: 'Rosa e lilás leves e divertidos', mode: 'light', primary: '#db2777', secondary: '#a855f7', wallpaper: g(160, '#fff1f6', '#f5e8ff'), fontFamily: 'urbanist', buttonStyle: 'rounded-full', cardTheme: 'gradient', borderRadius: 28, opacity: 80, blur: 8 },
  { id: 'corporativo', nome: 'Corporativo', desc: 'Sóbrio, azul-marinho e reto', mode: 'light', primary: '#1e3a8a', secondary: '#2563eb', wallpaper: g(160, '#f8fafc', '#e2e8f0'), fontFamily: 'inter', buttonStyle: 'rounded-lg', cardTheme: 'solid', borderRadius: 12, opacity: 95, blur: 0 },
  { id: 'areia', nome: 'Areia', desc: 'Tons quentes e naturais', mode: 'light', primary: '#92400e', secondary: '#d97706', wallpaper: g(160, '#fffbeb', '#fde8c8'), fontFamily: 'fraunces', buttonStyle: 'rounded-2xl', cardTheme: 'minimal', borderRadius: 16, opacity: 85, blur: 0 },
  { id: 'lavanda', nome: 'Lavanda', desc: 'Lilás suave, botão em pílula', mode: 'light', primary: '#7c3aed', secondary: '#a78bfa', wallpaper: g(160, '#f5f3ff', '#ddd6fe'), fontFamily: 'plus-jakarta', buttonStyle: 'rounded-full', cardTheme: 'solid', borderRadius: 26, opacity: 90, blur: 0 },
  { id: 'menta', nome: 'Menta', desc: 'Verde fresco e leve', mode: 'light', primary: '#047857', secondary: '#10b981', wallpaper: g(160, '#ecfdf5', '#bbf7d0'), fontFamily: 'outfit', buttonStyle: 'rounded-2xl', cardTheme: 'solid', borderRadius: 20, opacity: 90, blur: 0 },
  { id: 'neon', nome: 'Neon', desc: 'Preto com verde-limão, contorno', mode: 'dark', primary: '#a3e635', secondary: '#bef264', wallpaper: g(160, '#050505', '#111111'), fontFamily: 'space-grotesk', buttonStyle: 'rounded-lg', cardTheme: 'outline', borderRadius: 12, opacity: 85, blur: 0 },
  { id: 'preto-branco', nome: 'Preto & Branco', desc: 'Contraste máximo, sem curvas', mode: 'dark', primary: '#ffffff', secondary: '#a1a1aa', wallpaper: '#000000', fontFamily: 'space-grotesk', buttonStyle: 'rounded-none', cardTheme: 'outline', borderRadius: 0, opacity: 90, blur: 0 },
];
