import type { APIRoute } from 'astro';
import mongoose from 'mongoose';
import { connectAdminDB } from '@/lib/mongodb';
import { resolveFounderIdentity, okJson, errorJson } from '@/lib/founderAgent/service';
import CompanyProfile from '@/models/founder/CompanyProfile';
import JobPosting from '@/models/founder/JobPosting';
import GuestSearchSession from '@/models/talent/GuestSearchSession';
import Shortlist from '@/models/talent/Shortlist';
import {
  canCreateRole,
  currentPeriodKey,
  entitlementErrorResponse,
  entitlementSnapshot,
  recordUsageEvent,
} from '@/lib/billing/entitlements';
import { notifyOps, opsPersonFrom } from '@/lib/opsTelegram';

/**
 * Attach a guest search session to the authenticated founder:
 * create a role + shortlist from stored privacy-safe previews (builderIds stay server-side).
 */
export const POST: APIRoute = async ({ request, locals }) => {
  const identity = await resolveFounderIdentity(request, locals);
  if ('error' in identity) return errorJson(identity.error, identity.status);

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const guestSearchId = typeof body.guestSearchId === 'string' ? body.guestSearchId.trim() : '';
  if (!guestSearchId || !mongoose.Types.ObjectId.isValid(guestSearchId)) {
    return errorJson('Valid guestSearchId is required.', 400);
  }

  const roleAccess = await canCreateRole(identity);
  if (!roleAccess.ok) {
    return new Response(JSON.stringify({ success: false, ...entitlementErrorResponse(roleAccess) }), {
      status: roleAccess.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  await connectAdminDB();
  const guest = await GuestSearchSession.findById(guestSearchId);
  if (!guest) return errorJson('Guest search not found or expired.', 404);
  if (guest.claimedByFounderId && guest.claimedByFounderId !== identity.founderId) {
    return errorJson('This search was already claimed by another account.', 409);
  }
  if (guest.claimedJobId) {
    return okJson({
      jobId: String(guest.claimedJobId),
      next: `/founder/roles/${String(guest.claimedJobId)}?pane=recommended`,
      searchRestored: true,
    });
  }

  const company = await CompanyProfile.findOne({
    $or: [{ founderId: identity.founderId }, { founderEmail: identity.email }],
  }).lean();

  const roleTitle = guest.roleTitle || 'Builder role';
  const skills = Array.isArray(guest.skillsNeeded) ? guest.skillsNeeded.map(String) : [];
  const salary = guest.salary || null;
  const provisionalBrief = `Hiring ${roleTitle}. Required skills: ${skills.join(', ') || 'skills TBD'}.`;

  const job = await JobPosting.create({
    founderId: identity.founderId,
    founderEmail: identity.email,
    founderName: identity.founderName,
    companyId: (company as any)?._id || null,
    title: roleTitle,
    roleTitle,
    description: provisionalBrief,
    builderWillDo: provisionalBrief,
    company: (company as any)?.name || identity.founderName || 'My company',
    startupSummary: (company as any)?.description || null,
    skillsNeeded: skills,
    originalSkillsNeeded: skills,
    salary,
    budget: salary,
    equity: null,
    equityConfirmed: false,
    visa: null,
    visaConfirmed: false,
    billingPeriodKey: currentPeriodKey(),
    planAtCreation: roleAccess.entitlements.plan,
    entitlementSnapshot: entitlementSnapshot(roleAccess.entitlements),
    profileLimitApplied: roleAccess.entitlements.profileLimitPerRole,
    managedByDevLabs: roleAccess.entitlements.managedHiring,
    status: 'draft',
  });

  const candidates = (guest.candidates || [])
    .filter((c: any) => c?.builderId)
    .map((c: any) => ({
      builderId: c.builderId,
      anonymousLabel: c.anonymousLabel || 'Builder preview',
      matchScore: c.matchScore || 0,
      profileStrength: 0,
      matchLabel: c.matchLabel || 'Possible Match',
      roleType: c.roleType || null,
      topSkills: c.topSkills || [],
      proofSummary: c.proofSummary || null,
      availabilitySummary: c.availabilitySummary || null,
      whyTheyMatch: c.whyTheyMatch || null,
      requirementFindings: [],
    }));

  if (candidates.length) {
    await Shortlist.findOneAndUpdate(
      { opportunityId: job._id },
      {
        $set: {
          opportunityId: job._id,
          founderEmail: identity.email,
          unlocked: false,
          totalMatches: candidates.length,
          strongMatchCount: candidates.filter((c: any) => /strong/i.test(String(c.matchLabel))).length,
          visibilityMode: 'teaser',
          profileLimitApplied: roleAccess.entitlements.profileLimitPerRole,
          candidates,
          previewGeneratedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );
    job.status = 'shortlisted';
    job.lastSearchAt = new Date();
    await job.save();
  }

  guest.claimedByFounderId = identity.founderId;
  guest.claimedJobId = job._id;
  guest.claimedAt = new Date();
  await guest.save();

  await recordUsageEvent({
    identity,
    eventType: 'role_created',
    opportunityId: String(job._id),
    planAtEvent: roleAccess.entitlements.plan,
    metadata: {
      source: 'guest_search_claim',
      guestSearchId: String(guest._id),
      search_restored: true,
    },
  });

  notifyOps({
    event: 'role_created',
    title: `Guest search claimed ${opsPersonFrom(identity.founderName, identity.email)}`,
  });

  return okJson({
    jobId: String(job._id),
    next: `/founder/roles/${String(job._id)}?pane=recommended`,
    searchRestored: true,
  });
};

export const prerender = false;
