import type { APIRoute } from 'astro';
import { buildPublicWrappedOg } from '@/lib/agentWrapped/buildPublicWrappedOg';
import { loadPublicWrapped } from '@/lib/agentWrapped/publicWrapped';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  try {
    const report = await loadPublicWrapped(params.publicId || '');
    if (!report) return new Response('Not found', { status: 404 });
    return await buildPublicWrappedOg(report);
  } catch (error) {
    console.error('[public-wrapped-og]', error);
    return new Response('Could not generate OG image', { status: 500 });
  }
};
