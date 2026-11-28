import { useRef, useState } from 'react';
import { Film, Link2, Loader2, X, ChevronRight } from 'lucide-react';
import { uploadProfileImage, uploadProfileVideo, MAX_VIDEO_MB } from '../../lib/storage';
import { extractVideoPoster, isSupportedVideoLink, getVideoSource } from '../../lib/profileMedia';

interface VideoAddSheetProps {
  open: boolean;
  userId: string;
  onClose: () => void;
  onAdd: (video: { url: string; poster?: string }) => void;
}

/** Folha inferior (estilo iOS) para adicionar vídeo: da galeria do celular ou por link. */
export function VideoAddSheet({ open, userId, onClose, onAdd }: VideoAddSheetProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<null | 'poster' | 'upload'>(null);
  const [showLink, setShowLink] = useState(false);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const close = () => { if (busy) return; setShowLink(false); setLink(''); setError(''); onClose(); };

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    try {
      setBusy('poster');
      const posterData = await extractVideoPoster(file);
      setBusy('upload');
      const { url, error: upErr } = await uploadProfileVideo(file, userId);
      if (!url) { setError(upErr || 'Não foi possível enviar o vídeo.'); return; }
      let poster: string | undefined;
      if (posterData) {
        const r = await uploadProfileImage(posterData, userId, 'poster');
        poster = r.url || undefined;
      }
      onAdd({ url, poster });
      setShowLink(false); setLink(''); onClose();
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const addLink = () => {
    const v = link.trim();
    if (!isSupportedVideoLink(v)) { setError('Link não reconhecido. Use YouTube, Vimeo ou o endereço de um arquivo .mp4.'); return; }
    const src = getVideoSource(v);
    onAdd({ url: v, poster: src.kind === 'youtube' ? src.thumb : undefined });
    setShowLink(false); setLink(''); setError(''); onClose();
  };

  const row = 'flex w-full items-center gap-3.5 px-4 min-h-[64px] text-left active:bg-white/[0.06] transition-colors disabled:opacity-50';

  return (
    <div className="fixed inset-0 z-[250] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Adicionar vídeo">
      <button type="button" aria-label="Fechar" onClick={close} className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" />
      <div className="relative w-full max-w-md rounded-t-[28px] bg-[#1c1c1e] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:rounded-[28px] animate-in slide-in-from-bottom-8 duration-300">
        <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-white/20 sm:hidden" />
        <div className="mb-3 flex items-center justify-between px-1">
          <h3 className="text-[17px] font-semibold text-white">Adicionar vídeo</h3>
          <button type="button" onClick={close} disabled={!!busy} aria-label="Fechar" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-zinc-300 disabled:opacity-40"><X className="h-4 w-4" /></button>
        </div>

        {busy ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-white/[0.05] px-6 py-10 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-ap-link" />
            <p className="text-[17px] font-semibold text-white">{busy === 'poster' ? 'Preparando o vídeo…' : 'Enviando vídeo…'}</p>
            <p className="text-[13px] leading-snug text-zinc-400">Mantenha esta tela aberta até terminar.</p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-white/[0.08] overflow-hidden rounded-2xl bg-white/[0.05]">
              <button type="button" className={row} onClick={() => fileRef.current?.click()}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-ap-btn"><Film className="h-5 w-5 text-ap-btn-fg" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] text-white">Da galeria do celular</span>
                  <span className="block text-[13px] text-zinc-400">MP4, MOV ou WebM · até {MAX_VIDEO_MB} MB</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500" />
              </button>
              <button type="button" className={row} onClick={() => { setShowLink(v => !v); setError(''); }}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#30D158]"><Link2 className="h-5 w-5 text-white" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] text-white">Colar um link</span>
                  <span className="block text-[13px] text-zinc-400">YouTube, Vimeo ou arquivo .mp4</span>
                </span>
                <ChevronRight className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${showLink ? 'rotate-90' : ''}`} />
              </button>
              {showLink && (
                <div className="flex items-center gap-2 p-3">
                  <input
                    value={link} onChange={e => { setLink(e.target.value); setError(''); }}
                    onKeyDown={e => { if (e.key === 'Enter') addLink(); }}
                    inputMode="url" autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false}
                    placeholder="https://youtu.be/…"
                    className="min-w-0 flex-1 rounded-xl bg-white/[0.08] px-4 py-3 text-[16px] text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-ap-btn/60"
                  />
                  <button type="button" onClick={addLink} disabled={!link.trim()} className="min-h-[46px] rounded-xl px-4 text-[15px] font-semibold text-ap-btn-fg disabled:opacity-40 active:opacity-70 bg-ap-btn hover:bg-ap-btn-hover">Adicionar</button>
                </div>
              )}
            </div>
            {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/15 px-4 py-3 text-[13px] leading-snug text-red-200">{error}</p>}
            <button type="button" onClick={close} className="mt-3 min-h-[50px] w-full rounded-2xl bg-white/[0.08] text-[17px] font-semibold text-ap-link active:opacity-70">Cancelar</button>
          </>
        )}
        <input ref={fileRef} type="file" accept="video/mp4,video/quicktime,video/webm,video/*" className="hidden" onChange={e => void pickFile(e.target.files?.[0])} />
      </div>
    </div>
  );
}
