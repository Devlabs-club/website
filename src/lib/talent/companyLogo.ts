const DOMAIN_OVERRIDES: Record<string, string> = {
  google: 'google.com',
  alphabet: 'abc.xyz',
  dropbox: 'dropbox.com',
  cloudflare: 'cloudflare.com',
  meta: 'meta.com',
  facebook: 'meta.com',
  amazon: 'amazon.com',
  microsoft: 'microsoft.com',
  apple: 'apple.com',
  netflix: 'netflix.com',
  stripe: 'stripe.com',
  openai: 'openai.com',
  anthropic: 'anthropic.com',
  headstarter: 'headstarter.co',
  headstarterai: 'headstarter.co',
  arizonastateuniversity: 'asu.edu',
  asu: 'asu.edu',
  edplus: 'asu.edu',
  edplusatarizonastateuniversity: 'asu.edu',
  iraafultonschoolsofengineeringatarizonastateuniversity: 'asu.edu',
  fultonschoolsofengineeringtutoringcentersasu: 'asu.edu',
  universityofarizona: 'arizona.edu',
  ellerschoolofmanagement: 'arizona.edu',
  universityofarizonaellerschoolofmanagement: 'arizona.edu',
  newyorkuniversity: 'nyu.edu',
  newyorkuniversitypolytechnicschoolofengineering: 'nyu.edu',
  stanforduniversity: 'stanford.edu',
  massachusettsinstituteoftechnology: 'mit.edu',
  mit: 'mit.edu',
  carnegiemellonuniversity: 'cmu.edu',
  carnegiemellon: 'cmu.edu',
  indianinstituteoftechnologybombay: 'iitb.ac.in',
  iitbombay: 'iitb.ac.in',
  nationalinstituteoftechnologykarnataka: 'nitk.ac.in',
  bankofamerica: 'bankofamerica.com',
  tdsynnex: 'tdsynnex.com',
  qualcomm: 'qualcomm.com',
  deloitte: 'deloitte.com',
  deloitteindiaofficesoftheus: 'deloitte.com',
  ibm: 'ibm.com',
  ibmgbs: 'ibm.com',
  lucidmotors: 'lucidmotors.com',
  mem0: 'mem0.ai',
  // LinkedIn vanity slugs that are not the public website domain.
  devlabs: 'devlabs.club',
  devlabsclub: 'devlabs.club',
};

/** Strip legal suffixes so "Dropbox, Inc." → "dropbox", not "dropboxinc". */
function compactCompanyKey(company: string) {
  return company
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(co\.?|company|inc\.?|incorporated|llc|ltd\.?|limited|corp\.?|corporation|plc)\b/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function domainFromLinkedInUrl(companyLinkedInUrl?: string | null) {
  if (!companyLinkedInUrl) return null;
  try {
    const url = new URL(companyLinkedInUrl);
    const slug = url.pathname.match(/\/company\/([^/]+)/i)?.[1];
    // Numeric slugs are LinkedIn company IDs, not domains ("/company/1441" is Google).
    if (!slug || /^\d+$/.test(slug)) return null;
    const normalized = slug.toLowerCase().replace(/-/g, '');
    return DOMAIN_OVERRIDES[normalized] || `${normalized}.com`;
  } catch {
    return null;
  }
}

/**
 * LinkedIn company slugs sometimes fuzzy-match the wrong org
 * ("Google" → /company/googleventures). Prefer the display company name when
 * we know its domain; only use the LinkedIn slug as a last resort.
 */
function domainForCompany(company: string, companyLinkedInUrl?: string | null) {
  const key = compactCompanyKey(company);
  if (key && DOMAIN_OVERRIDES[key]) return DOMAIN_OVERRIDES[key];

  const linkedInDomain = domainFromLinkedInUrl(companyLinkedInUrl);
  if (linkedInDomain) {
    // If the LinkedIn slug looks like a different company (google vs googleventures),
    // ignore it when the company name is only a prefix/suffix of the slug.
    const slugKey = linkedInDomain
      .replace(/\.(com|co|io|ai|club|org|net|edu)$/i, '')
      .replace(/[^a-z0-9]/g, '');
    if (key && slugKey && slugKey !== key && (slugKey.startsWith(key) || key.startsWith(slugKey))) {
      return `${key}.com`;
    }
    return linkedInDomain;
  }

  return key ? `${key}.com` : null;
}

/** Best-effort logo for display when enrichment did not persist a company image URL. */
export function isUnreliableCompanyLogoUrl(url?: string | null) {
  const value = String(url || '').trim();
  if (!value) return true;
  // LinkedIn CDN signed URLs expire and commonly 403 in production UIs.
  return /media\.licdn\.com|static\.licdn\.com/i.test(value);
}

export function resolveCompanyLogoUrl(
  company: string,
  storedLogoUrl?: string | null,
  companyLinkedInUrl?: string | null
) {
  if (typeof storedLogoUrl === 'string' && storedLogoUrl.trim() && !isUnreliableCompanyLogoUrl(storedLogoUrl)) {
    return storedLogoUrl.trim();
  }

  const domain = domainForCompany(company, companyLinkedInUrl);
  if (!domain) return null;

  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

function isTrustedGoogleFavicon(url: string) {
  const match = url.match(/[?&]domain=([^&]+)/i);
  if (!match?.[1]) return false;
  const domain = decodeURIComponent(match[1]).toLowerCase();
  return Object.values(DOMAIN_OVERRIDES).includes(domain);
}

/**
 * Prefer real stored logos, or favicons only for known company/school domains.
 * Avoids Google's generic globe icon for unknown domains on polished UI surfaces.
 */
export function resolveTrustedCompanyLogoUrl(
  company: string,
  storedLogoUrl?: string | null,
  companyLinkedInUrl?: string | null
) {
  if (typeof storedLogoUrl === 'string' && storedLogoUrl.trim() && !isUnreliableCompanyLogoUrl(storedLogoUrl)) {
    const stored = storedLogoUrl.trim();
    // Stored google favicons are only kept when the domain is a known brand/school.
    if (/google\.com\/s2\/favicons/i.test(stored)) {
      if (isTrustedGoogleFavicon(stored)) return stored;
    } else {
      return stored;
    }
  }

  const key = compactCompanyKey(company);
  const knownDomain = key ? DOMAIN_OVERRIDES[key] : null;
  if (!knownDomain) return null;

  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(knownDomain)}&sz=128`;
}
