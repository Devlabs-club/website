/**
 * Lightweight NL parse for public hiring requests into editable criteria.
 */

const SKILL_HINTS = [
  'react',
  'next.js',
  'nextjs',
  'node',
  'node.js',
  'typescript',
  'javascript',
  'python',
  'java',
  'spring boot',
  'spring',
  'golang',
  'go',
  'rust',
  'kotlin',
  'swift',
  'flutter',
  'react native',
  'aws',
  'gcp',
  'azure',
  'postgres',
  'postgresql',
  'mongodb',
  'redis',
  'graphql',
  'stripe',
  'ai',
  'llm',
  'pytorch',
  'tensorflow',
];

const ROLE_PATTERNS: Array<{ re: RegExp; title: string }> = [
  { re: /\b(founding engineer|founding full[- ]?stack)\b/i, title: 'Founding engineer' },
  { re: /\binterns?\b/i, title: 'Software engineering intern' },
  { re: /\b(full[- ]?stack)\b/i, title: 'Full-stack developer' },
  { re: /\b(front[- ]?end|frontend)\b/i, title: 'Frontend developer' },
  { re: /\b(back[- ]?end|backend)\b/i, title: 'Backend engineer' },
  { re: /\b(mobile|ios|android)\b/i, title: 'Mobile engineer' },
  { re: /\b(ml|machine learning|ai engineer)\b/i, title: 'AI/ML engineer' },
  { re: /\b(devops|sre|platform)\b/i, title: 'Platform engineer' },
  { re: /\b(engineer|developer|builder)\b/i, title: 'Software engineer' },
];

const SALARY_RE = /\$?\d{2,3}\s*k(?:\s*[-–to]+\s*\$?\d{2,3}\s*k)?(?:\s*(?:p\.?a\.?|\/yr|per year))?/i;

export type ParsedHiringQuery = {
  query: string;
  roleTitle: string;
  skillsNeeded: string[];
  salary: string | null;
  parseStatus: 'ok' | 'partial' | 'vague';
  criteriaCount: number;
};

function titleCaseSkill(skill: string) {
  if (/^(ai|aws|gcp|llm|ios|sre)$/i.test(skill)) return skill.toUpperCase();
  if (/^(next\.?js|node\.?js|react native|spring boot)$/i.test(skill)) {
    return skill
      .split(/\s+/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(' ')
      .replace(/Js$/i, 'js')
      .replace(/Boot$/i, 'Boot');
  }
  return skill.charAt(0).toUpperCase() + skill.slice(1);
}

export function parseHiringQuery(raw: string): ParsedHiringQuery {
  const query = String(raw || '').replace(/\s+/g, ' ').trim();
  const lower = query.toLowerCase();

  let roleTitle = 'Software engineer';
  for (const pattern of ROLE_PATTERNS) {
    if (pattern.re.test(query)) {
      roleTitle = pattern.title;
      break;
    }
  }

  const skillsNeeded: string[] = [];
  const pushSkill = (raw: string) => {
    const token = raw.trim().replace(/^(expertise|experience)\s+in\s+/i, '').replace(/\s+integration$/i, '').trim();
    if (token.length < 2 || token.length > 28 || !/[a-z]/i.test(token)) return;
    if (/^(who|have|with|and|the|for|in|to)$/i.test(token)) return;
    const normalized = titleCaseSkill(token);
    if (!skillsNeeded.some((s) => s.toLowerCase() === normalized.toLowerCase())) {
      skillsNeeded.push(normalized);
    }
  };

  for (const hint of SKILL_HINTS) {
    if (lower.includes(hint)) pushSkill(hint);
  }

  // Pull tech after "with" / "experience in" / "expertise in".
  for (const re of [/\bwith\b([^.?!]+)/i, /\bexperience in\b([^.?!]+)/i, /\bexpertise in\b([^.?!]+)/i]) {
    const match = query.match(re);
    if (!match?.[1]) continue;
    for (const part of match[1].split(/,|\+|\/| and /i)) {
      pushSkill(part);
    }
  }

  const salaryMatch = query.match(SALARY_RE);
  const salary = salaryMatch ? salaryMatch[0].replace(/\s+/g, ' ') : null;

  // Provisional search needs ≥2 skills — pad from role/domain when the query is thin.
  if (skillsNeeded.length === 0) {
    if (/java/i.test(query)) skillsNeeded.push('Java', 'Spring Boot');
    else if (/ai|llm/i.test(query)) skillsNeeded.push('Python', 'AI');
    else if (/stripe|payment/i.test(query)) skillsNeeded.push('Stripe', 'TypeScript');
    else skillsNeeded.push('TypeScript', 'React');
  } else if (skillsNeeded.length === 1) {
    if (/stripe/i.test(skillsNeeded[0])) skillsNeeded.push('TypeScript');
    else if (/full[- ]?stack/i.test(roleTitle)) skillsNeeded.push('TypeScript');
    else if (/intern/i.test(roleTitle)) skillsNeeded.push('JavaScript');
    else skillsNeeded.push('TypeScript');
  }

  const criteriaCount = [roleTitle, ...skillsNeeded, salary].filter(Boolean).length;
  const parseStatus: ParsedHiringQuery['parseStatus'] =
    query.length < 8 || /^(engineer|developer|hire|builder)s?$/i.test(query)
      ? 'vague'
      : skillsNeeded.length >= 2
        ? 'ok'
        : 'partial';

  return {
    query,
    roleTitle,
    skillsNeeded: skillsNeeded.slice(0, 8),
    salary,
    parseStatus,
    criteriaCount,
  };
}
