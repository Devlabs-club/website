import { connectAdminDB } from '@/lib/mongodb';
import BuilderProfile from '@/models/talent/BuilderProfile';
import ProjectRecord from '@/models/talent/ProjectRecord';
import GuestSearchSession from '@/models/talent/GuestSearchSession';
import { rankBuildersForOpportunity } from '@/lib/talent/builderSearch';
import {
  BUILDER_SEARCH_SELECT,
  PROJECT_SEARCH_SELECT,
  searchableBuilderFilter,
} from '@/lib/talent/searchableBuilderPool';
import { parseHiringQuery, type ParsedHiringQuery } from '@/lib/guestSearch/parseHiringQuery';
import {
  makePreviewId,
  newGuestSessionId,
  toGuestPublicCandidates,
  whyBulletsFromMatch,
  type GuestPreviewCandidate,
  type GuestStoredCandidate,
} from '@/lib/guestSearch/privacy';

export const GUEST_PREVIEW_LIMIT = 3;

export type GuestSearchInput = {
  query: string;
  guestSessionId?: string | null;
  refinement?: string | null;
  ipHash?: string | null;
};

export type GuestSearchResult = {
  searchId: string;
  guestSessionId: string;
  parsed: ParsedHiringQuery;
  status: 'results' | 'partial' | 'empty';
  candidates: GuestPreviewCandidate[];
  resultCount: number;
  message: string;
  refinements: string[];
};

function applyRefinement(parsed: ParsedHiringQuery, refinement: string | null | undefined): ParsedHiringQuery {
  const text = String(refinement || '').trim();
  if (!text || /^show matches anyway$/i.test(text)) return parsed;
  const next = { ...parsed, skillsNeeded: [...parsed.skillsNeeded] };
  if (/backend/i.test(text)) {
    next.roleTitle = 'Backend engineer';
    if (!next.skillsNeeded.some((s) => /node|java|python|go/i.test(s))) next.skillsNeeded.push('Node.js');
  } else if (/full[- ]?stack|product ownership/i.test(text)) {
    next.roleTitle = 'Full-stack developer';
    if (!next.skillsNeeded.some((s) => /react/i.test(s))) next.skillsNeeded.push('React');
  } else if (/startup/i.test(text)) {
    if (!next.skillsNeeded.some((s) => /typescript|react/i.test(s))) next.skillsNeeded.push('TypeScript');
  } else if (text.length <= 40) {
    const token = text.replace(/^with\s+/i, '').trim();
    if (token && !next.skillsNeeded.some((s) => s.toLowerCase() === token.toLowerCase())) {
      next.skillsNeeded.push(token);
    }
  }
  next.criteriaCount = [next.roleTitle, ...next.skillsNeeded, next.salary].filter(Boolean).length;
  return next;
}

export async function runGuestSearch(input: GuestSearchInput): Promise<GuestSearchResult> {
  await connectAdminDB();

  const guestSessionId = String(input.guestSessionId || '').trim() || newGuestSessionId();
  const baseParsed = parseHiringQuery(input.query);
  const parsed = applyRefinement(baseParsed, input.refinement);
  const refinements = [
    ...(input.refinement && !/^show matches anyway$/i.test(input.refinement) ? [input.refinement] : []),
  ];

  const opportunity = {
    roleTitle: parsed.roleTitle,
    title: parsed.roleTitle,
    skillsNeeded: parsed.skillsNeeded,
    salary: parsed.salary,
    description: `Hiring ${parsed.roleTitle}. Required skills: ${parsed.skillsNeeded.join(', ')}.`,
  };

  const builders = await BuilderProfile.find(searchableBuilderFilter())
    .select(BUILDER_SEARCH_SELECT)
    .sort({ updatedAt: -1 })
    .limit(180)
    .lean();

  const builderIds = builders.map((b: any) => b._id);
  const projects = builderIds.length
    ? await ProjectRecord.find({ builderId: { $in: builderIds } })
        .select(PROJECT_SEARCH_SELECT)
        .lean()
    : [];

  const projectsByBuilder = new Map<string, any[]>();
  for (const project of projects) {
    const id = String((project as any).builderId);
    if (!projectsByBuilder.has(id)) projectsByBuilder.set(id, []);
    projectsByBuilder.get(id)!.push(project);
  }

  const ranked = rankBuildersForOpportunity(builders, projectsByBuilder, opportunity, GUEST_PREVIEW_LIMIT + 4);
  const top = ranked.slice(0, GUEST_PREVIEW_LIMIT);

  const stored: GuestStoredCandidate[] = top.map((entry) => ({
    previewId: makePreviewId(entry.builderId, guestSessionId),
    builderId: entry.builderId,
    anonymousLabel: `${entry.roleType || 'Builder'} · ${entry.matchLabel}`,
    matchScore: entry.matchScore,
    matchLabel: entry.matchLabel,
    roleType: entry.roleType || null,
    topSkills: entry.topSkills || [],
    proofSummary: entry.proofSummary || null,
    availabilitySummary: entry.availabilitySummary || null,
    whyTheyMatch: entry.whyTheyMatch || null,
    whyBullets: whyBulletsFromMatch(entry.whyTheyMatch, entry.topSkills || []),
  }));

  const status: GuestSearchResult['status'] =
    stored.length === 0 ? 'empty' : stored.length < GUEST_PREVIEW_LIMIT ? 'partial' : 'results';

  const message =
    status === 'empty'
      ? `I couldn't find strong matches for ${parsed.roleTitle} yet. Try broadening the stack or seniority.`
      : status === 'partial'
        ? `I found ${stored.length} partial match${stored.length === 1 ? '' : 'es'} for ${parsed.roleTitle}. Some requirements may be unverified.`
        : `I'm showing ${stored.length} privacy-safe previews for ${parsed.roleTitle} with ${parsed.skillsNeeded.slice(0, 3).join(', ')}.`;

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const doc = await GuestSearchSession.create({
    guestSessionId,
    query: parsed.query,
    roleTitle: parsed.roleTitle,
    skillsNeeded: parsed.skillsNeeded,
    salary: parsed.salary,
    criteria: {
      roleTitle: parsed.roleTitle,
      skillsNeeded: parsed.skillsNeeded,
      salary: parsed.salary,
      parseStatus: parsed.parseStatus,
    },
    refinements,
    candidates: stored.map(({ whyBullets: _w, ...rest }) => rest),
    resultCount: stored.length,
    status,
    ipHash: input.ipHash || null,
    expiresAt,
  });

  return {
    searchId: String(doc._id),
    guestSessionId,
    parsed,
    status,
    candidates: toGuestPublicCandidates(stored),
    resultCount: stored.length,
    message,
    refinements,
  };
}

export async function getGuestSearchForClaim(guestSearchId: string) {
  await connectAdminDB();
  if (!guestSearchId) return null;
  return GuestSearchSession.findById(guestSearchId).lean();
}
