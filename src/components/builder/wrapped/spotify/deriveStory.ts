import type { AgentWrappedReport, AgentWrappedUsage } from '@/lib/agentWrapped/types';
import { getEvidenceStrength, getPublicIdentity } from '@/lib/agentWrapped/legacyWrappedAdapter';
import { formatHoursLabel, resolveDisplayTimeInvested } from '@/lib/agentWrapped/displayTimeInvested';
import {
  formatPeakHour,
  formatTokenCount,
  formatUsd,
  getReportUsage,
  hasModelsFact,
  hasRhythmFact,
  hasTokensFact,
} from '@/lib/agentWrapped/usageDisplay';

export type StoryCardId =
  | 'intro'
  | 'hours'
  | 'tokens'
  | 'model'
  | 'peak'
  | 'bench'
  | 'archetype'
  | 'evidence'
  | 'share';

export type IntroCard = {
  id: 'intro';
  name: string;
  proof: string;
};

export type HoursCard = {
  id: 'hours';
  hero: number;
  heroLabel: string;
  periodLabel: string;
  proof: string | null;
  longestLabel: string | null;
  blockCount: number | null;
  estimated: boolean;
};

export type TokenLine = {
  agent: string;
  label: string;
  shareLabel: string;
};

export type TokensCard = {
  id: 'tokens';
  total: number;
  totalLabel: string;
  retailLabel: string | null;
  cachePct: number | null;
  freshPct: number | null;
  cacheLabel: string | null;
  cursorEstimated: boolean;
  lines: TokenLine[];
  moreCount: number;
};

export type ModelGuest = {
  id: string;
  hero: string;
  percent: number;
};

export type ModelCard = {
  id: 'model';
  hero: string;
  detail: string | null;
  percent: number;
  loyalist: string | null;
  guests: ModelGuest[];
  otherPercent: number | null;
};

export type PeakCard = {
  id: 'peak';
  hour: number;
  hero: string;
  spoken: string;
  buckets: number[];
  weekdayPct: number | null;
  weekendPct: number | null;
  chip: string | null;
};

export type BenchSegment = {
  agent: string;
  percent: number;
  sessions: number | null;
};

export type BenchCard = {
  id: 'bench';
  segments: BenchSegment[];
  single: boolean;
  multi: boolean;
  tokenNote: string | null;
};

export type ArchetypeCard = {
  id: 'archetype';
  forming: boolean;
  name: string;
  line: string | null;
  proof: string | null;
  traits: string[];
};

export type EvidenceStat = { label: string; value: string };

export type EvidenceCard = {
  id: 'evidence';
  strength: string;
  confidence: string | null;
  agents: string[];
  stats: EvidenceStat[];
};

export type ShareCard = { id: 'share' };

export type StoryCard =
  | IntroCard
  | HoursCard
  | TokensCard
  | ModelCard
  | PeakCard
  | BenchCard
  | ArchetypeCard
  | EvidenceCard
  | ShareCard;

export type PosterStat = {
  id: 'hours' | 'tokens' | 'model' | 'peak';
  kicker: string;
  value: string;
  bg: string;
  ink: string;
};

export type PosterFacts = {
  name: string;
  archetype: string | null;
  line: string | null;
  stats: PosterStat[];
  agents: string[];
  evidence: string | null;
};

export type StoryModel = {
  cards: StoryCard[];
  poster: PosterFacts;
};

const ANALYTICS_KEY: Record<StoryCardId, string> = {
  intro: 'cover',
  hours: 'time',
  tokens: 'tokens',
  model: 'models',
  peak: 'rhythm',
  bench: 'agents',
  archetype: 'identity',
  evidence: 'identity',
  share: 'identity',
};

export function analyticsCardKey(id: StoryCardId) {
  return ANALYTICS_KEY[id];
}

export function cardDuration(id: StoryCardId) {
  if (id === 'share') return 9000;
  if (id === 'intro' || id === 'hours' || id === 'tokens' || id === 'model' || id === 'peak' || id === 'archetype') {
    return 7000;
  }
  return 5400;
}

export function modelHeroLabel(id: string): { hero: string; detail: string | null } {
  const raw = id.trim();
  if (!raw) return { hero: 'Model', detail: null };
  const rules: Array<{ needle: string; hero: string }> = [
    { needle: 'sonnet', hero: 'Sonnet' },
    { needle: 'opus', hero: 'Opus' },
    { needle: 'haiku', hero: 'Haiku' },
    { needle: 'codex', hero: 'Codex' },
    { needle: 'composer', hero: 'Composer' },
    { needle: 'grok', hero: 'Grok' },
    { needle: 'gemini', hero: 'Gemini' },
  ];
  const lower = raw.toLowerCase();
  for (const rule of rules) {
    if (!lower.includes(rule.needle)) continue;
    const detail = lower === rule.hero.toLowerCase() ? null : raw;
    return { hero: rule.hero, detail };
  }
  const gpt = raw.match(/gpt[-.\s]?[\w.]*/i);
  if (gpt) {
    const hero = gpt[0].replace(/_/g, '-');
    return { hero: hero.length > 14 ? 'GPT' : hero, detail: hero.toLowerCase() === lower ? null : raw };
  }
  return { hero: raw, detail: null };
}

export function heroCqw(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const longest = Math.max(...words.map((word) => word.replace(/-/g, '').length), 1);
  // PP Gatwick Black is very wide. Size so the longest word fits inside the card padding.
  if (longest <= 3) return 22;
  if (longest <= 4) return 18;
  if (longest <= 5) return 15;
  if (longest <= 6) return 13;
  if (longest <= 7) return 11.5;
  if (longest <= 9) return 9;
  if (longest <= 12) return 7.2;
  return 6;
}

export function compactHour(hour: number) {
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve}${suffix}`;
}

function fullDaysPhrase(hours: number) {
  if (hours < 24) return null;
  const days = hours / 24;
  const rounded = Math.round(days);
  if (rounded <= 0) return null;
  const about = Math.abs(days - rounded) > 0.05 ? 'about ' : '';
  return `That is ${about}${rounded} full day${rounded === 1 ? '' : 's'}.`;
}

function formatLongest(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h <= 0) return `${m}m`;
  return `${h}h ${m}m`;
}

function shareLabel(part: number, total: number) {
  if (!(total > 0) || !(part > 0)) return '0%';
  const raw = (part / total) * 100;
  if (raw < 0.5) return '<1%';
  return `${Math.round(raw)}%`;
}

function toSegments(rows: Array<{ agent: string; weight: number; sessions: number | null }>): BenchSegment[] {
  const clean = rows.filter((row) => row.weight > 0 && row.agent.trim());
  if (!clean.length) return [];
  const total = clean.reduce((sum, row) => sum + row.weight, 0);
  const sorted = [...clean].sort((a, b) => b.weight - a.weight);
  const segments = sorted.map((row) => ({
    agent: row.agent,
    percent: Math.round((row.weight / total) * 100),
    sessions: row.sessions,
  }));
  const drift = 100 - segments.reduce((sum, row) => sum + row.percent, 0);
  segments[0].percent += drift;
  return segments.filter((row) => row.percent > 0);
}

function benchSegments(report: AgentWrappedReport): BenchSegment[] {
  const split = (report.agentSplit || []).filter((item) => item.agent);
  const withSessions = split.filter((item) => (item.sessions || 0) > 0);
  if (withSessions.length) {
    return toSegments(
      withSessions.map((item) => ({
        agent: item.agent,
        weight: item.sessions || 0,
        sessions: item.sessions || 0,
      }))
    );
  }
  const withPercents = split.filter((item) => item.percent > 0);
  if (withPercents.length) {
    return toSegments(
      withPercents.map((item) => ({
        agent: item.agent,
        weight: item.percent,
        sessions: item.sessions ?? null,
      }))
    );
  }
  const summary = report.sourceSummary;
  return toSegments(
    [
      { agent: 'Claude Code', weight: summary?.claudeSessions || 0 },
      { agent: 'Codex', weight: summary?.codexSessions || 0 },
      { agent: 'Cursor', weight: summary?.cursorSessions || 0 },
      { agent: 'Manual import', weight: summary?.manualImports || 0 },
    ].map((row) => ({ ...row, sessions: row.weight }))
  );
}

function agentNames(report: AgentWrappedReport, segments: BenchSegment[]) {
  if (report.sourceCoverage?.agents?.length) {
    return report.sourceCoverage.agents.filter(Boolean);
  }
  if (segments.length) return segments.map((segment) => segment.agent);
  return [];
}

function introCard(report: AgentWrappedReport): IntroCard {
  const usage = getReportUsage(report);
  const sessions =
    usage?.sessions?.allTime ||
    report.sourceCoverage?.sessionCount ||
    (report.sourceSummary?.claudeSessions || 0) +
      (report.sourceSummary?.codexSessions || 0) +
      (report.sourceSummary?.cursorSessions || 0) +
      (report.sourceSummary?.manualImports || 0) ||
    0;
  const windowDays = usage?.windowDays;
  let proof = 'Hours, tokens, models, and peak time from your approved local agent logs.';
  if (sessions > 0 && windowDays) {
    proof = `${sessions.toLocaleString('en-US')} sessions in a ${windowDays}-day window, from your approved local agent logs.`;
  } else if (sessions > 0) {
    proof = `${sessions.toLocaleString('en-US')} sessions from your approved local agent logs.`;
  } else if (windowDays) {
    proof = `A ${windowDays}-day window of your approved local agent logs.`;
  }
  return { id: 'intro', name: report.builderName?.trim() || '', proof };
}

function hoursCard(report: AgentWrappedReport): HoursCard | null {
  const time = resolveDisplayTimeInvested(report);
  if (time.insufficient || time.totalHours <= 0 && !(time.last30Hours && time.last30Hours > 0)) return null;
  const usage = getReportUsage(report);
  const showLastWindow = time.method === 'active_gap' && (time.last30Hours || 0) > 0;
  const hero = showLastWindow ? time.last30Hours || 0 : time.totalHours;
  if (!(hero > 0)) return null;
  const windowDays = usage?.windowDays;
  const periodLabel = showLastWindow
    ? `Last ${windowDays && windowDays > 0 ? windowDays : 30} days`
    : 'All-time';
  let proof: string | null = null;
  if (showLastWindow && time.totalHours > hero * 1.05) {
    const days = fullDaysPhrase(time.totalHours);
    proof = `${formatHoursLabel(time.totalHours)} hours all-time.${days ? ` ${days}` : ''}`;
  } else if (!showLastWindow) {
    const days = fullDaysPhrase(hero);
    proof = days;
  }
  if (time.estimated) {
    proof = proof ? `${proof} Hours are estimated from local logs.` : 'Hours are estimated from local logs.';
  }
  const rawLongest =
    usage?.activeHours?.longestSessionMinutes || report.timeInvested?.longestSessionMinutes || 0;
  const longestLabel = rawLongest > 0 ? formatLongest(time.longestSessionMinutes) : null;
  const rounded = Math.round(hero);
  const blockCount = Number.isInteger(hero) && rounded >= 1 && rounded <= 48 ? rounded : null;
  return {
    id: 'hours',
    hero,
    heroLabel: formatHoursLabel(hero),
    periodLabel,
    proof,
    longestLabel,
    blockCount,
    estimated: time.estimated,
  };
}

function tokensCard(report: AgentWrappedReport): TokensCard | null {
  const usage = getReportUsage(report);
  if (!hasTokensFact(usage) || !usage) return null;
  const total = usage.tokens.total;
  const retail = formatUsd(usage.tokens.retailCostUsd);
  const cache = usage.tokens.cache;
  const cachePct =
    typeof cache === 'number' && cache >= 0 && total > 0 ? Math.round((cache / total) * 100) : null;
  const freshPct = cachePct == null ? null : Math.max(0, 100 - cachePct);
  const cacheLabel =
    cachePct == null || freshPct == null ? null : `${cachePct}% cache · ${freshPct}% fresh`;
  const ranked = [...(usage.tokens.byAgent || [])]
    .filter((row) => row.total > 0 && row.agent)
    .sort((a, b) => b.total - a.total);
  const shown = ranked.slice(0, 4);
  return {
    id: 'tokens',
    total,
    totalLabel: formatTokenCount(total),
    retailLabel: retail,
    cachePct,
    freshPct,
    cacheLabel,
    cursorEstimated: Boolean(usage.tokens.cursorEstimated),
    lines: shown.map((row) => ({
      agent: row.agent,
      label: formatTokenCount(row.total),
      shareLabel: shareLabel(row.total, total),
    })),
    moreCount: Math.max(0, ranked.length - shown.length),
  };
}

function modelCard(usage: AgentWrappedUsage | null): ModelCard | null {
  if (!hasModelsFact(usage) || !usage) return null;
  const models = usage.models.filter((model) => model.id && model.percent > 0);
  if (!models.length) return null;
  const top = models[0];
  const named = modelHeroLabel(top.id);
  const guests = models.slice(1, 4).map((model) => {
    const label = modelHeroLabel(model.id);
    return { id: model.id, hero: label.detail ? model.id : label.hero, percent: model.percent };
  });
  const sum = models.reduce((total, model) => total + model.percent, 0);
  const other = 100 - sum;
  return {
    id: 'model',
    hero: named.hero,
    detail: named.detail,
    percent: top.percent,
    loyalist: top.percent >= 70 ? `${named.hero} loyalist` : null,
    guests,
    otherPercent: other >= 1 ? other : null,
  };
}

function peakCard(usage: AgentWrappedUsage | null): PeakCard | null {
  if (!hasRhythmFact(usage) || !usage?.rhythm) return null;
  const buckets = usage.rhythm.hourBuckets || [];
  let hour = usage.rhythm.peakHour;
  if (!(hour >= 0 && hour < buckets.length)) {
    hour = buckets.reduce((best, value, index) => (value > buckets[best] ? index : best), 0);
  }
  const weekday = Number.isFinite(usage.rhythm.weekdayPct) ? usage.rhythm.weekdayPct : null;
  const weekend = Number.isFinite(usage.rhythm.weekendPct) ? usage.rhythm.weekendPct : null;
  let chip: string | null = null;
  if (hour >= 22 || hour <= 5) chip = 'Night owl';
  else if (hour >= 5 && hour <= 8) chip = 'Early bird';
  else if (weekend != null && weekend >= 35) chip = 'Weekend builder';
  else if (weekday != null && weekday >= 70) chip = 'Weekday builder';
  return {
    id: 'peak',
    hour,
    hero: compactHour(hour),
    spoken: formatPeakHour(hour),
    buckets,
    weekdayPct: weekday,
    weekendPct: weekend,
    chip,
  };
}

function traitsFor(model: ModelCard | null, tokens: TokensCard | null, peak: PeakCard | null, bench: BenchCard | null) {
  const traits: string[] = [];
  if (model?.loyalist) traits.push(model.loyalist);
  if (tokens?.cachePct != null && tokens.cachePct >= 80) traits.push(`${tokens.cachePct}% cache`);
  if (peak) traits.push(`${peak.hero} peak`);
  if (bench?.multi) traits.push('Multi-agent');
  else if (peak?.chip && peak.chip !== 'Night owl' && peak.chip !== 'Early bird') traits.push(peak.chip);
  return traits.slice(0, 3);
}

function archetypeCard(report: AgentWrappedReport, traits: string[]): ArchetypeCard | null {
  const identity = getPublicIdentity(report);
  if (identity?.label) {
    return {
      id: 'archetype',
      forming: false,
      name: identity.label,
      line: identity.cardLine || null,
      proof: identity.proofStatement || null,
      traits,
    };
  }
  if (report.buildprint?.forming?.message) {
    return {
      id: 'archetype',
      forming: true,
      name: 'Still forming',
      line: null,
      proof: report.buildprint.forming.message,
      traits,
    };
  }
  const legacy = report.archetype?.trim();
  if (legacy && legacy !== 'Buildprint forming' && legacy.toLowerCase() !== 'builder') {
    return {
      id: 'archetype',
      forming: false,
      name: legacy,
      line: report.identities?.[0]?.tagline || null,
      proof: report.founderRead?.summary || null,
      traits,
    };
  }
  return null;
}

function evidenceCard(report: AgentWrappedReport, agents: string[]): EvidenceCard | null {
  const strength = getEvidenceStrength(report);
  if (!strength) return null;
  const stats = (report.buildprint?.proofStats || [])
    .filter((stat) => stat && stat.label && stat.value !== undefined && stat.value !== null && `${stat.value}` !== '')
    .slice(0, 4)
    .map((stat) => ({ label: stat.label, value: String(stat.value) }));
  return {
    id: 'evidence',
    strength,
    confidence: report.buildprint?.confidence || null,
    agents,
    stats,
  };
}

function tokenLeader(usage: AgentWrappedUsage | null) {
  const rows = usage?.tokens?.byAgent || [];
  return [...rows].filter((row) => row.total > 0 && row.agent).sort((a, b) => b.total - a.total)[0] || null;
}

export function deriveStory(report: AgentWrappedReport): StoryModel {
  const usage = getReportUsage(report);
  const hours = hoursCard(report);
  const tokens = tokensCard(report);
  const model = modelCard(usage);
  const peak = peakCard(usage);
  const segments = benchSegments(report);
  const leader = tokenLeader(usage);
  const bench: BenchCard | null = segments.length
    ? {
        id: 'bench',
        segments,
        single: segments.length === 1,
        multi: segments.filter((segment) => segment.percent >= 10).length >= 2,
        tokenNote:
          leader && segments[0] && leader.agent !== segments[0].agent
            ? `Share of sessions. ${leader.agent} leads on tokens.`
            : null,
      }
    : null;
  const traits = traitsFor(model, tokens, peak, bench);
  const archetype = archetypeCard(report, traits);
  const evidence = evidenceCard(report, agentNames(report, segments));

  const cards: StoryCard[] = [{ ...introCard(report) }];
  if (hours) cards.push(hours);
  if (tokens) cards.push(tokens);
  if (model) cards.push(model);
  if (peak) cards.push(peak);
  if (bench) cards.push(bench);
  if (archetype) cards.push(archetype);
  if (evidence) cards.push(evidence);
  cards.push({ id: 'share' });

  const stats: PosterStat[] = [];
  if (hours) {
    stats.push({
      id: 'hours',
      kicker: hours.periodLabel,
      value: hours.heroLabel,
      bg: '#FFE14A',
      ink: '#0B0B0F',
    });
  }
  if (tokens) {
    stats.push({ id: 'tokens', kicker: 'Tokens', value: tokens.totalLabel, bg: '#FF3B1F', ink: '#0B0B0F' });
  }
  if (model) {
    stats.push({
      id: 'model',
      kicker: model.hero,
      value: `${model.percent}%`,
      bg: '#2B4BFF',
      ink: '#FFFFFF',
    });
  }
  if (peak) {
    stats.push({ id: 'peak', kicker: 'Peak hour', value: peak.hero, bg: '#FF6A1A', ink: '#0B0B0F' });
  }

  return {
    cards,
    poster: {
      name: report.builderName?.trim() || '',
      archetype: archetype && !archetype.forming ? archetype.name : archetype?.forming ? 'Still forming' : null,
      line: archetype?.line || null,
      stats,
      agents: agentNames(report, segments).slice(0, 4),
      evidence: evidence ? evidence.strength : null,
    },
  };
}

export function buildShareCaptions(model: StoryModel, url: string) {
  const hours = model.cards.find((card): card is HoursCard => card.id === 'hours');
  const tokens = model.cards.find((card): card is TokensCard => card.id === 'tokens');
  const top = model.cards.find((card): card is ModelCard => card.id === 'model');
  const peak = model.cards.find((card): card is PeakCard => card.id === 'peak');
  const bench = model.cards.find((card): card is BenchCard => card.id === 'bench');
  const facts: string[] = [];
  if (hours) facts.push(`${hours.heroLabel} hours with agents (${hours.periodLabel.toLowerCase()})`);
  if (tokens) facts.push(`${tokens.totalLabel} tokens`);
  if (top) facts.push(`${top.hero} in ${top.percent}% of sessions`);
  if (peak) facts.push(`peak ${peak.spoken}`);
  const archetype = model.poster.archetype ? `Archetype: ${model.poster.archetype}.` : '';
  const agents = bench?.segments.length
    ? `Agents by sessions: ${bench.segments.map((segment) => `${segment.agent} ${segment.percent}%`).join(', ')}.`
    : '';
  const xCore = ['My DevLabs Agent Wrapped.', facts.join(', ') + (facts.length ? '.' : ''), archetype]
    .filter(Boolean)
    .join(' ');
  const room = Math.max(40, 280 - url.length - 2);
  const x = xCore.length <= room ? xCore : `${xCore.slice(0, room - 1).trimEnd()}…`;
  const linkedin = [
    'My DevLabs Agent Wrapped is live.',
    facts.join(', ') + (facts.length ? '.' : ''),
    agents,
    archetype,
    'Verified from approved local agent logs, not a self-report.',
    url,
  ]
    .filter(Boolean)
    .join(' ');
  return { x, linkedin, instagram: linkedin };
}
