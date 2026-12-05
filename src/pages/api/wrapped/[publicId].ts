import type { APIRoute } from 'astro';
import { loadPublicWrapped } from '@/lib/agentWrapped/publicWrapped';

export const prerender = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const GET: APIRoute = async ({ params }) => {
  const report = await loadPublicWrapped(params.publicId || '');
  if (!report) return json({ ok: false, error: 'not_found' }, 404);
  return json({ ok: true, report, source: 'uploaded_agent_usage' });
};
