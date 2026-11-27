/**
 * Conversation agenda for the founder hiring agent.
 * Turns enrichment + job state into what we already know, what's missing,
 * and the single best next question — so every founder gets a personalized path.
 */

export type ConversationPhase =
  | 'bootstrap'
  | 'gathering'
  | 'confirming'
  | 'searching'
  | 'post_search';

export type ConversationGapId =
  | 'description'
  | 'skills_core'
  | 'experience'
  | 'preferences'
  | 'salary'
  | 'visa_equity';

export type ConversationAgenda = {
  phase: ConversationPhase;
  knownFacts: Record<string, unknown>;
  gaps: ConversationGapId[];
  doNotAsk: string[];
  nextQuestionHint: string | null;
  guidance: string[];
  companyLabel: string | null;
  productSnippet: string | null;
};

function clean(value: unknown): string {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function listLen(value: unknown): number {
  return Array.isArray(value) ? value.filter(Boolean).length : 0;
}

export function companyProductSnippet(company: any, founderProfile: any): string | null {
  const meta = company?.metadata || {};
  const candidates = [
    meta.whatTheyBuild,
    company?.productSummary,
    company?.description,
    founderProfile?.productDescription,
    founderProfile?.startupSummary,
    meta.researchHighlights?.[0],
  ];
  for (const c of candidates) {
    const text = clean(c);
    if (text.length > 20) return text.length > 220 ? `${text.slice(0, 217).trimEnd()}...` : text;
  }
  return null;
}

const CONCRETE_PRODUCT_DETAIL =
  /\b(users?|customers?|founders?|startups?|students|developers|hiring|marketplace|saas|dashboard|chat|inbox|agent|assistant|api|mobile|ios|android|payments?|checkout|onboarding|workflow|automation|interface|website|platform|feature|app that|helps? (people|users|founders|teams)|for (founders|startups|developers|students))\b/i;

const VAGUE_PRODUCT_OWNERSHIP =
  /\b((the\s+)?(whole|entire|overall|broader|full)\s+product|product\s+in\s+general|across\s+(the\s+)?product|fully\s+on\s+(the\s+)?product|work(ing)?\s+(fully\s+)?on\s+(the\s+)?product|own(s|ing)?\s+(the\s+)?(whole\s+|entire\s+|full\s+)?product)\b/i;

/**
 * "I want a builder to work fully on the product" is ownership, not a product brief.
 * Only treat that as known when enrichment already says what the product is.
 */
export function isVagueProductOwnership(text: string): boolean {
  const lower = clean(text).toLowerCase();
  if (!lower || !/\bproduct\b/.test(lower)) return false;
  if (CONCRETE_PRODUCT_DETAIL.test(lower)) return false;
  if (VAGUE_PRODUCT_OWNERSHIP.test(lower)) return true;
  return lower.length < 120 && /\b(work(ing)?|own(s|ing)?|focus(ed)?|fully)\b/.test(lower);
}

export function hasRealDescription(job: any, productSnippet: string | null): boolean {
  const description = clean(job?.description || job?.builderWillDo);
  if (isVagueProductOwnership(description)) {
    return Boolean(productSnippet && productSnippet.length > 40);
  }
  if (description.length > 40) return true;
  // Enrichment already tells us what the company builds — treat as known if role is
  // clearly "build the product" and we have a product snippet.
  return Boolean(productSnippet && productSnippet.length > 40 && description.length > 0);
}

function skillsAreBloated(job: any): boolean {
  const skills = Array.isArray(job?.skillsNeeded) ? job.skillsNeeded : [];
  return skills.length > 12;
}

/**
 * Build the agenda the agent must follow this turn.
 */
export function buildConversationAgenda(params: {
  founderProfile?: any | null;
  company?: any | null;
  job?: any | null;
  historyLength?: number;
  hasSearchResults?: boolean;
}): ConversationAgenda {
  const { founderProfile, company, job } = params;
  const productSnippet = companyProductSnippet(company, founderProfile);
  const companyLabel = clean(company?.name || founderProfile?.company) || null;
  const title = clean(job?.title || job?.roleTitle) || null;
  const skills = Array.isArray(job?.skillsNeeded) ? job.skillsNeeded.filter(Boolean).map(String) : [];
  const nice = Array.isArray(job?.niceToHaveSkills) ? job.niceToHaveSkills.filter(Boolean).map(String) : [];
  const prefs = Array.isArray(job?.searchRequirements) ? job.searchRequirements : [];
  const description = clean(job?.description || job?.builderWillDo);
  const salary = clean(job?.salary || job?.budget);
  const visaConfirmed = job?.visaConfirmed === true;
  const equityConfirmed = job?.equityConfirmed === true;
  const descriptionKnown = hasRealDescription(job, productSnippet);
  const hasPrefs = prefs.length > 0;
  const hasCoreSkills = skills.length >= 2 && !skillsAreBloated(job);
  const hasExperienceSignal =
    hasPrefs ||
    Boolean(clean(job?.seniority)) ||
    prefs.some((p: any) => /entry|junior|senior|intern|hackathon|school|experience/i.test(String(p?.text || p)));

  const knownFacts: Record<string, unknown> = {
    founderName: clean(founderProfile?.founderName) || null,
    company: companyLabel,
    industry: clean(company?.industry || founderProfile?.industry) || null,
    productSnippet,
    researchHighlights: Array.isArray(company?.metadata?.researchHighlights)
      ? company.metadata.researchHighlights.slice(0, 5)
      : [],
    whatTheyBuild: clean(company?.metadata?.whatTheyBuild) || null,
    roleTitle: title,
    stackFromIntake: skills.slice(0, 8),
    salary: salary || null,
    visa: job?.visa || null,
    visaConfirmed,
    equity: job?.equity || null,
    equityConfirmed,
    descriptionPreview: description ? description.slice(0, 160) : null,
    preferenceCount: prefs.length,
    niceToHaveCount: nice.length,
    enrichmentStatus: founderProfile?.enrichmentStatus || company?.metadata?.enrichmentStatus || null,
  };

  const gaps: ConversationGapId[] = [];
  const doNotAsk: string[] = [];
  const guidance: string[] = [];

  if (descriptionKnown) {
    doNotAsk.push('what_will_they_build');
    if (productSnippet) {
      guidance.push(
        `We already know what ${companyLabel || 'the company'} builds. Do NOT ask "what will they build." Use the product context and ask a sharper ownership/scope question only if the brief is still empty.`
      );
    }
  } else {
    gaps.push('description');
    if (!productSnippet) {
      guidance.push(
        'Product is unknown. After a provisional search (title + skills), ask one optional question about what the company builds and who it is for. Persist with update_company_info (productSummary) and edit_job description. Do not block the first search on this.'
      );
    } else if (isVagueProductOwnership(description)) {
      guidance.push(
        'Ownership is still vague (work on the product). After showing provisional matches, ask a sharper optional question about the first surface or feature they will own.'
      );
    }
  }

  if (skillsAreBloated(job)) {
    gaps.unshift('skills_core');
    guidance.push(
      'The skills list is bloated. Distill to a small must-have core (role-critical stack) and move the rest to nice-to-have. Confirm that distillation with the founder — do not store 20+ must-haves.'
    );
  } else if (!hasCoreSkills) {
    gaps.push('skills_core');
  } else {
    doNotAsk.push('skills_list');
  }

  if (!hasExperienceSignal) {
    gaps.push('experience');
  } else {
    doNotAsk.push('experience_level');
  }

  if (!hasPrefs) {
    gaps.push('preferences');
  } else {
    doNotAsk.push('preferences');
  }

  if (!salary) {
    gaps.push('salary');
  } else {
    doNotAsk.push('salary');
  }

  if (!visaConfirmed || !equityConfirmed) {
    gaps.push('visa_equity');
  } else {
    doNotAsk.push('visa_equity');
  }

  guidance.push(
    'Ask ONE focused question per turn. Persist answers with edit_job before asking the next thing.',
    'If the founder pastes a huge skill list, distill must vs nice — do not accept everything as must-have.',
    'If the founder complains that a builder needs sponsorship while they do not sponsor, REMOVE/EXCLUDE that builder and enforce visa=No. Do NOT flip visa to Yes.',
    'When title + at least two skills exist, start a provisional search even if product, preferences, visa, or equity are unknown.',
    'After a search, mention the Recommended tab once. Do not repeat "look at the pane on the right" on every follow-up.'
  );

  const readyForProvisionalSearch = Boolean(title) && hasCoreSkills;

  let phase: ConversationPhase = 'gathering';
  if (params.hasSearchResults) {
    phase = 'post_search';
  } else if (!params.historyLength) {
    phase = 'bootstrap';
  } else if (readyForProvisionalSearch) {
    // Title + skills are enough; remaining gaps are optional post-search refinements.
    phase = 'searching';
  } else if (gaps.length === 0 || (gaps.length === 1 && gaps[0] === 'visa_equity')) {
    phase = 'confirming';
  }

  const nextQuestionHint = pickNextQuestionHint({
    gaps,
    companyLabel,
    productSnippet,
    title,
    salary,
    skills,
    visaConfirmed,
    equityConfirmed,
    descriptionKnown,
    descriptionIsVague: isVagueProductOwnership(description),
    readyForProvisionalSearch,
    hasSearchResults: Boolean(params.hasSearchResults),
    isBootstrap: !params.historyLength,
  });

  return {
    phase,
    knownFacts,
    gaps,
    doNotAsk,
    nextQuestionHint,
    guidance,
    companyLabel,
    productSnippet,
  };
}

function pickNextQuestionHint(params: {
  gaps: ConversationGapId[];
  companyLabel: string | null;
  productSnippet: string | null;
  title: string | null;
  salary: string;
  skills: string[];
  visaConfirmed: boolean;
  equityConfirmed: boolean;
  descriptionKnown: boolean;
  descriptionIsVague: boolean;
  readyForProvisionalSearch: boolean;
  hasSearchResults: boolean;
  isBootstrap: boolean;
}): string | null {
  const role = params.title || 'this role';
  const company = params.companyLabel || 'your company';
  const skillsLabel = params.skills.slice(0, 4).join(', ');
  const salaryLabel = params.salary || 'the stated budget';

  if (params.isBootstrap && params.readyForProvisionalSearch) {
    return `Acknowledge you are finding ${role} builders${skillsLabel ? ` with ${skillsLabel}` : ''} within ${salaryLabel}. Say you will show matches first. Then ask ONE optional ranking question (what matters most), with a skip path. Do not claim results exist yet. Do not ask for company product before search.`;
  }

  if (params.readyForProvisionalSearch && !params.hasSearchResults) {
    return `Run search_talent for ${role} now. After results (or while searching), ask one optional refinement that most affects ranking.`;
  }

  const gap = params.gaps[0];
  if (!gap) {
    return `Brief looks solid. Confirm you're ready and run search_talent for ${role}.`;
  }
  switch (gap) {
    case 'description':
      if (params.productSnippet) {
        return `We know ${company} builds: "${params.productSnippet.slice(0, 120)}". Optionally ask what this ${role} will own first — a specific feature, or the broader product. Search can proceed either way.`;
      }
      if (params.descriptionIsVague) {
        return `The founder said they want someone on the product, but we do not know the product. Optionally ask what ${company} actually builds and who it is for after provisional search. Persist with update_company_info (productSummary) and edit_job description.`;
      }
      return `Optionally ask what ${company} builds and what the ${role} will own day to day after provisional results. Do not gate the first search on this.`;
    case 'skills_core':
      return `Ask for the 3–6 must-have technologies for ${role}. If they dump a long list, propose a distilled must/nice split.`;
    case 'experience':
      return `Ask for seniority/experience bar for ${role} (e.g. entry-level, 2+ years) and any must-have background.`;
    case 'preferences':
      return `Ask for search-sharpening preferences: companies, schools, hackathons, project evidence — or explicit "no preferences".`;
    case 'salary':
      return `Confirm compensation for ${role}.`;
    case 'visa_equity':
      if (!params.visaConfirmed && !params.equityConfirmed) {
        return `Visa sponsorship and equity are still unknown. Ask optionally after results — do not invent Yes/No defaults.`;
      }
      if (!params.visaConfirmed) return `Optionally confirm visa sponsorship for ${role}.`;
      return `Optionally confirm equity for ${role}.`;
    default:
      return null;
  }
}

/**
 * Deterministic fallback opener when Luna bootstrap generation fails.
 */
export function buildFallbackOpener(agenda: ConversationAgenda): string {
  const company = agenda.companyLabel || 'your company';
  const title = clean(agenda.knownFacts.roleTitle) || 'this role';
  const product = agenda.productSnippet;
  const skills = Array.isArray(agenda.knownFacts.stackFromIntake)
    ? (agenda.knownFacts.stackFromIntake as string[]).filter(Boolean)
    : [];
  const salary = clean(agenda.knownFacts.salary);
  const hasCoreSkills = skills.length >= 2;

  // Search-first bootstrap when intake already has title + skills.
  if (agenda.phase === 'bootstrap' && title && hasCoreSkills) {
    const skillsLabel = skills.slice(0, 4).join(', ');
    const budgetBit = salary ? ` within ${salary}` : '';
    return `I'm finding ${title} builders with ${skillsLabel}${budgetBit}. I'll show you potential matches first. One thing that will help me rank them better: what matters most for this role?`;
  }

  if (agenda.gaps[0] === 'description' && product) {
    const snippet = product.length > 100 ? `${product.slice(0, 97).trimEnd()}...` : product;
    return `Hey! Based on what ${company} is building (${snippet}), what should this ${title} own first, a specific feature or the broader product?`;
  }
  if (agenda.gaps[0] === 'description' && !product) {
    return `Hey! I've got the ${title} brief started for ${company}. I'll search with what we have. Optionally, what will this person actually build and own first?`;
  }
  if (product && agenda.doNotAsk.includes('what_will_they_build')) {
    const snippet = product.length > 100 ? `${product.slice(0, 97).trimEnd()}...` : product;
    if (agenda.gaps[0] === 'skills_core') {
      return `Hey! For ${title} at ${company} (${snippet}), what are the 3–6 must-have technologies? I'll treat the rest as nice-to-haves.`;
    }
    if (agenda.gaps[0] === 'experience') {
      return `Hey! I've got ${title} at ${company} started. What experience level are you looking for, and anything that would be a big plus?`;
    }
    if (agenda.gaps[0] === 'preferences') {
      return `Hey! ${title} at ${company} is shaping up. Any must-have preferences, or should I search with no extras?`;
    }
  }
  if (agenda.gaps[0] === 'skills_core') {
    return `Hey! For the ${title} role at ${company}, what are the 3–6 must-have technologies? I'll treat the rest as nice-to-haves.`;
  }
  if (agenda.gaps[0] === 'experience') {
    return `Hey! I've got ${title} at ${company} started. What experience level are you looking for, and anything that would be a big plus (companies, schools, hackathons)?`;
  }
  if (agenda.gaps[0] === 'preferences') {
    return `Hey! ${title} at ${company} is shaping up. Any must-have preferences (domain, companies, schools, proof), or should I search with no extras?`;
  }
  if (agenda.gaps[0] === 'visa_equity') {
    return `Hey! ${title} at ${company} looks ready. Visa sponsorship and equity are still unconfirmed. Want to set those now, or keep refining matches first?`;
  }
  return `Hey! Let's get the ${title} role at ${company} tight so I can find the right builder. What matters most for this hire?`;
}

/**
 * Detect a bloated skill paste in founder text so the agent can distill.
 */
export function looksLikeSkillDump(text: string): boolean {
  const raw = clean(text);
  if (raw.length < 80) return false;
  const commaParts = raw.split(/,|•|\n|\|/g).map((p) => p.trim()).filter(Boolean);
  if (commaParts.length >= 10) return true;
  const techHits = (
    raw.match(
      /\b(python|javascript|typescript|java|react|next\.?js|node\.?js|fastapi|django|flask|aws|gcp|azure|docker|kubernetes|sql|mongodb|postgres|redis|tailwind|figma|html|css)\b/gi
    ) || []
  ).length;
  return techHits >= 8;
}

/**
 * Compact founder + company payload for the model context (avoid dumping whole docs).
 */
export function compactFounderContext(founderProfile: any | null, company: any | null) {
  const meta = company?.metadata || {};
  return {
    founder: founderProfile
      ? {
          name: founderProfile.founderName || null,
          bio: founderProfile.founderBio ? clean(founderProfile.founderBio).slice(0, 280) : null,
          company: founderProfile.company || null,
          industry: founderProfile.industry || null,
          productDescription: founderProfile.productDescription
            ? clean(founderProfile.productDescription).slice(0, 320)
            : null,
          startupSummary: founderProfile.startupSummary
            ? clean(founderProfile.startupSummary).slice(0, 320)
            : null,
          techStackHints: Array.isArray(founderProfile.techStackHints)
            ? founderProfile.techStackHints.slice(0, 12)
            : [],
          enrichmentStatus: founderProfile.enrichmentStatus || null,
        }
      : null,
    company: company
      ? {
          name: company.name || null,
          website: company.website || null,
          industry: company.industry || null,
          location: company.location || null,
          fundingStage: company.fundingStage || null,
          description: company.description ? clean(company.description).slice(0, 360) : null,
          productSummary: company.productSummary ? clean(company.productSummary).slice(0, 360) : null,
          mission: company.mission ? clean(company.mission).slice(0, 240) : null,
          whatTheyBuild: meta.whatTheyBuild || null,
          researchHighlights: Array.isArray(meta.researchHighlights)
            ? meta.researchHighlights.slice(0, 5)
            : [],
          companySize: meta.companySize || null,
          specialties: Array.isArray(meta.specialties) ? meta.specialties.slice(0, 8) : [],
        }
      : null,
  };
}
