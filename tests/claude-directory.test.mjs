import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { directory, shared } from '../scripts/sync-claude-directory.mjs';

const read = path => readFileSync(join(directory, path));
const board = 'skills/judgement-board/SKILL.md';
const icon = '.claude-plugin/icon.png';
const allowed = [...shared.keys(), 'README.md', board].sort();

test('the Claude marketplace installs the directory edition from its own folder', () => {
  const market = JSON.parse(readFileSync(join(import.meta.dirname, '../.claude-plugin/marketplace.json')));
  assert.deepEqual(market.plugins, [{ name: 'agent-judgement', source: './plugins/agent-judgement' }]);
  assert.ok(read('README.md').toString().includes('/plugin install agent-judgement --marketplace ehartye/agent-judgement'));
});

test('Claude Directory contains only the approved files and directories, without links', () => {
  const files = [];
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    const path = relative(directory, join(entry.parentPath, entry.name)).replaceAll('\\', '/');
    if (entry.isDirectory()) assert.ok(allowed.some(file => file.startsWith(path + '/')), path);
    else {
      assert.ok(entry.isFile(), path);
      files.push(path);
    }
  }
  assert.deepEqual(files.sort(), allowed);
});

test('Claude Directory shared files are current and the listing uses the packaged icon', () => {
  for (const [path, bytes] of shared) {
    assert.ok(read(path).equals(bytes), `Stale ${path}. Run node scripts/sync-claude-directory.mjs`);
  }
  const manifest = JSON.parse(read('.claude-plugin/plugin.json'));
  assert.equal(manifest.icon, './' + icon);
  assert.match(manifest.description, /Markdown board/);
  assert.equal(read(icon).includes(Buffer.from('504b0304', 'hex')), false);
  const skill = read(board).toString();
  assert.match(skill, /^---\nname: judgement-board\ndescription: .*Use when.*\n---\n/);
  assert.match(skill, /Markdown/);
  assert.match(skill, /user's explicit instructions take precedence/i);
});

test('Claude Directory text stays within 500 KiB and has no bundled viewer or script commands', () => {
  let size = 0;
  for (const path of allowed) {
    if (path === icon) continue;
    assert.match(path, /^(?:LICENSE|.+\.(?:md|json))$/);
    const bytes = read(path);
    size += bytes.length;
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    assert.doesNotMatch(text, /\0|^#!|^\s*!`|<script\b|board\.html|\.(?:mjs|cjs|js)\b/im, path);
    if (path.endsWith('.json')) {
      JSON.parse(text);
      assert.doesNotMatch(text, /"(?:hooks|mcpServers|env|permissions|command)"\s*:/i, path);
    } else {
      assert.doesNotMatch(text, /^```(?:sh|bash|powershell|python|js|javascript)\b|\b(?:node|python3?|bash|pwsh)\s+\S+/im, path);
    }
  }
  assert.ok(size <= 500 * 1024, `${size} bytes of text`);
});
