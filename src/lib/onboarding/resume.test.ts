import { describe, expect, test } from 'bun:test';
import { onboardingResumePath } from './resume';

describe('onboardingResumePath P2', () => {
  test('sends unfinished founders to home for search-first', () => {
    expect(onboardingResumePath('founder', 'linkedin')).toBe('/founder/home');
    expect(onboardingResumePath('founder', 'profile')).toBe('/founder/home');
    expect(onboardingResumePath('founder', 'company')).toBe('/founder/home');
    expect(onboardingResumePath('founder', 'complete')).toBe('/founder/home');
  });
});
