import { supabase } from "./supabase";

/**
 * Bucket onde as imagens são armazenadas.
 */
const BUCKET = "profile-media";

/**
 * Converte um DataURL (base64) em Blob.
 */
function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, base64] = dataUrl.split(",");

  const mime =
    meta.match(/data:(.*);base64/)?.[1] || "image/jpeg";

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Blob([bytes], {
    type: mime,
  });
}

/**
 * Faz upload de uma imagem para o Supabase Storage.
 */
export async function uploadProfileImage(
  input: string | File,
  userId: string,
  kind: string = "imagem"
): Promise<{ url: string | null; error?: string }> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (!user || authError) {
      return {
        url: null,
        error: "Usuário não autenticado.",
      };
    }

    const blob =
      typeof input === "string"
        ? dataUrlToBlob(input)
        : input;

    const ext = blob.type.includes("png") ? "png" : "jpg";

    const path = `${userId}/${kind}-${Date.now()}.${ext}`;

    const { error: uploadError } =
      await supabase.storage
        .from(BUCKET)
        .upload(path, blob, {
          contentType: blob.type,
          upsert: true,
        });

    if (uploadError) {
      return {
        url: null,
        error: uploadError.message,
      };
    }

    const {
      data: { publicUrl },
    } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(path);

    return {
      url: publicUrl,
    };
  } catch (err: any) {
    console.error(err);

    return {
      url: null,
      error: err?.message || "Erro ao enviar imagem.",
    };
  }
}

/** Limite por vídeo enviado (o plano gratuito do Supabase aceita até 50 MB por arquivo). */
export const MAX_VIDEO_MB = 50;
const VIDEO_MIMES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v'];

/**
 * Envia um vídeo (escolhido na galeria do celular) para o Supabase Storage.
 * Valida tipo e tamanho antes de subir e devolve a URL pública.
 */
export async function uploadProfileVideo(
  file: File,
  userId: string
): Promise<{ url: string | null; error?: string }> {
  try {
    const isVideo = file.type ? VIDEO_MIMES.includes(file.type) || file.type.startsWith('video/') : /\.(mp4|mov|m4v|webm)$/i.test(file.name);
    if (!isVideo) return { url: null, error: 'Escolha um arquivo de vídeo (MP4, MOV ou WebM).' };
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      return { url: null, error: `O vídeo tem ${(file.size / 1048576).toFixed(0)} MB. O limite é ${MAX_VIDEO_MB} MB — grave mais curto ou comprima.` };
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (!user || authError) return { url: null, error: 'Usuário não autenticado.' };

    const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
    const path = `${userId}/video-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
      contentType: file.type || 'video/mp4',
      cacheControl: '31536000',
      upsert: false,
    });
    if (uploadError) return { url: null, error: uploadError.message };

    const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return { url: publicUrl };
  } catch (err: any) {
    console.error(err);
    return { url: null, error: err?.message || 'Erro ao enviar vídeo.' };
  }
}
