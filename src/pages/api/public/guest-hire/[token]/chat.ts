import type { APIRoute } from 'astro';
import FounderChatSession from '@/models/founder/FounderChatSession';
import FounderChatMessage from '@/models/founder/FounderChatMessage';
import { loadGuestHireByToken } from '@/lib/guestSearch/guestHire';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Guest chat history. Further messages require signup. */
export const GET: APIRoute = async ({ params }) => {
  const token = params.token || '';
  const loaded = await loadGuestHireByToken(token);
  if (!loaded) return json({ success: false, error: 'Guest search not found or expired.' }, 404);

  const session = await FounderChatSession.findOne({
    jobId: loaded.job._id,
    founderEmail: loaded.identity.email,
  }).lean();

  const history = session
    ? await FounderChatMessage.find({
        sessionId: (session as any)._id,
        role: { $in: ['founder', 'assistant'] },
      })
        .sort({ createdAt: 1 })
        .limit(80)
        .lean()
    : [];

  return json({
    success: true,
    session: session
      ? { id: String((session as any)._id), jobId: String(loaded.job._id) }
      : null,
    history: history.map((m: any) => ({
      role: m.role,
      content: m.content,
    })),
    guest: true,
    requiresSignupForNextMessage: true,
  });
};

/**
 * Any additional guest chat turn is gated — return signup required.
 * First search already ran at start; refinements need an account.
 */
export const POST: APIRoute = async ({ params }) => {
  const token = params.token || '';
  const loaded = await loadGuestHireByToken(token);
  if (!loaded) return json({ success: false, error: 'Guest search not found or expired.' }, 404);

  return json({
    success: false,
    code: 'SIGNUP_REQUIRED',
    error: 'Create a free account to keep refining and save this search.',
    signupHref: `/auth/signup?redirect=${encodeURIComponent(
      `/auth/select-role?redirect=${encodeURIComponent(`/founder/home?guestHire=${token}`)}`
    )}`,
  }, 401);
};

export const prerender = false;
