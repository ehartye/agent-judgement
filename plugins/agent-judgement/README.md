# Agent Judgement

Work through a decision with Claude, keep the reasons in one JSON record and come back
to compare your forecasts with what happened. The decision board appears in chat as
Markdown. You can use this edition without a server, account connection or browser.

## Install from GitHub

In Claude Code, run

```text
/plugin install agent-judgement --marketplace ehartye/agent-judgement
```

Start a new session in the project where you want to keep your decision.

## Try it

> Help us decide whether to rebuild our website or repair the one we have.

[Decide](skills/judgement-decide/SKILL.md) starts with what prompted the choice. Each
person gives a first view before Claude offers an assessment. You can ask to keep the
discussion in chat. For a saved decision, the record lives in a dated folder under
`docs/agent-judgement/` in your project.

> Show the board for our website decision.

[Board](skills/judgement-board/SKILL.md) compares the options, shows the evidence behind
them and highlights unresolved objections. Try it with the [library heating example](examples/heating-system/decision.json).

> We launched six months ago. How did our forecasts hold up?

[Look back](skills/judgement-look-back/SKILL.md) asks what happened before showing the
predictions. It keeps the original reasoning intact and records lessons for next time.

Review names, costs and other sensitive details before sharing a saved record or a board.

## Reference

See the [record guide](skills/judgement-decide/references/record.md), [decision schema](schema/decision.schema.json)
and [research behind the method](skills/judgement-decide/references/evidence.md).

[MIT license](LICENSE) · [Credits](NOTICE.md)
