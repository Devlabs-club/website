import type { APIRoute } from 'astro';
import { isGuestSearchEnabled } from '@/lib/featureFlags';
import { runtimeEnvFromLocals } from '@/lib/workosEnv';
import { checkGuestSearchRateLimit, hashIp } from '@/lib/guestSearch/rateLimit';
import { runGuestSearch } from '@/lib/guestSearch/runGuestSearch';
import { parseHiringQuery } from '@/lib/guestSearch/parseHiringQuery';

function json(body: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function clientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

/** Public, rate-limited, privacy-projected provisional builder search. */
export const POST: APIRoute = async ({ request, locals }) => {
  const runtime = runtimeEnvFromLocals(locals);
  if (!isGuestSearchEnabled(runtime)) {
    return json({ success: false, error: 'Guest search is temporarily unavailable.' }, 503);
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (!query) return json({ success: false, error: 'Describe the hire you need.' }, 400);
  if (query.length > 2000) return json({ success: false, error: 'Keep your request under 2000 characters.' }, 400);

  const guestSessionId = typeof body.guestSessionId === 'string' ? body.guestSessionId.trim() : null;
  const refinement = typeof body.refinement === 'string' ? body.refinement.trim() : null;
  const ip = clientIp(request);
  const ipHash = hashIp(ip);

  const ipLimit = checkGuestSearchRateLimit(`guest_ip:${ipHash}`);
  if (!ipLimit.ok) {
    return json(
      { success: false, error: 'Too many searches. Try again later.', code: 'RATE_LIMITED' },
      429,
      { 'Retry-After': String(ipLimit.retryAfterSec) }
    );
  }
  if (guestSessionId) {
    const sessionLimit = checkGuestSearchRateLimit(`guest_session:${guestSessionId}`, 12);
    if (!sessionLimit.ok) {
      return json(
        { success: false, error: 'Too many refinements for this session.', code: 'RATE_LIMITED' },
        429,
        { 'Retry-After': String(sessionLimit.retryAfterSec) }
      );
    }
  }

  try {
    const startedAt = Date.now();
    const parsedProbe = parseHiringQuery(query);
    const result = await runGuestSearch({
      query,
      guestSessionId,
      refinement,
      ipHash,
    });

    console.info('[guest-search] search_finished', {
      search_id: result.searchId,
      guest: true,
      result_count: result.resultCount,
      status: result.status,
      parse_status: result.parsed.parseStatus,
      criteria_count: result.parsed.criteriaCount,
      elapsed_ms: Date.now() - startedAt,
    });

    return json({
      success: true,
      searchId: result.searchId,
      guestSessionId: result.guestSessionId,
      query: result.parsed.query,
      criteria: {
        roleTitle: result.parsed.roleTitle,
        skillsNeeded: result.parsed.skillsNeeded,
        salary: result.parsed.salary,
        parseStatus: result.parsed.parseStatus,
        criteriaCount: parsedProbe.criteriaCount,
      },
      status: result.status,
      resultCount: result.resultCount,
      message: result.message,
      candidates: result.candidates,
      quickReplies: [
        'Backend expertise',
        'Full-stack product ownership',
        'Startup experience',
        'Show matches anyway',
      ],
      signupHref: `/auth/signup?redirect=${encodeURIComponent(
        `/auth/select-role?redirect=${encodeURIComponent(`/founder/home?guestSearch=${result.searchId}`)}`
      )}`,
    });
  } catch (error) {
    console.error('[guest-search] failed', error);
    return json({ success: false, error: 'Search failed. Please retry.', status: 'error' }, 500);
  }
};

export const prerender = false;
