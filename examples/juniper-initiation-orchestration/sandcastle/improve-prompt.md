# Use, then improve, the juniper-initiation skill for {{TICKER}}

You are working inside the **juniper-initiation plugin repo** on branch
`{{SOURCE_BRANCH}}` (base: `{{TARGET_BRANCH}}`). The skill under test lives at:

    juniper-initiation/skills/juniper-initiation/SKILL.md

Do two things, in order.

## 1. USE the skill to produce an initiation brief for {{TICKER}}

Follow `SKILL.md` exactly — do not improvise around it. In particular:

- Pull Kensho / S&P CIQ data via the **S&P Global MCP tools** (`get_info_from_identifiers`,
  `get_financial_statement_from_identifiers`, `get_segments_from_identifiers`,
  `get_consensus_estimates_from_identifiers`, `get_prices_from_identifiers`,
  `get_professionals_from_identifiers`, `get_key_devs_from_identifier`, …) with
  `identifiers=["{{TICKER}}"]`. Save the full JSON responses under
  `research/{{TICKER}}/raw/kensho/` for provenance, then write `normalized.json`.
- Auto-fetch SEC filings:
  `python3 juniper-initiation/skills/juniper-initiation/src/fetch_edgar.py all {{TICKER}} --work-dir "$PWD"`.
  If the sandbox cannot reach sec.gov, use the assisted path the tool prints
  (web_fetch each doc into `raw/edgar/_staging/`, then `fetch_edgar.py place`).
- Build the lexical index with `parse_docs.py`, build the data pack with
  `transforms.py {{TICKER}} --work-dir "$PWD"`, and confirm the tie-checks.
- Render with `render_deck.py {{TICKER}} v1 --work-dir "$PWD"` and export a PDF with
  `soffice --headless --convert-to pdf <the .pptx>`.

Working data and decks are gitignored (`research/`, `**/output/`, `*.pptx`, `*.pdf`) —
that is expected; do NOT force-commit client data.

## 2. IMPROVE the skill based on what actually broke

As you run it, keep a short log of every point of friction: an MCP field the transform
expected but did not get, a tie-check that flagged, a fragile parse, an unclear SKILL.md
step, a missing `n/a` guard, a font/theme glitch. Then make **surgical** improvements to
the skill's own files:

- `SKILL.md`, `src/*.py`, `config/*.yaml`, `templates/*` under
  `juniper-initiation/skills/juniper-initiation/`.

Rules:

- Keep every automated tie-check green (or every FLAG explained on the appendix slide).
- Preserve the source-discipline red lines in `config/sources.yaml` (no unsourced body
  numbers; forward figures labelled consensus/estimate).
- Do NOT hardcode {{TICKER}}-specific prose or values into shared code/templates — the
  reference-leak guard in `render_deck.py` must still pass.
- Prefer the smallest change that removes the friction. If a change is risky or a genuine
  judgment call, leave a `# TODO(analyst):` note instead of guessing.
- Commit improvements in small, well-described commits. Do not commit anything under
  `research/`.

When the brief is produced and your improvements are committed and re-verified, output:

<promise>COMPLETE</promise>
