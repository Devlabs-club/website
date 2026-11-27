import { describe, expect, test } from 'bun:test';
import {
  canStartProvisionalSearch,
  isJobBriefThin,
  PROVISIONAL_SEARCH_QUICK_REPLIES,
} from './searchGates';

describe('canStartProvisionalSearch / isJobBriefThin', () => {
  test('skip-LinkedIn path with role + stack is searchable without company product', () => {
    const job = {
      roleTitle: 'Full-stack Developer',
      description: 'Hiring Full-stack Developer. Required skills: Java, Spring Boot.',
      skillsNeeded: ['Java', 'Spring Boot'],
      salary: '$70k-$100k',
      equity: null,
      visa: null,
    };
    expect(canStartProvisionalSearch(job)).toBe(true);
    expect(isJobBriefThin(job, null)).toBe(false);
  });

  test('no-results path still requires minimum skills', () => {
    expect(isJobBriefThin({ title: 'Backend engineer', skillsNeeded: [] }, null)).toBe(true);
  });

  test('quick replies include a skip path', () => {
    expect(PROVISIONAL_SEARCH_QUICK_REPLIES).toContain('Show matches anyway');
  });
});
