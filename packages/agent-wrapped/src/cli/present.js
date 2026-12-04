/** Empty Enter confirms. Only an explicit no cancels. */
export function isConfirm(answer) {
  const value = String(answer ?? '').trim().toLowerCase();
  if (!value) return true;
  if (value === 'y' || value === 'yes') return true;
  if (value === 'n' || value === 'no') return false;
  return false;
}

export function formatTokenCount(n) {
  const value = Number(n) || 0;
  if (value >= 1e9) return `${(value / 1e9).toFixed(1).replace(/\.0$/, '')}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.round(value));
}

/** One or two real lines. Missing metrics are omitted, never filled in. */
export function teaserLines(report) {
  const lines = [];
  const usage = report?.usage;
  const last30 = usage?.activeHours?.last30;
  const allTime = usage?.activeHours?.allTime ?? report?.timeInvested?.totalHours;
  const windowDays = usage?.windowDays || 30;
  if (typeof last30 === 'number' && last30 > 0) {
    lines.push(`${formatHours(last30)} hours in the last ${windowDays} days`);
  } else if (typeof allTime === 'number' && allTime > 0) {
    lines.push(`${formatHours(allTime)} hours all-time`);
  }
  if (usage?.tokens?.total > 0) {
    lines.push(`${formatTokenCount(usage.tokens.total)} tokens`);
  }
  if (lines.length < 2 && usage?.models?.[0]?.id && usage.models[0].percent > 0) {
    lines.push(`${usage.models[0].id} · ${usage.models[0].percent}% of sessions`);
  }
  if (!lines.length && report?.archetype && report.archetype !== 'Buildprint forming') {
    lines.push(report.archetype);
  }
  return lines.slice(0, 2);
}

function formatHours(hours) {
  const rounded = hours < 10 ? Math.round(hours * 10) / 10 : Math.round(hours);
  return rounded.toLocaleString('en-US');
}
