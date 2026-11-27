import { createHash, randomBytes } from 'node:crypto';

export type GuestPreviewCandidate = {
  previewId: string;
  anonymousLabel: string;
  matchScore: number;
  matchLabel: string;
  roleType: string | null;
  topSkills: string[];
  proofSummary: string | null;
  availabilitySummary: string | null;
  whyTheyMatch: string | null;
  /** Evidence bullets for UI — grounded strings only. */
  whyBullets: string[];
};

export type GuestStoredCandidate = GuestPreviewCandidate & {
  builderId: string;
};

/** Public response shape: never includes builderId, email, links, or traces. */
export function toGuestPublicCandidates(stored: GuestStoredCandidate[]): GuestPreviewCandidate[] {
  return stored.map(({ builderId: _builderId, ...rest }) => rest);
}

export function makePreviewId(builderId: string, guestSessionId: string): string {
  return createHash('sha256')
    .update(`${guestSessionId}:${builderId}`)
    .digest('hex')
    .slice(0, 16);
}

export function newGuestSessionId(): string {
  return `gs_${randomBytes(16).toString('hex')}`;
}

export function whyBulletsFromMatch(whyTheyMatch: string | null | undefined, topSkills: string[]): string[] {
  const bullets: string[] = [];
  const why = String(whyTheyMatch || '').trim();
  if (why) {
    for (const part of why.split(/(?<=\.)\s+/).map((p) => p.trim()).filter(Boolean)) {
      if (bullets.length >= 3) break;
      bullets.push(part);
    }
  }
  if (bullets.length === 0 && topSkills.length) {
    bullets.push(`Relevant skills include ${topSkills.slice(0, 3).join(', ')}.`);
  }
  if (bullets.length === 0) {
    bullets.push('Evidence-backed profile matched your provisional criteria.');
  }
  return bullets.slice(0, 3);
}
