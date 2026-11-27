import { describe, expect, test } from 'bun:test';
import {
  buildConversationAgenda,
  buildFallbackOpener,
  hasRealDescription,
  isVagueProductOwnership,
} from './conversationEngine';
import { canStartProvisionalSearch, isJobBriefThin } from './searchGates';

describe('isVagueProductOwnership', () => {
  test('treats "work fully on the product" as vague', () => {
    expect(isVagueProductOwnership('i want a builder to work fully on the product')).toBe(true);
    expect(isVagueProductOwnership('they should own the whole product')).toBe(true);
    expect(isVagueProductOwnership('the product in general')).toBe(true);
  });

  test('does not treat a real product brief as vague', () => {
    expect(
      isVagueProductOwnership('build the founder dashboard and chat agent for hiring builders')
    ).toBe(false);
    expect(
      isVagueProductOwnership("it's a hiring marketplace that helps founders find shipped builders")
    ).toBe(false);
  });
});

describe('hasRealDescription', () => {
  test('does not accept vague product ownership without enrichment', () => {
    expect(
      hasRealDescription(
        { description: 'i want a builder to work fully on the product' },
        null
      )
    ).toBe(false);
  });

  test('accepts vague ownership when company product context exists', () => {
    expect(
      hasRealDescription(
        { description: 'i want a builder to work fully on the product' },
        'A hiring marketplace that matches founders with builders who have shipped.'
      )
    ).toBe(true);
  });
});

describe('buildConversationAgenda', () => {
  test('keeps description as an optional gap after vague ownership, but allows searching', () => {
    const agenda = buildConversationAgenda({
      company: { name: 'My company' },
      job: {
        title: 'Full-stack Developer',
        description: 'i want a builder to work fully on the product',
        skillsNeeded: ['React', 'Node.js', 'TypeScript'],
        searchRequirements: [{ text: 'new grad', importance: 'must' }],
        salary: '80k',
      },
      historyLength: 4,
    });

    expect(agenda.gaps[0]).toBe('description');
    expect(agenda.phase).toBe('searching');
    expect(agenda.nextQuestionHint).toMatch(/search_talent|optional refinement/i);
    expect(agenda.nextQuestionHint).not.toMatch(/do NOT search/i);
  });

  test('does not ask what they will build when enrichment already knows the product', () => {
    const agenda = buildConversationAgenda({
      company: {
        name: 'Flux',
        productSummary: 'A hardware design platform for PCB engineers to collaborate in the browser.',
      },
      job: {
        title: 'Full-stack Developer',
        description: 'Work across the product.',
        skillsNeeded: ['React', 'Node.js'],
      },
      historyLength: 2,
    });

    expect(agenda.gaps.includes('description')).toBe(false);
    expect(agenda.doNotAsk).toContain('what_will_they_build');
  });

  test('bootstrap with title + skills is search-first', () => {
    const agenda = buildConversationAgenda({
      company: { name: 'Acme' },
      job: {
        title: 'Full-stack Developer',
        skillsNeeded: ['Java', 'Spring Boot'],
        salary: '$70k-$100k',
      },
      historyLength: 0,
    });

    expect(agenda.phase).toBe('bootstrap');
    expect(agenda.nextQuestionHint).toMatch(/show matches first/i);
    expect(agenda.nextQuestionHint).toMatch(/Do not ask for company product before search/i);
    const opener = buildFallbackOpener(agenda);
    expect(opener).toMatch(/I'm finding Full-stack Developer builders/i);
    expect(opener).toMatch(/Java|Spring Boot/i);
    expect(opener).not.toMatch(/I need that before I can find/i);
  });
});

describe('searchGates', () => {
  test('allows provisional search with title + skills and no product/prefs/visa', () => {
    const job = {
      title: 'Full-stack Developer',
      skillsNeeded: ['Java', 'Spring Boot'],
      salary: '$70k-$100k',
      equity: null,
      visa: null,
      equityConfirmed: false,
      visaConfirmed: false,
    };
    expect(canStartProvisionalSearch(job)).toBe(true);
    expect(isJobBriefThin(job, null)).toBe(false);
  });

  test('blocks provisional search without enough skills', () => {
    expect(
      canStartProvisionalSearch({
        title: 'Engineer',
        skillsNeeded: ['Java'],
      })
    ).toBe(false);
    expect(isJobBriefThin({ title: 'Engineer', skillsNeeded: ['Java'] }, null)).toBe(true);
  });

  test('blocks provisional search without a real title', () => {
    expect(
      canStartProvisionalSearch({
        title: 'New role',
        skillsNeeded: ['Java', 'Spring'],
      })
    ).toBe(false);
  });
});
