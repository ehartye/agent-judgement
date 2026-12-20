# The record

One folder per decision, within the project:
`docs/agent-judgement/yyyy-mm-dd-judgement-title/`. Its committed work product is `decision.json`,
plus anything gathered for the decision (such as quotes, sketches or test results) and an optional
plain Markdown summary. Keep `board.html` uncommitted: open the plugin's
[board.html](../../../assets/board.html) directly and drop or pick `decision.json`, or generate a
local preview on demand while gitignoring `docs/agent-judgement/**/board.html` (or writing the
preview outside tracked folders). The date is `created` and the title is `id`. The folder keeps its
name when the decision is reviewed. The format is
[decision.schema.json](../../../schema/decision.schema.json); a full example is
[heating-system](../../../examples/heating-system/decision.json). Read the example once before
writing your first record.

This example shows a record after Frame. Use the actual dates, question, participants and
depth. If required details are missing, ask for them and keep partial notes in chat until
the record passes the schema check.

```json
{
  "schemaVersion": "1.0",
  "id": "website",
  "title": "Website repairs",
  "status": "open",
  "created": "2026-01-31",
  "updated": "2026-01-31",
  "frame": {
    "question": "How should we fix the website?",
    "deciders": [{ "name": "Sam", "part": "decides" }],
    "undo": { "class": "costly" },
    "depth": "standard"
  },
  "takes": [], "criteria": [], "options": [], "evidence": [], "events": []
}
```

- **Write after every stage,** not at the end.
- **People's words stay theirs.** Quote them. Mark what you added `model`.
- **Events only grow.** Add one line for each thing that happened: time, stage, who, what. Never
  change or remove an earlier event.
- **Options never disappear.** Set one aside with the stage and the reason.
- **Times** look like `2026-01-31T18:05`. Probabilities run from 0.01 to 0.99.
- **Ids** are lower case with hyphens, and every reference points at an id that exists.
- **`status`:** `open`, then `evidence-needed` or `decided`, then `reviewed`. `dropped` when the
  question goes away.
- **What nobody said goes in `gaps`.** Leave the field out and name the gap, such as "Nobody gave a
  reason for setting the app aside". Never write a likely reason for them.
- **`schemaVersion` and `extensions`:** New records write `"schemaVersion": "1.0"`. The format
  accepts backward-compatible `1.x` minor versions (additive optional core fields) and puts custom
  or unstandardized fields under top-level `extensions`, keeping core typo checks intact.
- Omit empty optional sections. Keep required arrays even when empty.
