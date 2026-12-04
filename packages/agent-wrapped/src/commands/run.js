import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { discoverAgentSources, readSourceSamples } from '../sources/discover.js';
import { collectUsageTelemetry } from '../sources/usageCollector.js';
import { generateReport } from '../report/generateReport.js';
import { openBrowser } from '../utils/openBrowser.js';
import { isConfirm, teaserLines } from '../cli/present.js';
import { PACKAGE_VERSION } from '../buildprint/constants.js';

function parseArgs(argv) {
  const args = {
    imports: [],
    yes: false,
    upload: true,
    open: true,
    api: process.env.DEVLABS_API_URL || 'https://www.devlabs.club',
    publicUrl: process.env.DEVLABS_PUBLIC_URL || 'https://www.devlabs.club',
    name: '',
  };
  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (item === '--api') args.api = argv[++index];
    else if (item === '--public-url') args.publicUrl = argv[++index];
    else if (item === '--import') args.imports.push(argv[++index]);
    else if (item === '--name') args.name = argv[++index] || '';
    else if (item === '--yes' || item === '-y') args.yes = true;
    else if (item === '--no-upload' || item === '--local') args.upload = false;
    else if (item === '--no-open') args.open = false;
    else if (item === '--no-color') args.color = false;
    else if (item === '--color') args.color = true;
  }
  return args;
}

function colorEnabled(option) {
  if (option === true) return true;
  if (option === false) return false;
  if (process.env.NO_COLOR) return false;
  return Boolean(output.isTTY);
}

function paint(enabled) {
  const wrap = (openCode) => (value) => (enabled ? `\x1b[${openCode}m${value}\x1b[0m` : value);
  return {
    orange: wrap('38;2;255;106;26'),
    pink: wrap('38;2;255;43;214'),
    bold: wrap('1'),
    dim: wrap('2'),
  };
}

function pad(value) {
  return String(value).padEnd(14, ' ');
}

async function publishReport({ apiRoot, report }) {
  const res = await fetch(new URL('/api/wrapped/publish', apiRoot), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      report,
      localAnalysisVersion: PACKAGE_VERSION,
      consent: {
        approvedAt: new Date().toISOString(),
        rawContentUploaded: false,
      },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok || !data.publicUrl) {
    const reason = data.error || res.statusText || 'upload failed';
    throw new Error(`Could not publish your Wrapped (${reason}). Nothing else was sent.`);
  }
  return data;
}

export async function runCommand(argv) {
  const args = parseArgs(argv);
  const theme = paint(colorEnabled(args.color));
  console.log('');
  console.log(theme.bold(theme.orange('  AGENT WRAPPED')));
  console.log('  Your AI coding year, from the logs already on your machine.');
  console.log(theme.dim('  Powered by DevLabs'));
  console.log('');
  console.log('  Reads Claude Code, Cursor, and Codex logs on this machine.');
  console.log('  Uploads totals only, after you confirm. Not prompts, code, or secrets.');
  console.log('');

  const sources = await discoverAgentSources({
    imports: args.imports,
    onProgress: (event) => {
      if (event.phase !== 'done') {
        if (output.isTTY) output.write(`\r  ${pad(event.agent)}  checking…`);
        return;
      }
      if (output.isTTY) output.write('\r\x1b[K');
      const detail = event.found ? theme.orange(`${event.files} files`) : theme.dim('not found');
      console.log(`  ${pad(event.agent)}  ${detail}`);
    },
  });

  if (!sources.length) {
    console.log('');
    console.log('  No Claude Code, Cursor, or Codex logs found.');
    console.log('  Nothing was uploaded.');
    return;
  }

  console.log('');
  console.log(theme.dim('  Reading session metadata…'));
  const samples = await readSourceSamples(sources);
  let usage = null;
  try {
    usage = await collectUsageTelemetry();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.log('  Could not read every usage counter. Continuing with what is safe.');
    if (/call stack/i.test(message)) {
      console.log('  That was a local crash on a large log, not an account limit.');
    }
  }

  const report = generateReport({
    builderId: 'public',
    builderName: args.name.trim() || undefined,
    samples,
    usage,
    publicRoot: args.publicUrl,
  });

  const teasers = teaserLines(report);
  console.log('');
  if (teasers.length) {
    for (const line of teasers) console.log(theme.bold(`  ${line}`));
  } else {
    console.log('  Logs found. Not enough counters yet for a big number.');
  }
  console.log('');

  if (!args.upload) {
    console.log('  Local only. Nothing was uploaded.');
    return;
  }

  let approved = args.yes;
  if (!approved && !input.isTTY) {
    console.log('  Run this in a terminal to confirm. Nothing was uploaded.');
    return;
  }
  if (!approved) {
    const rl = createInterface({ input, output });
    try {
      const answer = await rl.question('  Open your Wrapped? [Y/n] ');
      approved = isConfirm(answer);
    } finally {
      rl.close();
    }
  }
  if (!approved) {
    console.log('  Nothing was uploaded.');
    return;
  }

  console.log(theme.dim('  Publishing…'));
  const result = await publishReport({ apiRoot: args.api, report });
  const publicUrl = /^https?:\/\//i.test(result.publicUrl)
    ? result.publicUrl
    : new URL(result.publicUrl, args.publicUrl).toString();
  console.log('');
  console.log(theme.bold(theme.pink(`  ${publicUrl}`)));
  console.log('');
  if (!args.open) {
    console.log('  Copy the link above to share it.');
    return;
  }
  const opened = await openBrowser(publicUrl);
  console.log(opened ? '  Opened in your browser. The link is above if you need it.' : '  Could not open a browser. Copy the link above.');
}

export { parseArgs };
