import type { APIRoute } from 'astro';
import { isGuestSearchEnabled } from '@/lib/featureFlags';
import { runtimeEnvFromLocals } from '@/lib/workosEnv';
import { checkGuestSearchRateLimit, hashIp } from '@/lib/guestSearch/rateLimit';
import { GUEST_HIRE_COOKIE, startGuestHire } from '@/lib/guestSearch/guestHire';

function json(body: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function clientIp(request: Request) {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

/** Start a real guest hire search and redirect into the founder agent workspace. */
export const POST: APIRoute = async ({ request, locals }) => {
  const runtime = runtimeEnvFromLocals(locals);
  if (!isGuestSearchEnabled(runtime)) {
    return json({ success: false, error: 'Guest search is temporarily unavailable.' }, 503);
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (!query) return json({ success: false, error: 'Describe who you want to hire.' }, 400);
  if (query.length > 2000) return json({ success: false, error: 'Keep your request under 2000 characters.' }, 400);

  const ipHash = hashIp(clientIp(request));
  const limit = checkGuestSearchRateLimit(`guest_hire_ip:${ipHash}`, 40);
  if (!limit.ok) {
    return json(
      { success: false, error: 'Too many searches. Try again later.', code: 'RATE_LIMITED' },
      429,
      { 'Retry-After': String(limit.retryAfterSec) }
    );
  }

  try {
    const started = Date.now();
    const result = await startGuestHire(query, ipHash);
    console.info('[guest-hire] start', {
      jobId: result.jobId,
      elapsed_ms: Date.now() - started,
    });
    const maxAge = 7 * 24 * 60 * 60;
    return json(
      {
        success: true,
        token: result.token,
        jobId: result.jobId,
        searchId: result.searchId,
        next: result.next,
      },
      200,
      {
        'Set-Cookie': `${GUEST_HIRE_COOKIE}=${result.token}; Path=/; Max-Age=${maxAge}; SameSite=Lax`,
      }
    );
  } catch (error) {
    console.error('[guest-hire] start failed', error);
    return json({ success: false, error: 'Could not start search. Please retry.' }, 500);
  }
};

export const prerender = false;
