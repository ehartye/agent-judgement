---
name: judgement-board
description: Draws an illustrated, self-contained HTML board from a decision record, with a route map of the options, the ratings, evidence, objections, forecasts and review. Use when someone says "show me the board", "draw the decision", "make the decision page", "update the board", "print the decision", or after a decision record changes. Works offline in any browser. Not for charts of other data.
---

# Board

View or render a `decision.json` in `docs/agent-judgement/yyyy-mm-dd-judgement-title/` as an
illustrated board that works offline in any browser.

`decision.json` (plus any gathered notes or optional plain Markdown summary) is the committed work
product. Keep `board.html` uncommitted so projects do not commit duplicated viewer copies into
decision folders.

First, read `decision.json` and check it against [the format](../../schema/decision.schema.json),
such as references to an id that does not exist. Fix structural mistakes and say what you fixed,
never changing what people said. The schema accepts any `1.x` minor version (additive optional core
fields keep older records valid) and puts custom fields under top-level `extensions`, which the
viewer cleanly ignores.

Offer two clean ways to view the board:

1. **Open the plugin viewer directly (preferred).** Open [board.html](../../assets/board.html) in a
   browser and drop or pick `decision.json`. No extra file is written to the project.
2. **Generate an uncommitted local preview on demand.** When someone wants a standalone file to
   double-click or print:
   - Put the preview outside tracked folders, or add `docs/agent-judgement/**/board.html` to
     `.gitignore` before writing `board.html` beside `decision.json` so `git add docs/agent-judgement`
     never commits viewer copies.
   - Copy [board.html](../../assets/board.html) with a file command so the template's own text is
     never retyped.
   - In the copy, replace `null` in `<script type="application/json" id="record">null</script>`
     with the whole record using an edit. Write every `<` inside the record as `\u003c`. Change
     nothing else in the file.
   - Tell them the path and that it opens with a double click. Offer to open it.

Someone who wants a page to read in a chat or commit as plain text gets a short Markdown summary
instead: question, choice and reason, what was given up, standing objections, forecasts with dates,
and what would reopen it.
