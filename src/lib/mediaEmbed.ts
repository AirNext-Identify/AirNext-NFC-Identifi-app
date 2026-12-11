/**
 * Players embutidos (banner) para links de música e vídeo.
 *
 * `getEmbed(url)` reconhece YouTube, Spotify, Apple Music, SoundCloud, Deezer e Vimeo e devolve
 * o endereço do player oficial. Segurança: a URL do iframe é SEMPRE montada aqui a partir de
 * identificadores validados por regex (nunca repassamos o texto digitado pelo cliente), então um link
 * malicioso não consegue virar um iframe qualquer.
 */
import { getVideoSource } from './profileMedia';

export type EmbedProvider = 'youtube' | 'spotify' | 'applemusic' | 'soundcloud' | 'deezer' | 'vimeo';

export interface EmbedInfo {
  provider: EmbedProvider;
  /** Nome para exibir no selo ("Spotify", "YouTube"…). */
  label: string;
  /** Cor da marca (fundo do banner quando não há capa). */
  color: string;
  /** "Ouvir" ou "Assistir". */
  verb: 'Ouvir' | 'Assistir';
  /** Endereço do iframe (sem autoplay; o autoplay é acrescentado só depois do toque). */
  src: string;
  /** Altura fixa do player em px; `null` = proporção 16:9. */
  height: number | null;
  /** Capa conhecida sem precisar de rede (só YouTube). */
  thumb?: string;
  /** Tocar com um toque (facade) → true; carregar direto → false (players de áudio exigem o toque no próprio player). */
  facade: boolean;
  /** Tipo do conteúdo, quando faz sentido ("álbum", "playlist"…). */
  kind?: string;
}

const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;

function parseUrl(raw: string): URL | null {
  try {
    const u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null;
  } catch { return null; }
}

const host = (u: URL) => u.hostname.toLowerCase().replace(/^www\./, '');

function spotify(u: URL): EmbedInfo | null {
  // open.spotify.com/[intl-pt/]album/ID | /user/x/playlist/ID | /embed/track/ID
  const parts = u.pathname.split('/').filter(Boolean).filter(p => !/^intl-[a-z]{2}(-[a-z]{2})?$/i.test(p) && p !== 'embed');
  const types = ['track', 'album', 'playlist', 'artist', 'episode', 'show'] as const;
  const i = parts.findIndex(p => (types as readonly string[]).includes(p));
  if (i < 0 || !SPOTIFY_ID.test(parts[i + 1] || '')) return null;
  const type = parts[i] as (typeof types)[number];
  const compact = type === 'track' || type === 'episode';
  const names: Record<string, string> = { track: 'música', album: 'álbum', playlist: 'playlist', artist: 'artista', episode: 'episódio', show: 'podcast' };
  return {
    provider: 'spotify', label: 'Spotify', color: '#1db954', verb: 'Ouvir',
    src: `https://open.spotify.com/embed/${type}/${parts[i + 1]}?utm_source=generator&theme=0`,
    height: compact ? 152 : 480, facade: false, kind: names[type],
  };
}

function youtube(raw: string, u: URL): EmbedInfo | null {
  const h = host(u);
  const isYt = h === 'youtu.be' || h.endsWith('youtube.com') || h.endsWith('youtube-nocookie.com');
  if (!isYt) return null;
  const channel = u.pathname.match(/^\/channel\/UC([\w-]{22})/);
  const list = u.searchParams.get('list') || (channel ? `UU${channel[1]}` : null);
  const playlist = list && /^[\w-]{10,64}$/.test(list) ? list : '';
  const v = getVideoSource(u.toString());
  if (v.kind === 'youtube') {
    return {
      provider: 'youtube', label: h.startsWith('music.') ? 'YouTube Music' : 'YouTube', color: '#ff0000', verb: 'Assistir',
      src: `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&playsinline=1&modestbranding=1${playlist ? `&list=${playlist}` : ''}`,
      height: null, thumb: v.thumb, facade: true, kind: playlist ? 'playlist' : undefined,
    };
  }
  if (playlist && (channel || u.pathname.startsWith('/playlist'))) {
    return {
      provider: 'youtube', label: h.startsWith('music.') ? 'YouTube Music' : 'YouTube', color: '#ff0000', verb: 'Assistir',
      src: `https://www.youtube-nocookie.com/embed/videoseries?list=${playlist}&rel=0&playsinline=1`,
      height: null, facade: true, kind: 'playlist',
    };
  }
  return null;
}

function apple(u: URL): EmbedInfo | null {
  if (host(u) !== 'music.apple.com') return null;
  const path = u.pathname.replace(/\/+$/, '');
  // /br/album/nome/123456 | /br/playlist/nome/pl.xxxx | ?i=TRACKID
  if (!/^\/[a-z]{2}\/(album|playlist|song|artist)\/[\w%.\-]+(\/[\w.\-]+)?$/i.test(path)) return null;
  const song = /\/song\//i.test(path) || !!u.searchParams.get('i');
  const i = u.searchParams.get('i');
  return {
    provider: 'applemusic', label: 'Apple Music', color: '#fa243c', verb: 'Ouvir',
    src: `https://embed.music.apple.com${path}${i && /^\d+$/.test(i) ? `?i=${i}` : ''}`,
    height: song ? 175 : 450, facade: false, kind: /playlist/i.test(path) ? 'playlist' : /album/i.test(path) ? 'álbum' : undefined,
  };
}

function soundcloud(u: URL): EmbedInfo | null {
  if (host(u) !== 'soundcloud.com') return null;
  const parts = u.pathname.split('/').filter(Boolean);
  if (parts.length < 2 || !parts.every(p => /^[\w%.\-]+$/.test(p))) return null;
  const clean = `https://soundcloud.com/${parts.join('/')}`;
  return {
    provider: 'soundcloud', label: 'SoundCloud', color: '#ff5500', verb: 'Ouvir',
    src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(clean)}&color=%23ff5500&auto_play=false&hide_related=true&show_comments=false&visual=true`,
    height: parts[1] === 'sets' ? 380 : 300, facade: false,
  };
}

function deezer(u: URL): EmbedInfo | null {
  if (host(u) !== 'deezer.com') return null;
  const m = u.pathname.match(/\/(album|track|playlist|artist|episode|show)\/(\d{1,12})\/?$/);
  if (!m) return null;
  return {
    provider: 'deezer', label: 'Deezer', color: '#a238ff', verb: 'Ouvir',
    src: `https://widget.deezer.com/widget/dark/${m[1]}/${m[2]}`,
    height: m[1] === 'track' ? 150 : 300, facade: false, kind: m[1] === 'album' ? 'álbum' : m[1] === 'playlist' ? 'playlist' : undefined,
  };
}

function vimeo(u: URL): EmbedInfo | null {
  if (!host(u).endsWith('vimeo.com')) return null;
  const v = getVideoSource(u.toString());
  if (v.kind !== 'vimeo') return null;
  return {
    provider: 'vimeo', label: 'Vimeo', color: '#1ab7ea', verb: 'Assistir',
    src: v.embed.replace('autoplay=1&', ''), height: null, facade: true,
  };
}

/** Devolve o player para o link, ou `null` se o link não puder virar banner (fica como botão normal). */
export function getEmbed(raw: string | undefined | null): EmbedInfo | null {
  const v = (raw || '').trim();
  if (!v) return null;
  const u = parseUrl(v);
  if (!u) return null;
  const h = host(u);
  if (h === 'open.spotify.com' || h === 'play.spotify.com' || h === 'embed.spotify.com' || h === 'spotify.com') return spotify(u);
  if (h === 'youtu.be' || h.endsWith('youtube.com') || h.endsWith('youtube-nocookie.com')) return youtube(v, u);
  if (h === 'music.apple.com') return apple(u);
  if (h === 'soundcloud.com') return soundcloud(u);
  if (h === 'deezer.com') return deezer(u);
  if (h.endsWith('vimeo.com')) return vimeo(u);
  return null;
}

/** Acrescenta autoplay ao iframe depois que a pessoa tocou no banner. */
export function withAutoplay(src: string): string {
  return `${src}${src.includes('?') ? '&' : '?'}autoplay=1`;
}

/**
 * Dica para o editor: link do Spotify que NÃO vira player (e o motivo), ou '' se está tudo certo / não é Spotify.
 * Links curtos (spotify.link) e de perfil de usuário não têm player oficial.
 */
export function spotifyHint(raw: string | undefined | null): string {
  const v = (raw || '').trim();
  if (!v || !/spotify/i.test(v) || getEmbed(v)) return '';
  if (/spotify\.link|spoti\.fi/i.test(v)) return 'Link curto do Spotify não vira player. Abra o link no navegador e copie o endereço open.spotify.com/playlist/… da barra.';
  if (/\/user\/[^/]+\/?(\?|$)/i.test(v)) return 'Perfil de usuário do Spotify não tem player. Use o link de uma playlist, álbum, artista ou podcast.';
  return 'Não reconheci esse link do Spotify. Use o link de uma playlist, álbum, música, artista ou podcast (Compartilhar → Copiar link).';
}
