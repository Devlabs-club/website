import { createHash, randomBytes } from 'node:crypto';
import { connectAdminDB } from '@/lib/mongodb';
import JobPosting from '@/models/founder/JobPosting';
import GuestSearchSession from '@/models/talent/GuestSearchSession';
import Shortlist from '@/models/talent/Shortlist';
import FounderChatSession from '@/models/founder/FounderChatSession';
import FounderChatMessage from '@/models/founder/FounderChatMessage';
import BuilderProfile from '@/models/talent/BuilderProfile';
import ProjectRecord from '@/models/talent/ProjectRecord';
import MatchRecord from '@/models/talent/MatchRecord';
import { parseHiringQuery } from '@/lib/guestSearch/parseHiringQuery';
import type { FounderIdentity } from '@/lib/founderAgent/service';
import { buildFullCandidatesForShortlist } from '@/lib/talent/founderCandidate';
import { PLAN_ENTITLEMENTS, currentPeriodKey, entitlementSnapshot } from '@/lib/billing/entitlements';

export const GUEST_HIRE_COOKIE = 'devlabs_guest_hire';

export const GUEST_FULL_ENTITLEMENTS = {
  ...PLAN_ENTITLEMENTS.free,
  visibilityMode: 'full' as const,
  traceAccess: 'full' as const,
  introAccess: 'enabled' as const,
  profileLimitPerRole: 8,
};

export function newGuestHireToken() {
  return `gh_${randomBytes(18).toString('hex')}`;
}

export function guestIdentityFromToken(token: string): FounderIdentity {
  const safe = token.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return {
    founderId: `guest-${safe}`,
    email: `guest-${safe}@guest.devlabs.local`,
    founderName: 'Guest founder',
    accountType: 'founder',
    onboardingStatus: 'complete',
  };
}

export function hashGuestToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function startGuestHire(query: string, ipHash?: string | null) {
  await connectAdminDB();
  const parsed = parseHiringQuery(query);
  const token = newGuestHireToken();
  const identity = guestIdentityFromToken(token);
  // Guarantee provisional-search eligibility (title + ≥2 skills).
  const skills =
    parsed.skillsNeeded.length >= 2
      ? parsed.skillsNeeded
      : [...parsed.skillsNeeded, 'TypeScript', 'JavaScript'].filter(
          (skill, index, all) => all.findIndex((s) => s.toLowerCase() === skill.toLowerCase()) === index
        ).slice(0, 4);
  const roleTitle = parsed.roleTitle;
  const provisionalBrief =
    parsed.query.length > 20
      ? parsed.query
      : `Hiring ${roleTitle}. Required skills: ${skills.join(', ')}.`;

  const job = await JobPosting.create({
    founderId: identity.founderId,
    founderEmail: identity.email,
    founderName: identity.founderName,
    title: roleTitle,
    roleTitle,
    description: provisionalBrief,
    builderWillDo: provisionalBrief,
    company: 'My company',
    skillsNeeded: skills,
    originalSkillsNeeded: skills,
    salary: parsed.salary,
    budget: parsed.salary,
    equity: null,
    equityConfirmed: false,
    visa: null,
    visaConfirmed: false,
    billingPeriodKey: currentPeriodKey(),
    planAtCreation: 'free',
    entitlementSnapshot: entitlementSnapshot(GUEST_FULL_ENTITLEMENTS as any),
    profileLimitApplied: GUEST_FULL_ENTITLEMENTS.profileLimitPerRole,
    managedByDevLabs: false,
    status: 'draft',
  });

  const session = await FounderChatSession.create({
    founderId: identity.founderId,
    founderEmail: identity.email,
    jobId: job._id,
    title: roleTitle,
    metadata: {
      guestHire: true,
      guestTokenHash: hashGuestToken(token),
      bootstrappedAt: new Date().toISOString(),
      freeInteractionsUsed: 0,
    },
  });

  await FounderChatMessage.create({
    sessionId: session._id,
    founderId: identity.founderId,
    founderEmail: identity.email,
    jobId: job._id,
    role: 'founder',
    content: parsed.query,
  });

  const skillsLabel = skills.slice(0, 4).join(', ');
  const opener = `I'm finding ${roleTitle} builders${skillsLabel ? ` with ${skillsLabel}` : ''}${
    parsed.salary ? ` within ${parsed.salary}` : ''
  }. I'll show matches first.`;

  await FounderChatMessage.create({
    sessionId: session._id,
    founderId: identity.founderId,
    founderEmail: identity.email,
    jobId: job._id,
    role: 'assistant',
    content: opener,
  });

  // Defer discovery to the real FounderRoleWorkspace so its shimmer/search UI runs.
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const guestDoc = await GuestSearchSession.create({
    guestSessionId: token,
    query: parsed.query,
    roleTitle,
    skillsNeeded: skills,
    salary: parsed.salary,
    criteria: {
      roleTitle,
      skillsNeeded: skills,
      salary: parsed.salary,
      parseStatus: parsed.parseStatus,
      jobId: String(job._id),
      chatSessionId: String(session._id),
    },
    refinements: [],
    candidates: [],
    resultCount: 0,
    status: 'partial',
    ipHash: ipHash || null,
    expiresAt,
    claimedJobId: job._id,
  });

  return {
    token,
    searchId: String(guestDoc._id),
    jobId: String(job._id),
    next: `/founder/roles/${job._id}?pane=chat&guest=${token}`,
    identity,
  };
}

export async function loadGuestHireByToken(token: string) {
  await connectAdminDB();
  const guest = await GuestSearchSession.findOne({ guestSessionId: token }).lean();
  if (!guest) return null;
  const jobId = String((guest as any).criteria?.jobId || (guest as any).claimedJobId || '');
  if (!jobId) return null;
  const job = await JobPosting.findById(jobId);
  if (!job) return null;
  return { guest, job, identity: guestIdentityFromToken(token) };
}

export async function loadGuestRecommendations(job: any) {
  const shortlist = await Shortlist.findOne({ opportunityId: job._id }).lean();
  if (!shortlist) return [];
  const candidates = await buildFullCandidatesForShortlist(
    shortlist,
    job,
    { BuilderProfile, ProjectRecord, MatchRecord },
    { entitlements: GUEST_FULL_ENTITLEMENTS as any }
  );
  return candidates.filter((c: any) => !c.hidden);
}
