import { isVideoUrl } from './media';

export interface ProfileMediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  caption?: string;
  /** Capa do vídeo (frame extraído no envio ou miniatura do YouTube). */
  poster?: string;
}

export type VideoSource =
  | { kind: 'youtube'; id: string; embed: string; thumb: string }
  | { kind: 'vimeo'; id: string; embed: string; thumb?: undefined }
  | { kind: 'file'; src: string }
  | { kind: 'link'; src: string };

/** Descobre de onde vem o vídeo: YouTube, Vimeo, arquivo (.mp4/.webm/.mov) ou link genérico. */
export function getVideoSource(url: string): VideoSource {
  const u = (url || '').trim();
  const yt = u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  if (yt) {
    return {
      kind: 'youtube', id: yt[1],
      embed: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0&playsinline=1&modestbranding=1`,
      thumb: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`,
    };
  }
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-f0-9]+))?/i);
  if (vm) {
    return { kind: 'vimeo', id: vm[1], embed: `https://player.vimeo.com/video/${vm[1]}?autoplay=1&playsinline=1${vm[2] ? `&h=${vm[2]}` : ''}` };
  }
  if (isVideoUrl(u)) return { kind: 'file', src: u };
  return { kind: 'link', src: u };
}

/** Imagem de capa a exibir para um item de vídeo (pode não existir). */
export function videoPosterOf(item: { url: string; poster?: string }): string | undefined {
  if (item.poster) return item.poster;
  const s = getVideoSource(item.url);
  return s.kind === 'youtube' ? s.thumb : undefined;
}

/** O link informado pode virar um vídeo no perfil? */
export function isSupportedVideoLink(url: string): boolean {
  if (!/^https?:\/\//i.test(url.trim())) return false;
  return getVideoSource(url).kind !== 'link';
}

/** Captura um quadro do vídeo escolhido para servir de capa (data URL JPEG). Falha em silêncio → null. */
export function extractVideoPoster(file: File, maxWidth = 960): Promise<string | null> {
  return new Promise(resolve => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    let done = false;
    const finish = (v: string | null) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
      resolve(v);
    };
    const timer = window.setTimeout(() => finish(null), 8000);
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.onerror = () => finish(null);
    video.onloadedmetadata = () => {
      const t = Number.isFinite(video.duration) ? Math.min(1, video.duration / 2) : 0.1;
      video.currentTime = Math.max(0.05, t);
    };
    video.onseeked = () => {
      try {
        const w = Math.min(maxWidth, video.videoWidth || maxWidth);
        const h = Math.round(w * ((video.videoHeight || 9) / (video.videoWidth || 16)));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d')?.drawImage(video, 0, 0, w, h);
        finish(canvas.toDataURL('image/jpeg', 0.82));
      } catch { finish(null); }
    };
    video.src = objectUrl;
  });
}
