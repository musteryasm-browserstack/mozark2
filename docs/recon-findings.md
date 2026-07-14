# Recon findings — target Jira Cloud site

Site: `https://musteryashivam.atlassian.net`
Owner account: `musteryashivam@gmail.com` (accountId `712020:9cdf2a2c-3e3f-4f08-9d63-28e8c798d49d`)
Recon date: 2026-07-14

## Products & licenses
- **Jira Software** only (10 seats). No Jira Service Management, no Confluence.
- Application role key: `jira-software`.
- **Plan tier: FREE** — confirmed via API: creating/editing permission schemes returns
  `403 "…not allowed on the Jira free plan"`. This blocks restrictive-scheme RBAC, so
  project-write 403 cases are deferred `env-free-plan` (see docs/flagged-cases.md #1b).

## Projects
- Exactly one project: **KAN** — id `10000`, type `software`, **style `next-gen` (team-managed)**, name "My Kanban Project".
- ⚠️ Team-managed (next-gen) projects do **not** expose classic components, versions,
  version move/mergeto, or permission/notification/workflow schemes the way
  company-managed projects do. Several tree endpoints (Projects, Project structure,
  Config & schemes) may return 404/400 for **project-type** reasons, not bad input.
  → For clean semantic testing of those, provision a **company-managed** project.

## Boards / Agile
- One board: id `1`, type `simple` (Kanban) — **"does not support sprints"**.
- ⚠️ Agile group sprint cases (create / close / add-issue) cannot run until a
  **Scrum** board exists.

## Issue types (KAN createmeta)
- Epic `10001`, Subtask `10002`, Task `10003`, Story `10004`, Feature `10005`, Bug `10006`.
- Baseline issue creation → **Task (10003)**.

## Issues
- KAN is **empty** (0 issues). Must seed a fixture issue for `{key}`-path and
  read-back cases (owner has create permission — confirmed).

## Users
- Only human user is the **owner**. All other accounts are apps/bots.
- **API user creation works** — verified `POST /rest/api/3/user` → 201, `DELETE` → 204.
- RBAC accounts provisioned 2026-07-14 (invites sent to owner's inbox via plus-addressing):

  | Role | Email | accountId |
  |---|---|---|
  | admin/owner | `musteryashivam@gmail.com` | `712020:9cdf2a2c-3e3f-4f08-9d63-28e8c798d49d` |
  | member | `musteryashivam+member@gmail.com` | `712020:b2699162-95ee-4053-bcfc-876bd8b114c7` |
  | noaccess | `musteryashivam+noaccess@gmail.com` | `712020:cf68112e-5b21-4e6c-910e-80dbcc54f8ce` |

- Cannot mint API tokens for other users (no impersonation). Owner must accept each
  invite and generate a token per account at
  `id.atlassian.com/manage-profile/security/api-tokens`. **Tokens pending.**

## RBAC profiling & the NEG project
- **member** (`musteryasm1`, token verified): sees KAN, `CREATE_ISSUES` true, global
  `ADMINISTER` **false** (→ cleanly 403s on global-admin actions), but
  `ADMINISTER_PROJECTS` **true** on both KAN and NEG.
- ⚠️ **Site default permission scheme is permissive** — every licensed user gets
  broad project permissions. So project-resource 403s (issue/comment/worklog on a
  project) will NOT fire for member/noaccess until a **restrictive permission
  scheme** is attached to a private company-managed project. Adding more accounts
  does not help; the scheme does.
- **noaccess** (`musteryashivam+noaccess@gmail.com`, token verified valid): account has
  `appRoles: NONE`, `groups: NONE` → **no Jira product access** → `/myself` returns
  `401 text/html` (web-login redirect). The token is fine; the account can't reach the
  API. A zero-access account only ever yields 401 = same as synthetic none/bad/malformed,
  so it's useless for 403 testing until granted product access AND excluded from a private
  project via a restrictive scheme (RBAC-hardening step).

- **NEG project created 2026-07-14** — `POST /rest/api/3/project` → 201, id `10001`,
  key `NEG`, **company-managed** (`style: classic`), Scrum template → **board 2 (scrum)**.
  Unblocks: sprints (flagged #2), components/versions/schemes (flagged #3–4) as fixtures.
  Company-managed also allows attaching a custom permission scheme (the RBAC fix above).

## Auth mechanism
- Jira Cloud REST v3 basic auth: `email:api_token` base64. In Pactum: `spec.withAuth(email, token)`.
- REST base: `/rest/api/3`; Agile base: `/rest/agile/1.0`.
