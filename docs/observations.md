# Observations log

Running log of significant findings during the build. Newest first.

---

## 2026-07-14 — Maxed out Free-plan coverage: 9 more cases converted (129 → 138)
Pushed the achievable deferred cases to runnable. Added 6 oversize (413) triggers
(issue edit, bulk >50-item, comment, comment-property, worklog-property, webhook) and
3 conflict (409) triggers (invalid transition id, duplicate link-type, duplicate group
— the last two backed by idempotent BeforeAll seed fixtures). Also made `{id}`
path-resolution context-aware (comment vs worklog vs version) so property/worklog cases
address the right resource.

**Behavioural finding:** Jira rejects all of these with **400**, not the tree's
speculative 413/409 — e.g. duplicate group → 400 (not 409), invalid transition id → 400,
oversized bodies → 400. Added 409 to the speculative-substitution triage set. All 9 fire
as clean, correctly-triaged rejections (0 HIGH, no accidental creation). Result:
**138/138 executable pass**, 43 remaining deferred.

**4 cases genuinely remain deferred on Free** (documented in flagged-cases.md):
attachments 413 (needs multipart file upload — engine sends JSON), issue-edit 409
(Jira issues have no optimistic-locking/If-Match → not applicable), sprint 409
(needs a seeded closed-sprint + sprint-id fixture), version mergeto 409 (needs two
conflicting versions — low value). Plus 429 (non-deterministic) and 35 env-free-plan.

---

## 2026-07-14 — RBAC hardening blocked by the Jira Free plan (framework made flag-ready)
Attempted the RBAC-hardening step (restrictive permission scheme → clean project-write
403 for `member`). **Blocked by the Free plan**: both creating and editing permission
schemes return `403 "…not allowed on the Jira free plan"`. Team-managed access-level
control isn't exposed in the public REST API, and even a fully access-denied user gets
**404 (existence-hide), not 403**, on most resource endpoints. So clean project-403
testing is not achievable on this site — an environment limitation, not a framework gap.

Made the framework **flag-ready** instead: `constants/fixtures.js#RESTRICTIVE_SCHEME`
(default false). The 403 policy in `catalog/templates.js` defers project-write 403 as
`env-free-plan` while false; flipping to true makes them runnable via `member`
(verified: 129 → 161 runnable, +32 cases). Unblock = upgrade plan → apply a restrictive
scheme → flip the flag. Global-admin 403 (create project/user/group/webhook) already runs.

---

## 2026-07-14 — Gherkin rebuilt to explicit per-case scenarios (LCNC style)
The original one-scenario-per-group "run the catalog" phrasing was a black box — it
hid every actual test. Rebuilt the Gherkin layer so each negative case is an explicit,
readable scenario: make request → set credential context → set body → expect status →
receive response → validate safe rejection → (writes) confirm nothing persisted.
Feature files are now **generated per group** (Scenario Outline per endpoint, one
Examples row per case) from `catalog/groups.js`, so they read like authored tests and
stay in sync. Result: **181 scenarios** (129 executable + 52 documented @deferred),
1040 steps. `npm run test:real` runs the 129 executable tests.

---

## 2026-07-14 — First full sweep: 0 genuine bugs, 3 behavioural observations
Full sweep of 129 runnable cases: **69 clean rejections · 29 low-severity code
mismatches · 31 triaged-acceptable · 0 HIGH**. No 5xx-on-garbage and no genuine
accepted-invalid defects — the Jira Cloud API is robust across this surface.

**Verified-acceptable behaviours kept visible as observations** (not bugs, but noted):
1. `POST /rest/api/3/user` with an existing email → **201 with the same accountId**
   (idempotent by email — returns the existing account, not a duplicate). Tree's 409
   expectation was wrong.
2. `POST /rest/api/3/issue/{key}/remotelink` with an internal URL (`169.254.169.254`)
   → **201 accepted**. Remote links are display-only and never server-fetched, so this
   is **not SSRF**.
3. `POST /rest/api/3/issue/{key}/votes` on your own reported issue → **204**. Jira
   Cloud does **not** enforce the classic "cannot vote for your own issue" rule.

**Systemic Jira behaviours triaged as known-acceptable** (with reasons in support/triage.js):
- `401/403 → 404` on resource-scoped endpoints (existence-hiding — deliberate).
- Permissionless reads (`search/jql`, `project/search`, `users/search`,
  `permissions/check`) return `200`/empty to anon or empty input, not a validation error.
- Speculative tree codes (413/414/415) → Jira rejects with a different clean 4xx.

## 2026-07-14 — Framework bugs found & fixed by the first live runs
The live sweeps surfaced defects in the harness itself (exactly what a dry-run can't):
1. **`withJson(string)` crash** — Pactum treats a string arg as a filename. Bare-JSON
   bodies (watchers = a quoted accountId) must go through `withBody`. Fixed in engine.
2. **False `ACCEPTED_INVALID` on property 404** — the "last path param missing"
   heuristic missed `{propKey}` (a client-chosen upsert key) instead of the parent
   `{key}`, so a valid property got created (201) and misclassified. Fixed: 404 targets
   the last genuine *lookup* param, never `propKey`.
3. **Accidental-create risk** — 404 cases on no-path-param POSTs (`/issue`, `/bulk`,
   `/component`, `/version`, `/issueLink`) would send a valid baseline and actually
   create a resource. Fixed with body/query-driven 404 triggers (bad project key).
4. **`ERROR_SCHEMA` over-flagging** — the Jira envelope is only guaranteed on
   400/403/404/409; 401 is plain text and 405/415 come from the gateway. Restricted
   the check to envelope-guaranteed codes.

## 2026-07-14 — Company-managed project has its own issue-type scheme
`NEG` (company-managed) issue-type ids differ from `KAN` (team-managed): Task is
`10008` in NEG vs `10003` in KAN. Fixtures/payloads must use the target project's
scheme — seeding failed silently until corrected. Issue-type ids are per project.

---

## 2026-07-14 — Generator round-trips the tree exactly (181 cases)
`npm run generate` emits **181 cases** — identical to the tree's stated "181 state
cases." This validates the canonical-source design: `catalog/groups.js` is the single
source, and the generator reproduces the locked scope precisely (no drift).

Split: **129 runnable · 52 flagged**. Flagged breakdown (all with explicit, honest reasons):
- `needs-scheme` 35 — project-resource 403 (site default permission scheme is permissive)
- `needs-fixture` 6 — 409 conflicts needing a pre-existing/stale resource
- `needs-trigger` 7 — 413/414 oversize cases (endpoint-specific, no hand-authored trigger yet)
- `best-effort` 1 — 429 rate-limit (cost-budget based on Jira Cloud → non-deterministic)
- `net-coverage` 3 — Config & schemes net-coverage placeholders

Takeaway: coverage is honest by construction — nothing is silently passed; every
non-fired case carries a reason that maps to `docs/flagged-cases.md`.

## 2026-07-14 — Site is a single-project, permissive, team-managed instance
See docs/recon-findings.md. Two facts drove real design decisions:
1. Default permission scheme is permissive → project-level 403 can't fire without a
   restrictive scheme. Encoded as the `needs-scheme` policy in catalog/templates.js.
2. A zero-product account only ever yields 401 (web-login redirect), useless for 403.
   → the useful low-priv shape is "has product access, excluded from a private project."

## 2026-07-14 — Company-managed project creation works on this site
`POST /rest/api/3/project` with a classic template → 201. Created `NEG` (company-managed,
Scrum board 2). Unblocks sprints + components/versions/schemes as fixtures, and enables a
custom permission scheme for the RBAC-hardening step.
