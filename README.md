# Agent Judgement

Work through a decision in Claude Code, Codex, Gemini CLI or Antigravity,
then come back to see how it turned out.
The agent asks one question at a time and records each person's first view before offering
its own. You decide what to do. A JSON file keeps the reasons, objections and forecasts
together, and an offline board shows how you got there.

[Try an example](#try-an-example) · [Install from source](#install-from-source) · [Start a decision](#start-a-decision) · [Check the plugin](#check-the-plugin)

## Try an example

Use **Download raw file** on GitHub to save either board. Open the HTML file in
a browser with JavaScript enabled. Both include example data and work offline
without installing the plugin.

| Example | What to look for | Files |
| --- | --- | --- |
| A library needs heat before winter | Why the team chose a staged upgrade and gave up two winters of savings | [Board](examples/heating-system/board.html) · [JSON](examples/heating-system/decision.json) |
| A pump maker depends on one foundry | A year later, three of four forecasts came true. Which one missed? | [Board](examples/one-foundry/board.html) · [JSON](examples/one-foundry/decision.json) |

## Install from the Hartye marketplace

Check the [Hartye catalog](https://github.com/ehartye/hartye-claude-plugins) for
`agent-judgement` version 0.2.3 or later. If it hasn't appeared yet, use the source
instructions below.

In Claude Code, run

```text
/plugin install agent-judgement --marketplace ehartye/hartye-claude-plugins
```

In a terminal with Codex CLI, run

```sh
codex plugin marketplace add ehartye/hartye-claude-plugins
codex plugin add agent-judgement@hartye-plugins
```

## Install from source

[Download the source ZIP](https://github.com/ehartye/agent-judgement/archive/refs/heads/main.zip)
and extract it. Substitute the full path to the extracted folder containing this README in the
commands below.

### Claude Code

From the project where you want to keep the decision, load the plugin for this session.

```sh
claude --plugin-dir "/path/to/agent-judgement-main"
```

The Claude Directory edition in `plugins/agent-judgement` shows the board as Markdown
in chat and uses the same JSON records. To install that edition directly from GitHub,
run this in Claude Code.

```text
/plugin install agent-judgement --marketplace ehartye/agent-judgement
```

### ChatGPT desktop

Open the extracted repository as a trusted project and restart the app. In the Plugins
Directory, select **Agent Judgement (local)** and install **Agent Judgement**. Start a
new chat and try the [example prompt](#start-a-decision). After updating the source,
restart the app and check the installed copy.

### Codex CLI

The source folder contains a local marketplace for this plugin. Keep the folder in place
and run these commands in a terminal.

```sh
codex plugin marketplace add "/path/to/agent-judgement-main"
codex plugin add agent-judgement@judgement-local
```

Check that `codex plugin list` shows `agent-judgement@judgement-local` as installed and
enabled. Start a new Codex session in the project where you want to keep the decision.

### Gemini CLI

```sh
gemini extensions install "/path/to/agent-judgement-main"
gemini skills list
```

Check for the three skills listed below and start a new session in your project.

### Antigravity CLI

```sh
agy plugin install "/path/to/agent-judgement-main"
agy plugin list
```

Look for `agent-judgement` and start a new session in your project. Both Google
hosts use the same three skills and offline viewer. Their checks cover installation
and discovery. A complete decision conversation on these hosts remains untested.

## Start a decision

> Help us decide whether to rebuild our website or repair the one we have.

Expect a question about what prompted the choice. For an easy-to-reverse decision, the
guide aims for ten minutes using Frame, Lean and Commit. Harder choices use all seven
stages. If evidence is missing, you can finish with a plan to get it.

![The seven stages of a decision. Options branch at Widen, one reaches Commit, and Return loops back to Frame when a sign calls for a review.](assets/workflow.svg)

| Skill | What to ask next |
| --- | --- |
| [judgement-decide](skills/judgement-decide/SKILL.md) | “Continue our website decision. Which objections are still open?” |
| [judgement-board](skills/judgement-board/SKILL.md) | “Show me the board for our website decision.” |
| [judgement-look-back](skills/judgement-look-back/SKILL.md) | “We launched six months ago. How did our forecasts hold up?” |

## Keep the record

The agent saves `decision.json` in a dated folder at the root of your project, for example
`docs/agent-judgement/2026-09-02-heating-system/decision.json`. Resume from that file.
At review time, the agent asks what happened before showing the original forecasts.

Open [the viewer](assets/board.html) locally and drop in the JSON file. A standalone preview
embeds the entire record. Review personal details before sharing. Commit the JSON and any
supporting notes you want to retain. Keep the preview outside the repository or add
`docs/agent-judgement/**/board.html` to `.gitignore`.

- [Record guide](skills/judgement-decide/references/record.md) and [JSON Schema](schema/decision.schema.json) explain the fields. Compatible 1.x additions are optional. Put custom data in `extensions`.
- [Starting points](skills/judgement-decide/references/starters.md) cover selecting technology, merging organisations and planning a rollout.
- [Evidence](skills/judgement-decide/references/evidence.md) and [perspectives](skills/judgement-decide/references/perspectives.md) explain the method and where experts disagree.

## Check the plugin

[plugin.json](plugin.json) declares the portable package and its OpenAI listing.
Hosts discover all three skills under `skills/`. The [Codex fallback](.codex-plugin/plugin.json)
keeps the same listing for older clients. This plugin needs no MCP server, sign-in or hooks.

Run the development checks from the source folder with Node.js 24 or later.
Using the skills and opening the boards require no separate Node.js installation.

```sh
node --test tests/*.test.mjs
```

With the corresponding CLIs installed, check the source manifests from that same folder.

```sh
claude plugin validate .claude-plugin/plugin.json
claude plugin validate .claude-plugin/marketplace.json --strict
gemini extensions validate .
agy plugin validate . --json
```

Antigravity prefers its native manifest for the logo and prompts. With both manifests
present, it warns that it skips the root one. To check each layout in strict mode,
run these commands from a Git checkout. They package the last commit.

```sh
git archive -o agent-judgement-portable.zip HEAD plugin.json .codex-plugin .agents skills assets schema examples README.md LICENSE NOTICE tests/results.md
agy plugin validate agent-judgement-portable.zip --strict --json
git archive -o agent-judgement-antigravity.zip HEAD .antigravity-plugin skills assets schema examples README.md LICENSE NOTICE
agy plugin validate agent-judgement-antigravity.zip --strict --json
```

The tests check the manifests, local links, schema, examples and board rendering.
[Earlier smoke tests](tests/results.md) describe which prompts were tried and what remains untested.

## Claude Directory submission

Select `plugins/agent-judgement` as the plugin folder in the submission form. The repository
root includes the executable viewer and development files. The directory edition contains
only the three skills, their references, the decision schema, an example record, the listing
and license files. Its board works entirely in Markdown.

Edit the directory README and its board skill in that folder. Edit shared files at the
repository root. After changing shared files, run these commands and commit the updated
copies with the originals. The sync command leaves unexpected files in place for review.
The tests reject extra files, stale copies and oversized packages.

```sh
node scripts/sync-claude-directory.mjs
node --test tests/*.test.mjs
claude plugin validate plugins/agent-judgement --profile directory --strict
```

To export the directory edition from the last commit, run

```sh
git archive -o agent-judgement-claude.zip HEAD:plugins/agent-judgement
```

The local CLI runs a subset of Anthropic's checks. Validate the same folder in the
submission portal before submitting.

## Licence and credits

[MIT](LICENSE). See [NOTICE](NOTICE) for the projects that inspired this work.
