import { useId, useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { SEGMENTS, getSegment } from '../../config/businessSegments';

/** Categorias mais usadas: ficam sempre à vista. O resto aparece só ao pesquisar (lupa). */
const FEATURED: { id: string; label: string }[] = [
  { id: 'cat:empreendedor', label: 'Empreendedor' },
  { id: 'cat:empresario', label: 'Empresário' },
  { id: 'cat:pessoal', label: 'Pessoal' },
  { id: 'cat:autonomo', label: 'Autônomo' },
  { id: 'cat:criador', label: 'Criador de conteúdo digital' },
  { id: 'cat:ia', label: 'Inteligência Artificial' },
];

const fold = (s: string) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

interface Props {
  /** `__segment` (ramo) salvo. */
  segment?: string;
  /** `__categoriaPerfil` (categoria em destaque) salva. */
  categoria?: string;
  onPickSegment: (segmentId: string) => void;
  onPickCategoria: (label: string) => void;
  onClear: () => void;
}

/**
 * Categoria do perfil sem poluir a tela: poucas opções em destaque + uma lupa que pesquisa
 * TODAS (destaques e ramos de atividade). Só mostra resultados enquanto a pessoa digita.
 */
export default function ProfileCategoryPicker({ segment, categoria, onPickSegment, onPickCategoria, onClear }: Props) {
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const inputId = useId();
  const current = getSegment(segment)?.label || categoria || '';

  const results = useMemo(() => {
    const t = fold(q);
    if (!t) return [] as { key: string; label: string; kind: 'cat' | 'seg'; id: string }[];
    const feat = FEATURED.filter(f => fold(f.label).includes(t)).map(f => ({ key: f.id, label: f.label, kind: 'cat' as const, id: f.label }));
    const segs = SEGMENTS.filter(sg => fold(sg.label).includes(t) || (sg.keywords || []).some((k: string) => fold(k).includes(t)))
      .map(sg => ({ key: `seg:${sg.id}`, label: sg.label, kind: 'seg' as const, id: sg.id }));
    return [...feat, ...segs].slice(0, 8);
  }, [q]);

  const choose = (r: { kind: 'cat' | 'seg'; id: string }) => {
    if (r.kind === 'seg') onPickSegment(r.id); else onPickCategoria(r.id);
    setQ(''); setSearching(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Categorias em destaque">
        {FEATURED.map(f => {
          const on = !getSegment(segment) && categoria === f.label;
          return (
            <button key={f.id} type="button" aria-pressed={on} onClick={() => (on ? onClear() : onPickCategoria(f.label))}
              className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold transition-all ${on ? 'border-neon-500/70 bg-neon-500/15 text-white' : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white'}`}>
              {on && <Check className="mr-1 inline h-3.5 w-3.5" aria-hidden />}{f.label}
            </button>
          );
        })}
        <button type="button" onClick={() => setSearching(s => !s)} aria-expanded={searching} aria-label="Pesquisar outras categorias"
          className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all ${searching ? 'border-neon-500/60 bg-neon-500/10 text-white' : 'border-white/10 text-zinc-300 hover:border-white/25 hover:text-white'}`}>
          <Search className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {searching && (
        <div className="space-y-2">
          <label htmlFor={inputId} className="sr-only">Pesquisar categoria</label>
          <input id={inputId} autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Pesquisar: barbearia, clínica, designer…"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-neon-500/60 focus:outline-none" />
          {q && results.length === 0 && <p className="px-1 text-xs text-zinc-500">Nada encontrado. <button type="button" className="font-bold text-zinc-200 underline" onClick={() => { onPickCategoria(q.trim().slice(0, 40)); setQ(''); setSearching(false); }}>Usar “{q.trim().slice(0, 40)}”</button></p>}
          {results.length > 0 && (
            <ul className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
              {results.map(r => (
                <li key={r.key}>
                  <button type="button" onClick={() => choose(r)} className="flex min-h-[44px] w-full items-center justify-between px-3.5 text-left text-sm text-zinc-200 hover:bg-white/[0.06]">
                    <span>{r.label}</span><span className="text-[10px] uppercase tracking-wider text-zinc-500">{r.kind === 'seg' ? 'ramo' : 'destaque'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {current && (
        <p className="flex items-center gap-2 text-xs text-zinc-400">
          Selecionada: <strong className="text-zinc-100">{current}</strong>
          <button type="button" onClick={onClear} aria-label="Remover categoria" className="rounded-full p-1 text-zinc-500 hover:bg-white/10 hover:text-white"><X className="h-3.5 w-3.5" /></button>
        </p>
      )}
    </div>
  );
}
