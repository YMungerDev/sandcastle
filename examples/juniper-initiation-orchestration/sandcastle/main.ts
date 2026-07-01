/**
 * Orchestrate a Claude Code agent AGAINST the juniper-initiation plugin repo:
 * the agent uses the initiation skill to build a brief for a ticker, then
 * improves the skill based on the friction it hits. Improvements land on a
 * branch in THIS repo (the plugin's own home), ready to PR — no drift.
 *
 * Run from the juniper repo root (this file lives at .sandcastle/main.ts):
 *   npm i -D @ai-hero/sandcastle tsx
 *   cp .sandcastle/.env.example .sandcastle/.env   # fill in tokens
 *   TICKER=AMN npx tsx .sandcastle/main.ts
 *
 * Prerequisites (see README):
 *   - .sandcastle/Dockerfile built into an image (see IMAGE_NAME below)
 *   - .mcp.json at the repo root wiring the S&P Global / Kensho MCP
 *   - the sandbox able to reach sec.gov for EDGAR auto-fetch (else assisted mode)
 */
import { run, claudeCode } from "@ai-hero/sandcastle";
import { docker } from "@ai-hero/sandcastle/sandboxes/docker";

const IMAGE_NAME = "juniper-initiation:sandcastle";

const ticker = process.env.TICKER?.trim().toUpperCase();
if (!ticker) {
  throw new Error("Set TICKER, e.g. `TICKER=AMN npx tsx .sandcastle/main.ts`");
}

const result = await run({
  agent: claudeCode("claude-opus-4-8", { effort: "high" }),

  // Custom image with python3 + python-pptx/matplotlib/numpy/pyyaml,
  // poppler-utils, libreoffice, and a Calibri-compatible font.
  sandbox: docker({
    imageName: IMAGE_NAME,
    env: {
      // SEC fair-access User-Agent (required by fetch_edgar.py; see sources.yaml).
      // Override in .sandcastle/.env if you prefer.
      JUNIPER_SEC_UA:
        process.env.JUNIPER_SEC_UA ??
        "Juniper Investment Research (research@juniper.example)",
    },
  }),

  // Improvements land on their own branch in the plugin repo, ready to PR.
  branchStrategy: {
    type: "branch",
    branch: `agent/improve-initiation-${ticker}`,
  },

  // Multiple passes: use the skill, hit friction, improve it, re-verify.
  maxIterations: 6,

  promptFile: ".sandcastle/improve-prompt.md",
  promptArgs: { TICKER: ticker },

  name: `improve-initiation-${ticker}`,
  logging: { type: "stdout" },
});

console.log(`\nbranch:  ${result.branch}`);
console.log(`commits: ${result.commits.length}`);
for (const c of result.commits) console.log(`  - ${c.sha}`);
console.log(
  result.completionSignal
    ? `done (signal: ${result.completionSignal})`
    : "stopped (max iterations reached)",
);
