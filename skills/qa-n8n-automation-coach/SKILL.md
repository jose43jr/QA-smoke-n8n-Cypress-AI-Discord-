---
name: qa-n8n-automation-coach
description: Diagnose and harden QA automation pipelines built with n8n, GitHub Actions, Cypress, Discord webhooks, and AI log triage. Use this skill whenever the user mentions n8n workflows, GitHub dispatch/callback issues, webhook token mismatches, Cypress smoke failures in CI, or asks to make QA automations production-safe.
---

# QA n8n Automation Coach

Use this skill to debug, stabilize, and secure the full flow:

`n8n /qa/run -> GitHub Actions (qa-smoke.yml) -> n8n /qa/results -> Discord (+ AI when fail)`

## Core goals

1. Find the blocking node quickly.
2. Prevent unsafe config (hardcoded tokens/webhooks).
3. Ensure payload contracts match across n8n and GitHub.
4. Keep smoke tests deterministic and cheap.

## Workflow

### 1) Map the execution path first

Always inspect the path in this order:

1. n8n `Webhook - Run` or `Cron`.
2. n8n `Set Inputs`.
3. n8n `GitHub - Dispatch workflow`.
4. GitHub Actions run (`QA Smoke (Cypress)`).
5. GitHub step `Post Result to n8n`.
6. n8n `Webhook - Results`.
7. n8n `IF - Token OK`.
8. n8n `IF - Failed`.
9. n8n AI node (fail branch).
10. n8n Discord node.

If any step is red, stop and fix it before moving forward.

### 2) Validate the contract between n8n and GitHub

The dispatch body must include `ref` and these `inputs`:

- `baseUrl`
- `callbackUrl`
- `callbackToken`
- `traceId`
- `suite`

Use this expression in the n8n dispatch node:

```javascript
={{ {
  "ref": ($env.GITHUB_REF || "main"),
  "inputs": {
    "baseUrl": $json.baseUrl,
    "callbackUrl": $json.callbackUrl,
    "callbackToken": $json.callbackToken,
    "traceId": $json.traceId,
    "suite": $json.suite
  }
} }}
```

### 3) Enforce secret hygiene

Never keep real credentials in workflow JSON.

Move sensitive values to n8n credentials/env vars:

- GitHub PAT -> `HTTP Header Auth` credential (`Authorization: Bearer ...`)
- AI key -> credential
- Discord URL -> `$env.DISCORD_WEBHOOK_URL`
- Result token -> `$env.QA_RESULTS_TOKEN`

If a token/webhook appears in logs, screenshots, or JSON exports, rotate it immediately.

### 4) Known failure signatures

Use this quick decision table:

- `dispatch 401/403` -> PAT missing/invalid/scopes insufficient.
- `dispatch 404` -> wrong repo/workflow path/branch.
- `dispatch 422` -> missing required `inputs` in body.
- n8n URL shows `undefined` -> env var not defined.
- callback not received -> `callbackUrl` wrong or n8n webhook not public/active.
- token check fails -> `x-qa-token` mismatch with `QA_RESULTS_TOKEN`.
- GitHub run passes but no Discord -> results branch or webhook URL issue.
- AI node fails -> wrong endpoint/model/credential format.

### 5) QA smoke design rules

For this project, prefer:

- smoke home availability (`h1` visible).
- optional contact-form smoke.
- default safe mode `CONTACT_SUBMIT_ENABLED=false` to avoid real sends.

Enable real submit only in dedicated env with test mailbox and cleanup strategy.

## Output format

When reporting back to the user, always provide:

1. `Current blocker` (one sentence).
2. `Evidence` (node name + status code/error text).
3. `Fix` (exact field/value to change).
4. `Retest` (single command or single node execution step).

## Fast triage checklist

Use this checklist in every debugging session:

- Workflow is Active.
- Dispatch node returns `204`.
- GitHub Action run created.
- `Post Result to n8n` succeeded.
- `Webhook - Results` received payload.
- `IF - Token OK` true branch executed.
- Discord notify node returned success code.

