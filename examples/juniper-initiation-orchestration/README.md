# Orchestrating agents against the juniper-initiation plugin

This example wires **Sandcastle** (the orchestrator) to run Claude Code agents **against
the `juniper-initiation` plugin repo** (the target), so an agent can **use** the
initiation skill to build a brief for a ticker and then **improve** the skill — with
improvements committed to a branch in the plugin's own repo, ready to PR. No drift.

> Why not merge the plugin into sandcastle? `juniper-initiation` is a self-contained
> Claude Code / Cowork **plugin marketplace** (`.claude-plugin/marketplace.json` at its
> repo root). Nesting it inside another repo breaks `/plugin marketplace add …` and gives
> no benefit. Sandcastle is the tool; the plugin repo is the workpiece. See the analysis
> in the session that produced this example.

```
sandcastle run()  ──►  sandbox (this Dockerfile)  ──►  Claude Code agent
   (on your host)         python + libreoffice           reads juniper repo,
                          + S&P MCP + EDGAR               runs SKILL.md, edits it,
                                                          commits to a branch ──► PR
```

## What's here

| File                           | Where it belongs                               | Purpose                                                                                                                                                        |
| ------------------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sandcastle/Dockerfile`        | juniper repo → `.sandcastle/Dockerfile`        | Sandbox image: Node/Claude base + python-pptx, matplotlib, numpy, pyyaml, poppler-utils (`pdftotext`), libreoffice (`soffice`), Carlito (Calibri-metric font). |
| `sandcastle/main.ts`           | juniper repo → `.sandcastle/main.ts`           | The `run()` script: targets the juniper repo, uses the custom image, lands changes on `agent/improve-initiation-<TICKER>`.                                     |
| `sandcastle/improve-prompt.md` | juniper repo → `.sandcastle/improve-prompt.md` | Prompt: use the skill for `{{TICKER}}`, then make surgical improvements.                                                                                       |
| `sandcastle/.env.example`      | juniper repo → `.sandcastle/.env.example`      | Token placeholders (`CLAUDE_CODE_OAUTH_TOKEN`, `JUNIPER_SEC_UA`).                                                                                              |
| `sandcastle/.gitignore`        | juniper repo → `.sandcastle/.gitignore`        | Ignore `.env`, `logs/`.                                                                                                                                        |
| `mcp.json.template`            | juniper repo → `.mcp.json` (repo root)         | **Fill in** your S&P Global / Kensho MCP server.                                                                                                               |

## Setup (run these in the juniper-initiation-plugin repo)

1. **Drop the files in:**
   ```bash
   mkdir -p .sandcastle
   cp -r path/to/this/example/sandcastle/. .sandcastle/
   cp path/to/this/example/mcp.json.template .mcp.json   # then edit it
   ```
2. **Wire the MCP.** Edit `.mcp.json` with your real S&P Global / Kensho MCP endpoint or
   command. Keep the server key named `S_P_Global` so tools resolve as
   `mcp__S_P_Global__get_info_from_identifiers`, which is what `SKILL.md` calls. This is
   the one thing only you can supply — the plugin repo doesn't contain the MCP's
   connection details.
3. **Install the tooling and set tokens:**
   ```bash
   npm i -D @ai-hero/sandcastle tsx
   cp .sandcastle/.env.example .sandcastle/.env   # fill in CLAUDE_CODE_OAUTH_TOKEN
   ```
4. **Build the sandbox image:**
   ```bash
   npx @ai-hero/sandcastle docker build-image --image-name juniper-initiation:sandcastle
   ```

## Run

```bash
TICKER=AMN npx tsx .sandcastle/main.ts
```

The agent produces the brief for the ticker and commits skill improvements to
`agent/improve-initiation-AMN`. Open a PR from that branch in the plugin repo.

## Verification status (done while authoring this)

The **runtime dependency set is proven** — installed `python-pptx==1.0.2`, `matplotlib`,
`numpy 2.x`, `pyyaml`, with LibreOffice 24.2 present, then:

- `python3 src/fetch_edgar.py selftest` → **13 passed, 0 failed** (deterministic
  CIK/label/manifest/place logic).
- All four skill modules (`transforms`, `render_deck`, `parse_docs`, `fetch_edgar`)
  import cleanly.
- matplotlib emitted `Font family 'Calibri' not found` until Carlito was added — hence
  `fonts-crosextra-carlito` in the Dockerfile.

The `Dockerfile` encodes exactly that verified set. Not yet run end-to-end here (needs a
live S&P MCP, a Claude token, and a Docker daemon) — that happens on your host.

## Caveats / things you own

- **S&P / Kensho MCP** — you must provide the server config in `.mcp.json` (Kensho is a
  trial per `config/sources.yaml`; confirm entitlement).
- **EDGAR network** — auto-fetch needs the sandbox to reach `data.sec.gov` / `www.sec.gov`.
  On a normal host the container has internet and it just works; if egress is locked down,
  `fetch_edgar.py` prints an **assisted mode** (web_fetch → `_staging` → `place`).
- **Bloomberg / Quartr** — manual exports; drop them into `research/<TICKER>/raw/…` as
  `SKILL.md` describes. Not automated.
- **Client data** stays local: `research/`, `**/output/`, `*.pptx`, `*.pdf` are gitignored
  by the plugin repo — the prompt tells the agent not to commit them.

## Note on where this lives

This example is committed to the **sandcastle** repo because that's the repo this session
can push to. The `sandcastle/` payload and `mcp.json.template` are meant to be **copied
into the juniper-initiation-plugin repo** (paths in the table above). It is not part of
the published `@ai-hero/sandcastle` package (`package.json#files` ships only `dist`).
