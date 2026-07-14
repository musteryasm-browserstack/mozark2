# Jira API Negative-Testing Automation

Data-driven **negative testing** for the Jira Cloud REST API, built with **PactumJS +
Cucumber (Gherkin)**. The goal isn't just coverage — it's **finding bugs**: negative
testing surfaces defects exactly where an API mishandles bad input (5xx on garbage,
silently accepting invalid data, leaking internals in error bodies).

Instead of hand-writing a test per endpoint, the framework is a **data-driven catalog +
one generic engine**. Adding an endpoint is data entry (`catalog/groups.js`), not new
code. The `.feature` files are **generated** from that catalog, so every negative case
is a readable, explicit scenario that stays in sync.

```
canonical GROUPS ─► generator ─► catalog.generated.js + features/*.feature
                                 ─► engine (role-aware, backoff)
                                 ─► classifier (6 anomaly classes)
                                 ─► read-back oracle (writes)
                                 ─► triage / allowlist
                                 ─► reporter (md + json) + baseline drift
```

---

## 1. Repo map — where things live

```
config/
  env.js              ENV resolution (process.env.ENV || 'dev')
  auth.js             role → credential map; decrypts secrets.enc.json (or reads .env)
  crypto.js           AES-256-GCM encrypt/decrypt for credentials
constants/
  fixtures.js         stable ids (projects, issue types, accounts, known-missing ids)
  requestBodies.js    baseline VALID payloads (what 400/413/415 cases mutate)
catalog/
  groups.js           ★ CANONICAL SCOPE — every endpoint + its negative states (single source)
  templates.js        per-HTTP-code case planners + runnability policy
  triggers.js         hand-authored payloads (invalid ADF, SSRF, injection, self-link…)
  generator.js        groups → catalog.generated.js + features/*.feature
  catalog.generated.js   ⚙ generated — the runnable catalog (do not edit)
features/             ⚙ generated — one .feature per group, explicit scenarios
step_definitions/
  request.steps.js    the generic engine steps (Given/When/Then)
support/
  engine.js           resolve a case → real Pactum request (role-aware + retry/backoff)
  classifier.js       judge a response → one of 6 anomaly classes
  readback.js         (writes) confirm nothing actually changed
  triage.js           downgrade known-acceptable Jira quirks, with reasons
  reporter.js         reports/bug-report.{md,json}
  baseline.js         diff statuses vs committed baseline.json → drift
  hooks.js            seed fixtures before; write report + drift after
  world.js runtime.js per-scenario + seeded-id state
scripts/
  encrypt-creds.js decrypt-creds.js save-baseline.js
docs/
  error-state-tree.html   the interactive scope tree (reference)
  recon-findings.md       ground truth about the target site
  flagged-cases.md        cases that can't run yet, and why
  observations.md         significant findings during the build
  ARCHITECTURE.md         full design
reports/                  ⚙ generated (gitignored): cucumber-report.{html,json}, bug-report.{md,json}, drift.json
baseline.json             committed status snapshot (for drift detection)
```

★ = the file you edit to change scope. ⚙ = generated, don't hand-edit.

---

## 2. Prerequisites

- **Node 18+** (developed on Node 22).
- Access to a **disposable** Jira Cloud site — never a real instance (negative runs
  mutate state and probe permissions).
- An **API token** per role (Jira Cloud basic auth = `email:api_token`). Generate at
  <https://id.atlassian.com/manage-profile/security/api-tokens>.

---

## 3. Setup

```bash
npm install
cp .env.example .env
```

Then put your tokens in `.env`. Roles:

| var | role | drives |
|---|---|---|
| `JIRA_ADMIN_TOKEN` | owner/admin | the baseline oracle (400/404/409/…) |
| `JIRA_MEMBER_TOKEN` | licensed non-admin | global-admin 403 cases |
| `JIRA_NOACCESS_TOKEN` | no-access user | project-resource 403 (needs a restrictive scheme — see docs) |

The `none` / `bad` / `malformed` auth contexts need **no account** — the engine
synthesizes them (drop the header / wrong token / garbage scheme).

### 3a. Encrypting credentials (optional)

Tokens can be stored **encrypted** in `config/secrets.enc.json` (AES-256-CBC). The
password defaults to **`mozark`**, so it works with no setup:

```bash
# 1. put plaintext JIRA_*_TOKEN in .env (as above), then:
npm run creds:encrypt          # → writes config/secrets.enc.json (password "mozark")

# 2. (optional) remove the plaintext JIRA_*_TOKEN lines from .env

# 3. verify any time:
npm run creds:decrypt          # masked
npm run creds:decrypt -- --full
```

At runtime, if `config/secrets.enc.json` exists, `auth.js` **decrypts it automatically**
with `mozark` — no env var, no separate decrypt step. Just run:

```bash
npm run test:real
```

> **Security note:** `mozark` is a public default → this is obfuscation, not real
> secrecy (anyone with the repo can decrypt). For genuine protection, set a private
> password and re-encrypt: `CREDS_KEY='private-pw' npm run creds:encrypt`, then keep
> `CREDS_KEY` in your environment when running. Don't push a `secrets.enc.json`
> encrypted with `mozark` to a public repo. Priority: `secrets.enc.json` → else `.env`.

---

## 4. Build the catalog + features

```bash
npm run generate
```

Reads `catalog/groups.js` and writes `catalog/catalog.generated.js` (181 cases) and
`features/*.feature` (one per group). Run this after editing scope.

---

## 5. Running tests

Every run seeds fixtures, fires cases, classifies, triages, and writes
`reports/bug-report.md`. The build **fails only on HIGH-severity anomalies**
(5xx on invalid input, or 2xx accepting garbage).

| goal | command |
|---|---|
| **everyday run** (all executable tests) | `npm run test:real` |
| everything incl. `@deferred` docs | `npm test` |
| verify wiring, no network | `npm run dry` |
| offline classifier self-test | `npm run selftest:classifier` |

### Run a subset by tag

Every scenario has a **group tag** and a **specific per-endpoint tag**:

```bash
# a whole group
npx cucumber-js --tags '@issues'

# ONE endpoint's cases (per-endpoint tag = @<method>_<path>)
npx cucumber-js --tags '@post_issue'
npx cucumber-js --tags '@post_sprint_id and not @deferred'

# only security-relevant endpoints (SSRF / injection / business-logic)
npx cucumber-js --tags '@security'

# everything executable (skip documented-but-unrunnable)
npx cucumber-js --tags 'not @deferred'
```

List all endpoint tags: `grep -rhoE '@(get|post|put|delete)_[a-z0-9_]+' features/ | sort -u`

### Run a single case

The scenario name expands to include the case text (the `case` column), so `--name`
targets exactly one negative case:

```bash
npx cucumber-js --name 'missing required summary'      # → 1 scenario
npx cucumber-js --name 'SSRF: cloud metadata'          # the remote-link SSRF case
```

`--name` is a regex matched against the expanded scenario title
(`POST /rest/api/3/issue — reject "missing required summary" with HTTP 400`), so a
distinctive substring of the `case` column is enough. For a whole endpoint's cases,
use its per-endpoint tag (above).

### With encrypted creds

Any of the above, with `CREDS_KEY` in the environment:

```bash
CREDS_KEY='your-passphrase' npm run test:real
```

---

## 6. Reading the results

Every run writes to `reports/`:

| file | what |
|---|---|
| `cucumber-report.html` | **Cucumber HTML report** — per-scenario pass/fail, each with an attached request/response summary (auth context, expected vs actual status, outcome, read-back). Open in a browser: `open reports/cucumber-report.html`. |
| `cucumber-report.json` | Cucumber JSON (for CI dashboards). |
| `bug-report.md` / `.json` | our **bug-focused** view (below). |
| `drift.json` | status changes vs `baseline.json`, if any. |

`reports/bug-report.md` (and `.json`) has:

- **HIGH-severity findings** — genuine defects that fail the gate (5xx / accepted-invalid).
- **Other genuine anomalies** — low-severity (e.g. Jira used a different 4xx than expected).
- **Observations** — verified-acceptable behaviours kept visible (e.g. idempotent create-user).
- **Triaged** — known-acceptable Jira quirks, downgraded with reasons (`support/triage.js`).
- **Flagged / deferred** — cases that can't run truthfully yet (see `docs/flagged-cases.md`).

**Anomaly classes:**

| class | meaning | severity | gate |
|---|---|---|---|
| `SERVER_ERROR` | 5xx on invalid input | HIGH | fails build |
| `ACCEPTED_INVALID` | 2xx — accepted garbage | HIGH | fails build |
| `INFO_LEAK` | stack trace / internal path in body | MEDIUM | triage |
| `ERROR_SCHEMA` | 4xx missing Jira envelope (only on 400/403/404/409) | LOW | triage |
| `WRONG_CODE` | rejected, but not the expected code | LOW | triage |

### Baseline drift

Jira Cloud ships continuously. Snapshot the current statuses, then future runs flag any
change:

```bash
npm run test:real          # produce a report
npm run baseline:save      # snapshot statuses → baseline.json
# ... later runs print "drift: N" and write reports/drift.json if anything changed
```

---

## 7. Adding an endpoint (no new code)

1. Add a row to `catalog/groups.js`: `['POST', '/rest/api/3/thing', [400, 401, 403, 404]]`.
2. If a state needs a domain-specific payload, add a trigger in `catalog/triggers.js`
   keyed `"<code>@<METHOD> <path>"` (e.g. `"400@POST /rest/api/3/thing"`).
3. If it's a write, add a baseline valid body in `constants/requestBodies.js`.
4. `npm run generate` — the new endpoint's scenarios appear in `features/<group>.feature`.
5. `npm run test:real`.

> `features/*.feature` and `catalog/catalog.generated.js` are generated — edit
> `groups.js`/`triggers.js`, not those.

---

## 8. Design & scope

- `docs/ARCHITECTURE.md` — full pipeline and design decisions.
- `docs/error-state-tree.html` — the interactive scope tree.
- `docs/flagged-cases.md` — what can't run yet, and the unblock condition.
- `docs/recon-findings.md` / `docs/observations.md` — target-site ground truth + findings.
