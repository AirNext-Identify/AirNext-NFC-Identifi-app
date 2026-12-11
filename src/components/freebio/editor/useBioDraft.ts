import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAuth } from '../../../contexts/AuthContext';
import { useToast } from '../../Toast';
import { uploadProfileImage } from '../../../lib/storage';
import { withTimeout } from '../../../lib/async';
import { compactDesign, type BioDesign } from '../../../lib/bioDesign';
import { isProBio, maxBioLinks, pickFreeBioData, type FreeBioData, type FreeBioLayout } from '../../../lib/freeBio';

export type SaveStatus = 'saved' | 'dirty' | 'saving' | 'error';

/** Espera sem digitar antes de salvar sozinho. */
const AUTOSAVE_MS = 1200;

/** Dados prontos para gravar: só o que o plano permite, e o design sem valores padrão. */
export function cleanForSave(d: FreeBioData, pro: boolean): FreeBioData {
  const layout = d.__layout ? { ...d.__layout, design: compactDesign(d.__layout.design || {}) } : undefined;
  if (layout && Object.keys(layout.design || {}).length === 0) delete layout.design;
  return pickFreeBioData({ ...d, __layout: layout }, pro);
}

export interface BioDraft {
  data: FreeBioData;
  set: (patch: Partial<FreeBioData>) => void;
  setData: React.Dispatch<React.SetStateAction<FreeBioData>>;
  setLayout: (patch: Partial<FreeBioLayout>) => void;
  setDesign: (patch: Partial<BioDesign>) => void;
  /** Volta cores, fundo, botões, layout e fontes ao padrão, sem apagar o conteúdo. */
  resetAppearance: () => void;
  status: SaveStatus;
  lastSavedAt: Date | null;
  saveNow: () => Promise<void>;
  pro: boolean;
  maxLinks: number;
  /** Envia uma imagem e devolve a URL (ou undefined se falhar). `busy` diz qual está subindo. */
  upload: (file: File | undefined, kind: string) => Promise<string | undefined>;
  busy: string;
}

/**
 * Rascunho do link na bio com salvamento automático.
 * - `status`: saved / dirty / saving / error (para o indicador do topo).
 * - salva sozinho ~1,2 s depois da última alteração, ao esconder a aba e ao sair da página;
 * - nunca dispara duas gravações ao mesmo tempo (uma fila de 1);
 * - avisa se tentar fechar a aba com alterações ainda não gravadas.
 */
export function useBioDraft(product: any): BioDraft {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const pro = isProBio(product);
  const maxLinks = maxBioLinks(pro);

  const [data, setData] = useState<FreeBioData>(() => pickFreeBioData(product.profileData, pro));
  const savedJson = useRef(JSON.stringify(cleanForSave(pickFreeBioData(product.profileData, pro), pro)));
  const [status, setStatus] = useState<SaveStatus>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [busy, setBusy] = useState('');

  const dataRef = useRef(data);
  dataRef.current = data;
  const updateRef = useRef(updateProfile);
  updateRef.current = updateProfile;
  const inflight = useRef(false);
  const queued = useRef(false);

  const currentJson = useMemo(() => JSON.stringify(cleanForSave(data, pro)), [data, pro]);
  const dirty = currentJson !== savedJson.current;

  const saveNow = useCallback(async () => {
    if (inflight.current) { queued.current = true; return; }
    const payload = cleanForSave(dataRef.current, pro);
    const json = JSON.stringify(payload);
    if (json === savedJson.current) { setStatus('saved'); return; }
    inflight.current = true;
    setStatus('saving');
    let ok = false;
    try {
      const r = await withTimeout(updateRef.current(product.id, payload));
      ok = !!r?.ok;
    } catch (e) {
      // rede caiu ou a gravação estourou o tempo: libera a fila para o próximo toque em Salvar funcionar
      console.error('Falha ao salvar o link na bio:', e);
    } finally {
      inflight.current = false;
    }
    if (!ok) { queued.current = false; setStatus('error'); return; }
    savedJson.current = json;
    setLastSavedAt(new Date());
    const now = JSON.stringify(cleanForSave(dataRef.current, pro));
    if (now !== json || queued.current) { queued.current = false; setStatus('dirty'); void saveNow(); return; }
    setStatus('saved');
  }, [pro, product.id]);

  // Marca "não salvo" assim que algo muda e agenda o salvamento automático.
  // Uma nova edição depois de um erro também limpa o erro e tenta de novo.
  useEffect(() => {
    if (!dirty) return;
    setStatus(s => (s === 'saving' ? s : 'dirty'));
    const id = window.setTimeout(() => { void saveNow(); }, AUTOSAVE_MS);
    return () => window.clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentJson]);

  // Salva ao esconder a aba / sair, e avisa se ainda há algo pendente.
  useEffect(() => {
    const flush = () => { if (document.visibilityState === 'hidden') void saveNow(); };
    const warn = (e: BeforeUnloadEvent) => {
      if (JSON.stringify(cleanForSave(dataRef.current, pro)) !== savedJson.current) { e.preventDefault(); e.returnValue = ''; }
    };
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('beforeunload', warn);
    return () => {
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('beforeunload', warn);
      // saiu do editor (troca de rota): grava o que faltou
      void saveNow();
    };
  }, [saveNow, pro]);

  const set = useCallback((patch: Partial<FreeBioData>) => setData(d => ({ ...d, ...patch })), []);
  const setLayout = useCallback((patch: Partial<FreeBioLayout>) => setData(d => ({ ...d, __layout: { ...(d.__layout || {}), ...patch } })), []);
  const setDesign = useCallback((patch: Partial<BioDesign>) => setData(d => ({
    ...d,
    __layout: { ...(d.__layout || {}), design: { ...(d.__layout?.design || {}), ...patch } },
  })), []);

  const resetAppearance = useCallback(() => setData(d => {
    const n: FreeBioData = { ...d };
    delete n.__primaryColor; delete n.__secondaryColor; delete n.__wallpaper;
    delete n.__buttonColor; delete n.__buttonStyle; delete n.__palette; delete n.__layout;
    // horário e apps secundários são conteúdo, não aparência: continuam
    const { hours, secondary } = d.__layout || {};
    if (hours || secondary) n.__layout = { ...(hours ? { hours } : {}), ...(secondary ? { secondary } : {}) };
    return n;
  }), []);

  const upload = useCallback(async (file: File | undefined, kind: string) => {
    if (!file || !user) return undefined;
    if (!file.type.startsWith('image/')) { toast.show('Escolha um arquivo de imagem.', 'error'); return undefined; }
    if (file.size > 8 * 1024 * 1024) { toast.show('A imagem deve ter até 8 MB.', 'error'); return undefined; }
    setBusy(kind);
    const r = await uploadProfileImage(file, user.id, kind);
    setBusy('');
    if (!r.url) { toast.show(r.error || 'Falha no envio da imagem.', 'error'); return undefined; }
    return r.url;
  }, [user, toast]);

  return { data, set, setData, setLayout, setDesign, resetAppearance, status, lastSavedAt, saveNow, pro, maxLinks, upload, busy };
}
