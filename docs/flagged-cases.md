# Flagged cases — review store

Cases that cannot currently be exercised truthfully against the target site.
These are **not** passes and **not** bugs — they are parked here for review and
revisited when the blocking condition is resolved. (Plan §"Status" / doubt #8.)

Status legend: `pending-creds` · `env-unsupported` · `needs-fixture` · `deferred`

| # | Endpoint / case | Reason | Status | Unblock condition |
|---|---|---|---|---|
| 1a | **Global-admin 403** cases (create project/user/group, global config) | member token works and lacks global ADMINISTER | **UNBLOCKED** | usable now |
| 1b | **Project-write 403** (create/edit/delete issue, comment, worklog, etc.) — 35 cases | Requires a restrictive permission scheme (member: browse-only, writes denied). **The target site is on the Jira FREE plan, which forbids creating AND editing permission schemes** (`403 "…not allowed on the Jira free plan"`). Team-managed access-level control isn't in the public REST API, and a denied user gets 404 (existence-hide), not 403. | `env-free-plan` | Upgrade the site to Standard/paid → create a restrictive scheme on a company-managed project (member: BROWSE granted, writes denied) → set `RESTRICTIVE_SCHEME = true` in `constants/fixtures.js` (verified: flips 32 cases runnable) |
| 1c | IDOR cases (comment/worklog/attachment id owned by another user) | Needs a 2nd real low-priv account | `pending-creds` | Fix noaccess token (correct login email) |
| 2 | Sprint cases (`/rest/agile/1.0/sprint...`) | Now have NEG scrum board (board 2) | **UNBLOCKED** (fixture ready) | — |
| 3 | Components / versions (`POST /component`, `POST /version`, move/mergeto) | NEG is company-managed | **UNBLOCKED** (fixture ready) | — |
| 4 | `Config & schemes` net-coverage | NEG is company-managed (has classic schemes) | **UNBLOCKED** (fixture ready) | — |
| 5 | `PUT /rest/api/3/project/{key}` semantics | Test against NEG (company-managed) | `deferred` (verify at build time) | — |
| 6 | 6× oversize (413) + 3× conflict (409): issue-edit/bulk/comment/props/webhook + transition/link-type/group | Triggers + idempotent seed fixtures added | **UNBLOCKED** (all fire; Jira rejects with 400, triaged) | usable now |

### Genuinely deferred on the Free plan (4)

| endpoint / case | why it can't run on Free | unblock |
|---|---|---|
| `POST /rest/api/3/issue/{key}/attachments` 413 (oversized file) | needs a real multipart file upload; the engine sends JSON | add multipart support to the engine + a >10 MB temp file |
| `PUT /rest/api/3/issue/{key}` 409 (stale version) | **not applicable** — Jira issue edit has no optimistic-locking / `If-Match`; concurrent edits are last-write-wins, never 409 | n/a |
| `POST /rest/agile/1.0/sprint/{id}` 409 (already closed) | needs a seeded closed-sprint fixture (create → activate → close) + sprint-id resolution | seed a closed sprint on board 2 |
| `POST /rest/api/3/version/{id}/mergeto/{moveTo}` 409 (version conflict) | needs two conflicting versions; low value | seed two versions |

Plus: `429` rate-limit (1, non-deterministic) and 35× `env-free-plan` project-write 403 (row 1b).

> Update this table as cases are resolved or newly discovered. The runner should
> emit any case it had to skip for these reasons into this store automatically
> (target behaviour once the runner's triage layer is built).
