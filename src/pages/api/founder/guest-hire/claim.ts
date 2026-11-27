import type { APIRoute } from 'astro';
import { connectAdminDB } from '@/lib/mongodb';
import { resolveFounderIdentity, okJson, errorJson } from '@/lib/founderAgent/service';
import JobPosting from '@/models/founder/JobPosting';
import Shortlist from '@/models/talent/Shortlist';
import FounderChatSession from '@/models/founder/FounderChatSession';
import FounderChatMessage from '@/models/founder/FounderChatMessage';
import GuestSearchSession from '@/models/talent/GuestSearchSession';
import MatchRecord from '@/models/talent/MatchRecord';
import { recordUsageEvent } from '@/lib/billing/entitlements';
import { canCreateRole, entitlementErrorResponse } from '@/lib/billing/entitlements';

/** Transfer a guest hire job + chat + shortlist to the authenticated founder. */
export const POST: APIRoute = async ({ request, locals }) => {
  const identity = await resolveFounderIdentity(request, locals);
  if ('error' in identity) return errorJson(identity.error, identity.status);

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const token = typeof body.token === 'string' ? body.token.trim() : '';
  if (!token.startsWith('gh_')) return errorJson('Valid guest hire token is required.', 400);

  const roleAccess = await canCreateRole(identity);
  if (!roleAccess.ok) {
    return new Response(JSON.stringify({ success: false, ...entitlementErrorResponse(roleAccess) }), {
      status: roleAccess.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  await connectAdminDB();
  const guest = await GuestSearchSession.findOne({ guestSessionId: token });
  if (!guest) return errorJson('Guest search not found or expired.', 404);

  const jobId = String(guest.criteria?.jobId || guest.claimedJobId || '');
  if (!jobId) return errorJson('Guest search has no role to claim.', 400);

  const job = await JobPosting.findById(jobId);
  if (!job) return errorJson('Role not found.', 404);

  // Already claimed by this founder.
  if (job.founderEmail === identity.email) {
    return okJson({
      jobId,
      next: `/founder/roles/${jobId}?pane=chat`,
      searchRestored: true,
    });
  }

  if (guest.claimedByFounderId && guest.claimedByFounderId !== identity.founderId) {
    return errorJson('This search was already claimed by another account.', 409);
  }

  const guestEmail = job.founderEmail;
  job.founderId = identity.founderId;
  job.founderEmail = identity.email;
  job.founderName = identity.founderName;
  await job.save();

  await Shortlist.updateMany({ opportunityId: job._id }, { $set: { founderEmail: identity.email } });
  await MatchRecord.updateMany({ opportunityId: job._id }, { $set: { founderEmail: identity.email } });
  await FounderChatSession.updateMany(
    { jobId: job._id, founderEmail: guestEmail },
    { $set: { founderId: identity.founderId, founderEmail: identity.email } }
  );
  await FounderChatMessage.updateMany(
    { jobId: job._id, founderEmail: guestEmail },
    { $set: { founderId: identity.founderId, founderEmail: identity.email } }
  );

  guest.claimedByFounderId = identity.founderId;
  guest.claimedJobId = job._id;
  guest.claimedAt = new Date();
  await guest.save();

  await recordUsageEvent({
    identity,
    eventType: 'role_created',
    opportunityId: jobId,
    planAtEvent: roleAccess.entitlements.plan,
    metadata: { source: 'guest_hire_claim', guestToken: token, search_restored: true },
  });

  return okJson({
    jobId,
    next: `/founder/roles/${jobId}?pane=chat`,
    searchRestored: true,
  });
};

export const prerender = false;
