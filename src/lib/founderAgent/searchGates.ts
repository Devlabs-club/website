/**
 * Provisional search eligibility for founder roles.
 * Title + enough skills is enough to start; product/preferences/visa/equity are optional refinements.
 */

function clean(value: unknown): string {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function canStartProvisionalSearch(job: any): boolean {
  const title = clean(job?.title || job?.roleTitle);
  if (!title || title === 'New role') return false;
  const skills = Array.isArray(job?.skillsNeeded) ? job.skillsNeeded.filter(Boolean) : [];
  return skills.length >= 2;
}

/**
 * A brief is "thin" only when it lacks the minimum needed for a provisional search.
 * Product description, preferences, and visa/equity confirmation are not required.
 */
export function isJobBriefThin(job: any, _productSnippet: string | null = null): boolean {
  return !canStartProvisionalSearch(job);
}

export const PROVISIONAL_SEARCH_QUICK_REPLIES = [
  'Backend expertise',
  'Full-stack product ownership',
  'Startup experience',
  'Show matches anyway',
] as const;
