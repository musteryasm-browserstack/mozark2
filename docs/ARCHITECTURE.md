# Architecture

## The core bet

Negative scenarios are cross-cutting — the same ~15 categories (auth, authz,
not-found, validation, method, conflict, payload, injection, SSRF, business-logic…)
repeat across nearly every endpoint. So instead of hand-writing tests per endpoint,
the framework is a **data-driven catalog + one generic engine**. Adding an endpoint is
data entry; the engine, classifier, oracle, and reporter are written once.

## Pipeline

```
catalog/groups.js         canonical scope (20 groups, lifted from the tree) — SINGLE SOURCE
        │
        ▼  catalog/generator.js
        │    · per-code PLANNERS (templates.js) stamp a declarative case directive
        │    · merge hand-authored TRIGGERS (triggers.js) for domain-specific payloads
        │    · apply runnability POLICY (needs-scheme / needs-fixture / deferred)
        ▼
catalog/catalog.generated.js   181 JSON-serializable cases (138 runnable, 43 flagged)
        │    · also emits features/*.feature — explicit LCNC-style Gherkin, one Scenario
        │      Outline per endpoint, one Examples row per negative case (kept in sync).
        │
        ▼  features/*.feature → step_definitions/request.steps.js  (granular steps below)
        │
        ▼  support/engine.js         resolve directive → real Pactum request (role-aware) + backoff
        ▼  support/classifier.js     judge the response → one of 6 classes
        ▼  support/readback.js       (writes) confirm nothing actually changed
        ▼  support/triage.js         downgrade known-acceptable Jira quirks out of the gate
        ▼  support/reporter.js       md + json; gate on HIGH
        ▼  support/baseline.js       diff statuses vs committed baseline.json → drift signal
```

## Why a declarative catalog (not closures)

Cases in `catalog.generated.js` are **pure data** — `{ method, pathTemplate,
pathParams, authRole, body, expected, runnable, skipReason, ... }`. The engine
interprets them at run time. This keeps the catalog serializable, diffable, and
regenerable, and means the generated file is the auditable source of what runs.

## Case resolution (engine)

- **Path params**: `VALID` → runtime-seeded ids (`support/runtime.js`) or fixtures;
  `MISSING` → `constants/fixtures.js#MISSING`; explicit `pathValues` override both
  (e.g. a deliberately-invalid property key).
- **404 targeting**: the missing param is the last genuine *lookup* param — never
  `propKey` (a client-chosen upsert key, whose absence is normal → 201, not 404).
- **Body**: `BASELINE` → `constants/requestBodies.js` (with `{{RANDOM}}`/`{{ISSUE_KEY}}`
  substitution); explicit object/string; `text/plain` → raw body (415 cases).
- **Auth**: `admin`/`member`/`noaccess` → basic `email:token`; `none` → no header;
  `bad` → wrong token; `malformed` → non-base64 scheme. Unprovisioned real roles →
  the case is recorded `pending-creds`, never a false pass.

## Runnability policy (encodes the real site)

Recon proved this site's constraints, encoded in `catalog/templates.js`:
- **project-resource 403 → `needs-scheme`**: the default permission scheme is
  permissive, so a member gets broad perms; project-level 403 can't fire without a
  restrictive scheme. Only **global-admin 403** (create project/user/group/webhook)
  runs via the `member` role.
- **hard 409/413 without a trigger → deferred**: conflicts need a pre-existing/stale
  resource; oversize payloads are endpoint-specific.
- **429 → best-effort**: rate limits are cost-budget based on Jira Cloud →
  non-deterministic.

Nothing is silently skipped — every non-fired case carries a reason that maps to
`docs/flagged-cases.md`.

## Triage vs findings

The classifier is intentionally strict; the **triage layer** (`support/triage.js`)
then downgrades *verified* Jira behaviours (existence-hiding 404s, permissionless
reads returning 200, idempotent create-user, display-only remote links…) out of the
HIGH gate — each with a documented reason. Findings worth watching (`keepVisible`) stay
in the report as **observations**. This is what keeps HIGH findings trustworthy: a
HIGH means a genuine, un-triaged defect.

## Credentials (encrypted at rest)

Mirrors the LCNC encrypted-auth model. Tokens are stored **encrypted** in
`config/secrets.enc.json` (AES-256-CBC, key = SHA-256 of a password, `config/crypto.js`)
and decrypted at load by `config/auth.js`. The password defaults to **`mozark`**
(override via env `CREDS_KEY` for real protection — `mozark` is public, so it's
obfuscation, not secrecy). Token source priority: encrypted secrets → plaintext `.env`
(dev fallback). The rest of the framework only ever calls `auth.context(role)`, so the
source is swappable in one place. Encrypt with `npm run creds:encrypt`; verify with
`npm run creds:decrypt`.

## Environment

Runs against a disposable dev Jira Cloud site (`musteryashivam.atlassian.net`) — never
a real instance; negative runs mutate state and probe permissions. Fixtures: `KAN`
(team-managed) and `NEG` (company-managed, Scrum board) — the latter is the default
write target (widest surface). See `docs/recon-findings.md`.
