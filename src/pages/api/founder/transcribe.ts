import type { APIRoute } from 'astro';
import { errorJson, okJson, resolveFounderIdentity } from '@/lib/founderAgent/service';
import { hasOpenRouterConfig, transcribeOpenRouterAudio } from '@/lib/openrouter';

const MAX_AUDIO_BYTES = 4.5 * 1024 * 1024; // stay under typical body limits
const ALLOWED_FORMATS = new Set(['webm', 'mp4', 'm4a', 'ogg', 'wav', 'mp3', 'mpeg', 'flac', 'aac']);

function formatFromMime(mime: string): string {
  const lower = mime.toLowerCase();
  if (lower.includes('webm')) return 'webm';
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('wav')) return 'wav';
  if (lower.includes('mpeg') || lower.includes('mp3')) return 'mp3';
  if (lower.includes('mp4') || lower.includes('m4a')) return 'mp4';
  if (lower.includes('flac')) return 'flac';
  if (lower.includes('aac')) return 'aac';
  return '';
}

/** Voice-typing fallback for browsers without Google/Apple Web Speech (Arc, Brave, …). */
export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const identity = await resolveFounderIdentity(request, locals);
    if ('error' in identity) return errorJson(identity.error, identity.status);
    if (!hasOpenRouterConfig()) {
      return errorJson('Voice transcription is not configured on this server.', 503);
    }

    const contentType = request.headers.get('content-type') || '';
    let audioBase64 = '';
    let format = '';

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('audio');
      if (!(file instanceof File)) return errorJson('audio file is required', 400);
      if (file.size <= 0) return errorJson('audio file is empty', 400);
      if (file.size > MAX_AUDIO_BYTES) return errorJson('audio file is too large', 413);
      const buffer = Buffer.from(await file.arrayBuffer());
      audioBase64 = buffer.toString('base64');
      format = formatFromMime(file.type) || String(form.get('format') || '').toLowerCase() || 'webm';
    } else {
      const body = await request.json().catch(() => ({}));
      audioBase64 = typeof body?.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      format = typeof body?.format === 'string' ? body.format.trim().toLowerCase() : '';
      if (!audioBase64) return errorJson('audioBase64 is required', 400);
      // rough size check on base64 payload
      if (audioBase64.length > MAX_AUDIO_BYTES * 1.4) return errorJson('audio file is too large', 413);
    }

    format = format.replace(/^\./, '');
    if (!ALLOWED_FORMATS.has(format)) {
      return errorJson(`unsupported audio format: ${format || 'unknown'}`, 400);
    }

    const text = await transcribeOpenRouterAudio({
      audioBase64,
      format,
      language: 'en',
    });

    return okJson({ text });
  } catch (error) {
    console.error('[founder/transcribe] failed', error);
    return errorJson(error instanceof Error ? error.message : 'Transcription failed', 500);
  }
};

export const prerender = false;
