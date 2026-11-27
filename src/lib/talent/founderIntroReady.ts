import CompanyProfile from '@/models/founder/CompanyProfile';
import FounderProfile from '@/models/talent/FounderProfile';

export type FounderIntroReadyIdentity = {
  founderId?: string | null;
  email: string;
};

export type FounderIntroReadyResult =
  | { ok: true }
  | {
      ok: false;
      code: 'SCHEDULING_LINK_REQUIRED' | 'COMPANY_REQUIRED';
      error: string;
      missing: string[];
    };

/**
 * Intro actions need a scheduling link so builders can book, and a real company name
 * for credible outreach. Search/save do not require these.
 */
export async function requireFounderIntroReady(
  identity: FounderIntroReadyIdentity
): Promise<FounderIntroReadyResult> {
  const [founderProfile, company] = await Promise.all([
    FounderProfile.findOne({ founderEmail: identity.email }).select('schedulingLink company').lean(),
    CompanyProfile.findOne({
      $or: [{ founderEmail: identity.email }, ...(identity.founderId ? [{ founderId: identity.founderId }] : [])],
    })
      .select('name')
      .lean(),
  ]);

  const schedulingLink = String((founderProfile as any)?.schedulingLink || '').trim();
  const companyName = String((company as any)?.name || (founderProfile as any)?.company || '').trim();
  const missing: string[] = [];

  if (!schedulingLink) missing.push('schedulingLink');
  if (!companyName || /^my company$/i.test(companyName)) missing.push('company');

  if (missing.includes('schedulingLink')) {
    return {
      ok: false,
      code: 'SCHEDULING_LINK_REQUIRED',
      error: 'Add your Cal.com or Calendly link before requesting an intro.',
      missing,
    };
  }

  if (missing.includes('company')) {
    return {
      ok: false,
      code: 'COMPANY_REQUIRED',
      error: 'Add your company name before requesting an intro.',
      missing,
    };
  }

  return { ok: true };
}
