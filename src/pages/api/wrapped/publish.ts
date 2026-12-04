import type { APIRoute } from 'astro';
import { checkGuestSearchRateLimit, hashIp } from '@/lib/guestSearch/rateLimit';
import type { AgentWrappedReport } from '@/lib/agentWrapped/types';
import {
  assertPublishable,
  newPublicWrappedId,
  preparePublicReport,
  savePublicWrapped,
} from '@/lib/agentWrapped/publicWrapped';

export const prerender = false;

const MAX_BYTES = 400_000;

function json(body: unknown, status = 200, extra?: HeadersInit) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...extra },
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

export const POST: APIRoute = async ({ request, url }) => {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > MAX_BYTES) return json({ ok: false, error: 'too_large' }, 413);

  const limit = checkGuestSearchRateLimit(`wrapped:${hashIp(clientIp(request))}`, 6);
  if (!limit.ok) {
    return json({ ok: false, error: 'rate_limited' }, 429, { 'Retry-After': String(limit.retryAfterSec) });
  }

  let body: {
    report?: AgentWrappedReport;
    localAnalysisVersion?: string;
    consent?: { approvedAt?: string; rawContentUploaded?: boolean };
  };
  try {
    const text = await request.text();
    if (text.length > MAX_BYTES) return json({ ok: false, error: 'too_large' }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, error: 'bad_json' }, 400);
  }

  if (!body.report || body.consent?.rawContentUploaded !== false || !body.consent?.approvedAt) {
    return json({ ok: false, error: 'missing_consent' }, 400);
  }

  const publicId = newPublicWrappedId();
  const origin = `${url.protocol}//${url.host}`;
  const report = preparePublicReport(body.report, publicId, origin);
  const validation = assertPublishable(report);
  if (!validation.ok) {
    return json({ ok: false, error: 'unsafe_report', issues: validation.issues.slice(0, 8) }, 400);
  }

  try {
    await savePublicWrapped({
      publicId,
      report,
      localAnalysisVersion: body.localAnalysisVersion || null,
      approvedAt: body.consent.approvedAt,
    });
  } catch (error) {
    console.error('[wrapped-publish]', error instanceof Error ? error.message : error);
    return json({ ok: false, error: 'store_failed' }, 500);
  }

  return json({
    ok: true,
    publicId,
    publicUrl: `${origin}/w/${publicId}`,
  });
};
