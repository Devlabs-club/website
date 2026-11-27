import { describe, expect, test } from 'bun:test';
import { parseHiringQuery } from './parseHiringQuery';
import { toGuestPublicCandidates, whyBulletsFromMatch } from './privacy';

describe('parseHiringQuery', () => {
  test('parses full-stack java spring boot', () => {
    const parsed = parseHiringQuery('Full-stack Java + Spring Boot within $70k-$100k');
    expect(parsed.roleTitle).toMatch(/full-stack/i);
    expect(parsed.skillsNeeded.some((s) => /java/i.test(s))).toBe(true);
    expect(parsed.skillsNeeded.some((s) => /spring/i.test(s))).toBe(true);
    expect(parsed.salary).toBeTruthy();
    expect(parsed.parseStatus).toBe('ok');
  });

  test('still produces searchable skills for vague engineer query', () => {
    const parsed = parseHiringQuery('engineer');
    expect(parsed.skillsNeeded.length).toBeGreaterThanOrEqual(2);
    expect(parsed.parseStatus).toBe('vague');
  });
});

describe('guest privacy projection', () => {
  test('strips builderId from public candidates', () => {
    const publicCards = toGuestPublicCandidates([
      {
        previewId: 'abc',
        builderId: '507f1f77bcf86cd799439011',
        anonymousLabel: 'Backend · Strong Match',
        matchScore: 82,
        matchLabel: 'Strong Match',
        roleType: 'Backend',
        topSkills: ['Java'],
        proofSummary: 'Shipped APIs',
        availabilitySummary: null,
        whyTheyMatch: 'Strong Java evidence.',
        whyBullets: ['Strong Java evidence.'],
      },
    ]);
    expect(publicCards[0]).not.toHaveProperty('builderId');
    expect(publicCards[0].previewId).toBe('abc');
  });

  test('why bullets stay grounded', () => {
    expect(whyBulletsFromMatch('Shipped Stripe checkout. Built dashboards.', ['Stripe']).length).toBeGreaterThan(0);
  });
});
