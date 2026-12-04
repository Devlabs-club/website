import { analyzeCommand } from './commands/analyze.js';
import { runCommand } from './commands/run.js';

function usage() {
  console.log(`agentwrapped

  Your AI coding year, from the logs already on your machine.

  npx agentwrapped

Press Enter to publish and open your Wrapped. Nothing is uploaded before that.

  --no-upload     Analyze locally and print a teaser. Do not publish.
  --yes           Skip the confirm (you already opted in).
  --no-open       Print the link without opening a browser.
  --name "Ada"    Name on the card.
  --import <path> Extra local summary file.

DevLabs builders linking a profile:
  agentwrapped analyze --token <verified-upload-token>
`);
}

export async function main(argv) {
  const [command, ...rest] = argv;
  if (command === '--help' || command === '-h' || command === 'help') {
    usage();
    return;
  }
  if (!command || command.startsWith('-') || command === 'run') {
    return runCommand(!command || command.startsWith('-') ? argv : rest);
  }
  if (command === 'analyze') return analyzeCommand(rest);
  if (command === 'doctor') {
    console.log('Doctor checks are scaffolded. Run `agent-wrapped analyze --token <token>` to scan available agent sources.');
    return;
  }
  if (command === 'login' || command === 'preview' || command === 'upload') {
    console.log(`\`${command}\` is scaffolded for a future split-command flow. V1 uses \`analyze\` end to end.`);
    return;
  }
  usage();
  process.exitCode = 1;
}
