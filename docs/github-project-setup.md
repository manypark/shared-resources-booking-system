# GitHub Projects - ResourceHub MVP

All project documentation remains as files under `docs/`; no GitHub Wiki will be used.

> The connected GitHub actions can create repository files and Issues, but do not expose Project v2 creation, custom-field management or native sub-issue linking. Complete those UI-only steps below.

## 1. Create the Project

1. Open https://github.com/manypark/shared-resources-booking-system
2. Open **Projects**.
3. Select **New project** and choose a **Board**.
4. Name it **ResourceHub - MVP** and link the repository.

## 2. Add fields

| Field | Type | Values |
|---|---|---|
| Status | Built-in Status | Backlog, Ready, In Progress, In Review, Done, Blocked |
| Priority | Single select | P0, P1, P2, P3 |
| Work Type | Single select | Epic, User Story, Task, Bug, Spike |
| Area | Single select | Mobile, API, Domain, Database, UX, Docs, Infrastructure, Testing, Operations |
| Estimate | Number | 1, 2, 3, 5, 8 |
| Iteration | Iteration | One 14-day MVP iteration |

Priorities:
- P0: reservation creation and concurrency consistency (US-04).
- P1: authentication/session, resource browsing/availability, history/cancellation, registration/profile and admin resource management.
- P2: UX polish and documentation refinements.
- P3: future ideas outside MVP.

## 3. Create views

- **Board:** Board layout, grouped by Status.
- **Backlog:** Table sorted by Priority and Estimate.
- **MVP iteration:** Board or Table filtered to current iteration.

Show Priority, Work Type, Area, Estimate and Iteration.

## 4. Add issues to the project

- Epic: #1
- Stories: #2–#8 and #39.
- Day 1 analysis/review tasks: #37 and #38.
- Technical tasks: #9–#20, #22–#36, #41–#44, #48–#50.
- Exclude #21 (duplicate) and #40, #45–#47 (closed/not planned).

## 5. Link story/task hierarchy

Use GitHub's native **Add sub-issue** action where available. Task-to-story mappings are maintained in each Task body and in [the backlog index](github-backlog-index.md). Add each story as a child/sub-issue of Epic #1 if the UI supports the hierarchy.

## 6. Suggested initial status

- Epic #1: Ready for remaining product decision and architecture planning.
- Stories: Backlog.
- #37 and #38: In Progress while confirming the last remaining slot duration decision and checking the revised registration behavior in the accepted design.
- Technical tasks: Backlog until architecture is accepted.

## 7. Operating rules

- Move an Issue to In Progress only when work actually starts.
- Move it to In Review when a PR is ready.
- Close it only when acceptance/completion criteria are met.
- Record scope changes as Issues, not silent scope expansion.
- Link Pull Requests with `Closes #<number>` when the PR fully satisfies the Issue.
