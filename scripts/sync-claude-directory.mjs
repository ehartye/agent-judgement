// The directory installs a Git subfolder. Keep shared content in sync without copying the viewer.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(import.meta.dirname, '..');
export const directory = join(root, 'plugins', 'agent-judgement');
const read = path => readFileSync(join(root, path));
const manifest = JSON.parse(read('.claude-plugin/plugin.json'));
manifest.icon = './.claude-plugin/icon.png';
manifest.description = 'Compare options, record objections and make forecasts together. View a Markdown board and review outcomes using the same JSON decision record.';

// Only the README and Markdown board are authored directly in the directory edition.
export const shared = new Map([
  ['.claude-plugin/plugin.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n')],
  ['.claude-plugin/icon.png', read('assets/sage.png')],
  ['NOTICE.md', read('NOTICE')],
]);
for (const path of [
  'LICENSE', 'schema/decision.schema.json', 'examples/heating-system/decision.json',
  'skills/judgement-decide/SKILL.md', 'skills/judgement-look-back/SKILL.md',
]) shared.set(path, read(path));
for (const stage of ['commit', 'evidence', 'frame', 'lean', 'perspectives', 'record', 'starters', 'test', 'weigh', 'widen']) {
  const path = `skills/judgement-decide/references/${stage}.md`;
  shared.set(path, read(path));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [path, bytes] of shared) {
    const target = join(directory, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
  }
}
