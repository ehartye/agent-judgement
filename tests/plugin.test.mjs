// Development checks. The plugin itself runs nothing.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { validate } from './mini-schema.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const SKIP = new Set(['.git', '.claude', 'node_modules']);

function walk(dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const rel = (p) => relative(root, p).replaceAll('\\', '/');
const shipped = walk().filter((p) => !rel(p).startsWith('tests/'));
const texts = shipped.filter((p) => /\.(md|json|html|svg)$|NOTICE$/.test(p));
const skills = readdirSync(join(root, 'skills'));
const examples = readdirSync(join(root, 'examples'));
const schema = JSON.parse(read('schema/decision.schema.json'));

const plugin = JSON.parse(read('plugin.json'));
const listing = plugin.extensions['com.openai'].interface;

test('portable manifest uses the Agent Plugins schema and fixed component paths', () => {
  assert.equal(plugin.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  assert.equal(plugin.name, 'agent-judgement');
  assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(Object.keys(plugin).sort(), [
    '$schema', 'author', 'description', 'extensions', 'homepage', 'keywords', 'license', 'name', 'repository', 'version',
  ]);
  assert.deepEqual(plugin.extensions, { 'com.openai': { interface: listing } });
  assert.deepEqual(skills.toSorted(), ['judgement-board', 'judgement-decide', 'judgement-look-back']);
  for (const field of ['displayName', 'shortDescription']) {
    assert.ok(listing[field].trim() && listing[field].length <= 30, field);
  }
  assert.equal(listing.developerName, plugin.author.name);
  assert.equal(listing.websiteURL, plugin.homepage);
});

test('Codex fallback and Claude share the portable metadata and assets', () => {
  const { $schema, extensions, ...metadata } = plugin;
  assert.deepEqual(JSON.parse(read('.codex-plugin/plugin.json')), {
    ...metadata, skills: './skills/', interface: listing,
  });
  assert.deepEqual(JSON.parse(read('.claude-plugin/plugin.json')), { ...metadata, icon: listing.logo });
});

test('Google hosts use the same identity and listing', () => {
  const agy = JSON.parse(read('.antigravity-plugin/plugin.json'));
  const gemini = JSON.parse(read('gemini-extension.json'));
  for (const host of [agy, gemini]) {
    for (const field of ['name', 'version', 'description']) {
      assert.equal(host[field], plugin[field], field);
    }
  }
  assert.equal(agy.displayName, listing.displayName);
  assert.equal(agy.logo, listing.logo);
  assert.deepEqual(agy.suggestedPrompts, listing.defaultPrompt);
  assert.equal(listing.defaultPrompt.length, 3);
  for (const prompt of listing.defaultPrompt) assert.ok(prompt.trim());
});

test('repository marketplace resolves the portable package and matches the README', () => {
  const market = JSON.parse(read('.agents/plugins/marketplace.json'));
  assert.equal(market.name, 'judgement-local');
  assert.ok(market.interface.displayName.trim());
  assert.equal(market.plugins.length, 1);
  const [entry] = market.plugins;
  assert.equal(entry.name, plugin.name);
  assert.deepEqual(entry.source, { source: 'local', path: './' });
  assert.deepEqual(entry.policy, { installation: 'AVAILABLE', authentication: 'ON_INSTALL' });
  assert.equal(entry.category, listing.category);
  const docs = read('README.md');
  assert.ok(docs.includes(market.interface.displayName));
  assert.ok(docs.includes(`codex plugin add ${entry.name}@${market.name}`));
});

test('the listing points to the approved square PNG sizes', () => {
  const { logo, composerIcon } = listing;
  for (const [file, side] of [[logo, 512], [composerIcon, 128]]) {
    assert.match(file, /^\.\/assets\/[a-z-]+\.png$/);
    const png = readFileSync(join(root, file));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), side);
    assert.equal(png.readUInt32BE(20), side);
    assert.ok(png.length < 2_000_000);
  }
});

test('skills are portable: name matches folder, only name and description, description under 1024', () => {
  for (const s of skills) {
    const text = read(`skills/${s}/SKILL.md`);
    const m = text.match(/^---\n([\s\S]*?)\n---\n/);
    assert.ok(m, s);
    const fields = Object.fromEntries(m[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
    assert.deepEqual(Object.keys(fields), ['name', 'description'], s);
    assert.equal(fields.name, s);
    assert.ok(fields.description.length <= 1024, `${s}: ${fields.description.length}`);
    assert.match(fields.description, /Use when/);
    assert.match(text, /user's explicit instructions take precedence/i, s);
    assert.ok(text.split('\n').length < 500);
    assert.doesNotMatch(text, /[$](\d|ARG)/, `${s} holds an argument placeholder`);
  }
});

test('everything shipped stands alone: no private knowledge base, machine or audience', () => {
  const banned = [/\bwikis?\b/i, /\bvaults?\b/i, /obsidian/i, /[A-Z]:[\\/]Users/i, /\/home\/|\/Users\//, /\bFRC\b/, /\bstudents?\b/i, /\brobots?\b/i, /\bteachers?\b/i];
  for (const p of texts) for (const re of banned) assert.doesNotMatch(readFileSync(p, 'utf8'), re, `${rel(p)} matches ${re}`);
});

test('every skill keeps its work in the one agreed folder', () => {
  for (const p of texts.filter((f) => f.endsWith('.md'))) assert.ok(!readFileSync(p, 'utf8').includes('`decisions/'), rel(p));
  for (const s of skills) assert.ok(read(`skills/${s}/SKILL.md`).includes('docs/agent-judgement/'), s);
});

test('the seller argument appears once per edition, labelled', () => {
  const where = texts.filter((p) => /crucible/i.test(readFileSync(p, 'utf8'))).map(rel);
  const path = 'skills/judgement-decide/references/perspectives.md';
  assert.deepEqual(where.sort(), [`plugins/agent-judgement/${path}`, path]);
  for (const file of where) assert.equal((read(file).match(/seller's argument/g) || []).length, 1);
});

test('links inside the repository resolve, and anchors exist', () => {
  const slug = (h) => h.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
  for (const p of shipped.filter((f) => f.endsWith('.md'))) {
    for (const [, href] of readFileSync(p, 'utf8').matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^https?:/.test(href)) continue;
      const [path, anchor] = href.split('#');
      const target = path ? resolve(dirname(p), path) : p;
      if (rel(p).startsWith('plugins/agent-judgement/')) {
        assert.ok(rel(target).startsWith('plugins/agent-judgement/'), `${rel(p)} escapes its package via ${href}`);
      }
      assert.ok(existsSync(target), `${rel(p)} -> ${href}`);
      if (anchor) {
        const heads = [...readFileSync(target, 'utf8').matchAll(/^#+ (.+)$/gm)].map((m) => slug(m[1]));
        assert.ok(heads.includes(anchor), `${rel(p)} -> #${anchor}`);
      }
    }
  }
});

test('every row of evidence cites a public address', () => {
  for (const line of read('skills/judgement-decide/references/evidence.md').split('\n')) {
    if (!line.startsWith('|') || /^\| (Step|What) |^\| -/.test(line)) continue;
    assert.match(line, /\]\(https:\/\//, line.slice(0, 80));
  }
});

test('examples match the published format and refer to ids that exist', () => {
  for (const e of examples) {
    const d = JSON.parse(read(`examples/${e}/decision.json`));
    assert.deepEqual(validate(schema, d), [], e);
    assert.equal(d.id, e);
    const opts = new Set(d.options.map((o) => o.id)), crit = new Set(d.criteria.map((c) => c.id));
    for (const r of d.ratings || []) { assert.ok(opts.has(r.option)); assert.ok(crit.has(r.criterion)); }
    for (const v of d.evidence || []) for (const b of v.bears || []) assert.ok(opts.has(b.option));
    for (const o of d.objections || []) if (o.against) assert.ok(opts.has(o.against));
    for (const t of d.tensions || []) for (const c of t.between) assert.ok(crit.has(c));
    if (d.decision) {
      assert.ok(opts.has(d.decision.choice));
      const people = d.frame.deciders.map((x) => x.name);
      for (const b of d.decision.by) assert.ok(people.includes(b), `${b} is not a named person`);
      assert.equal(d.options.filter((o) => o.state === 'chosen').length, 1);
    }
    const firstPerson = d.takes.filter((t) => t.actor === 'person' && t.when === 'first').map((t) => t.at).sort().at(-1);
    for (const t of d.takes.filter((x) => x.actor === 'model')) assert.ok(t.at > firstPerson, 'the model spoke after every first view');
    const times = d.events.map((v) => v.at);
    assert.deepEqual(times, [...times].sort(), 'events are in order');
  }
});

test('the starter record in the skill guide passes the decision schema', () => {
  const guide = read('skills/judgement-decide/references/record.md');
  const [, example] = guide.match(/```json\n([\s\S]*?)\n```/);
  assert.deepEqual(validate(schema, JSON.parse(example)), []);
});

test('the format catches a broken record', () => {
  const d = JSON.parse(read('examples/heating-system/decision.json'));
  assert.ok(validate(schema, { ...d, status: 'finished' }).length);
  assert.ok(validate(schema, { ...d, extra: 1 }).length);
  assert.ok(validate(schema, { ...d, takes: [{ ...d.takes[0], probability: 1 }] }).length);
  const { frame, ...noFrame } = d;
  assert.ok(validate(schema, noFrame).length);
});

test('the format allows 1.x minor versions and extensions while rejecting 2.0 and typos', () => {
  const d = JSON.parse(read('examples/heating-system/decision.json'));
  assert.deepEqual(validate(schema, { ...d, schemaVersion: '1.0' }), []);
  assert.deepEqual(validate(schema, { ...d, schemaVersion: '1.1' }), []);
  assert.deepEqual(validate(schema, { ...d, schemaVersion: '1.1', extensions: { custom: true, nested: { a: 1 } } }), []);
  assert.ok(validate(schema, { ...d, schemaVersion: '2.0' }).length);
  assert.ok(validate(schema, { ...d, schemaVersion: '1' }).length);
  assert.ok(validate(schema, { ...d, schemaVersion: '1.0.0' }).length);
  assert.ok(validate(schema, { ...d, extra: 1 }).length);
  assert.ok(validate(schema, { ...d, extensions: 'not-an-object' }).length);
  assert.ok(validate(schema, { ...d, extensions: [] }).length);
});

test('the board needs nothing from outside and never writes markup from a record', () => {
  const b = read('assets/board.html');
  assert.doesNotMatch(b, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
  // Only the exact packaged PNG is allowed in the two embedded image slots.
  const image = 'data:image/png;base64,' + readFileSync(join(root, 'assets/sage-composer.png')).toString('base64');
  const favicon = '<link rel="icon" type="image/png" href="' + image + '">';
  const mark = '<img src="' + image + '" width="64" height="64" alt="">';
  assert.ok(b.includes(favicon) && b.includes(mark));
  assert.doesNotMatch(b.replace(favicon, '').replace(mark, ''), /<link|@import|src\s*=|url\(/);
  assert.doesNotMatch(b.replaceAll('http://www.w3.org/2000/svg', ''), /https?:\/\//);
  assert.equal((b.match(/<script type="application\/json" id="record">null<\/script>/g) || []).length, 1);
});

test('each example board holds exactly its record, safely', () => {
  for (const e of examples) {
    const m = read(`examples/${e}/board.html`).match(/<script type="application\/json" id="record">([\s\S]*?)<\/script>/);
    assert.doesNotMatch(m[1], /</);
    assert.deepEqual(JSON.parse(m[1]), JSON.parse(read(`examples/${e}/decision.json`)));
    const bare = read(`examples/${e}/board.html`).replace(m[0], '<script type="application/json" id="record">null</script>');
    assert.equal(bare, read('assets/board.html'), 'the example uses the current template');
  }
});

// A record that says only what people said, plus one that is filled in where wording is joined together.
const sparse = {
  schemaVersion: '1.0', id: 'sparse', title: 'Sparse record', status: 'decided', created: '2026-01-05',
  frame: { question: 'Which?', deciders: [{ name: 'A', part: 'decides' }], undo: { class: 'costly' }, depth: 'standard' },
  takes: [{ who: 'A', actor: 'person', at: '2026-01-05T10:00:00Z', leaning: 'one' }],
  criteria: [], events: [{ at: '2026-01-05T10:00:00Z', stage: 'commit', actor: 'person', what: 'Chose' }],
  options: [{ id: 'one', name: 'One', from: 'person', state: 'chosen' }, { id: 'two', name: 'Two', from: 'person', state: 'set-aside' }],
  decision: { choice: 'one', by: ['A'], at: '2026-01-05T10:00:00Z' },
  reopenIf: [{ sign: 'A sign' }],
  gaps: ['Nobody gave a reason', 'Nobody is watching the sign'],
};

// Just enough of a page to run the board's own script and read what it wrote.
function drawn(record) {
  class Node {
    constructor(tag) { this.tag = tag; this.kids = []; this.attrs = {}; this.style = { setProperty() {} }; }
    append(...k) { this.kids.push(...k); }
    replaceChildren(...k) { this.kids = k; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    addEventListener() {}
    set textContent(v) { this.kids = [v]; }
    get textContent() { return this.kids.map((k) => (k instanceof Node ? k.textContent : String(k))).join(' '); }
    all() { return [...Object.values(this.attrs), ...this.kids.flatMap((k) => (k instanceof Node ? k.all() : [String(k)]))]; }
  }
  const app = new Node('main'), rec = new Node('script');
  rec.textContent = JSON.stringify(record);
  const document = {
    title: '', getElementById: (id) => (id === 'app' ? app : id === 'record' ? rec : null),
    createElement: (t) => new Node(t), createElementNS: (_, t) => new Node(t),
    createTextNode: (t) => { const n = new Node('#text'); n.kids = [t]; return n; },
  };
  const script = read('assets/board.html').match(/<script>\n([\s\S]*?)<\/script>/)[1];
  new Function('document', 'Node', 'addEventListener', 'window', script)(document, Node, () => {}, {});
  return app.all().join('\n');
}

test('a record with nothing filled in by guesswork is valid', () => {
  assert.deepEqual(validate(schema, sparse), []);
});

test('the board draws what is missing in plain words', () => {
  const outside = { ...sparse, outsideView: { whatHappened: 'It went well.' } };
  for (const r of [sparse, outside, JSON.parse(read('examples/heating-system/decision.json'))]) {
    assert.doesNotMatch(drawn(r), /undefined|NaN|\bnull\b|\[object/);
  }
  const text = drawn(sparse);
  for (const t of ['No reason was recorded.', 'Nobody is watching for this yet', 'Nobody gave a reason']) assert.ok(text.includes(t), t);
});

test('the board draws 1.1 records and ignores extensions cleanly', () => {
  const extended = { ...sparse, schemaVersion: '1.1', extensions: { custom: true } };
  assert.deepEqual(validate(schema, extended), []);
  const text = drawn(extended);
  assert.doesNotMatch(text, /undefined|NaN|\bnull\b|\[object/);
  assert.ok(text.includes('Sparse record'));
  assert.ok(!text.includes('custom'));
});

test('commit and board guidance designate decision.json as committed and keep board.html uncommitted', () => {
  const commit = read('skills/judgement-decide/references/commit.md');
  const board = read('skills/judgement-board/SKILL.md');
  assert.match(commit, /decision\.json/);
  assert.match(commit, /judgement-board\/SKILL\.md/);
  assert.match(board, /board\.html/);
  assert.match(commit, /gitignore|uncommitted|untracked/i);
  assert.match(board, /decision\.json/);
  assert.match(board, /commit/i);
  assert.match(board, /gitignore|uncommitted|untracked/i);
  assert.match(board, /assets\/board\.html/);
});

test('the infographic names every stage in order and loads nothing', () => {
  const s = read('assets/workflow.svg');
  const at = ['Frame', 'Lean', 'Widen', 'Weigh', 'Test', 'Commit', 'Return'].map((n) => s.indexOf(`>${n}</text>`));
  assert.ok(at.every((x, i) => x > 0 && (i === 0 || x > at[i - 1])));
  assert.doesNotMatch(s, /href|<image|@import|url\(/);
  assert.match(read('README.md'), /!\[[^\]]{80,}\]\(assets\/workflow\.svg\)/);
});
