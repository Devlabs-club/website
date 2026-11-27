import type { APIRoute } from 'astro';
import { loadGuestHireByToken, loadGuestRecommendations } from '@/lib/guestSearch/guestHire';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function serializeJob(job: any) {
  const raw = typeof job.toObject === 'function' ? job.toObject() : job;
  return {
    ...raw,
    id: String(raw._id),
    _id: String(raw._id),
    title: raw.title || raw.roleTitle,
    roleTitle: raw.roleTitle || raw.title,
    equity: raw.equity || null,
    visa: raw.visa || null,
    equityConfirmed: raw.equityConfirmed === true,
    visaConfirmed: raw.visaConfirmed === true,
  };
}

/** Load guest job + full recommendations (no auth). */
export const GET: APIRoute = async ({ params, request }) => {
  const token = params.token || '';
  if (!token.startsWith('gh_')) return json({ success: false, error: 'Invalid token.' }, 400);

  try {
    const loaded = await loadGuestHireByToken(token);
    if (!loaded) return json({ success: false, error: 'Guest search not found or expired.' }, 404);

    const url = new URL(request.url);
    const lite = url.searchParams.get('lite') === '1';
    const payload: Record<string, unknown> = {
      success: true,
      job: serializeJob(loaded.job),
      guest: true,
    };
    if (!lite) {
      payload.recommendations = await loadGuestRecommendations(loaded.job);
    } else {
      payload.recommendations = [];
    }
    return json(payload);
  } catch (error) {
    console.error('[guest-hire] get failed', error);
    return json({ success: false, error: 'Could not load guest search.' }, 500);
  }
};

export const prerender = false;
