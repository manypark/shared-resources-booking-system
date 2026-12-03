# GitHub Projects - ResourceHub MVP

This guide completes GitHub Projects v2 setup for this repository. All project documentation remains in `docs/`; no GitHub Wiki will be used.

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
| Area | Single select | Mobile, API, Domain, Database, UX, Docs, Infrastructure, Testing |
| Estimate | Number | 1, 2, 3, 5, 8 |
| Iteration | Iteration | One 14-day MVP iteration |

Priorities:
- P0: reservation creation and concurrency consistency (US-04).
- P1: registration/session, resource browsing/availability, reservation history/cancellation, profile and admin resource management.
- P2: UX polish and documentation refinements.
- P3: future ideas outside the MVP.

## 3. Create views

- **Board:** Board layout, grouped by Status.
- **Backlog:** Table sorted by Priority and Estimate.
- **MVP iteration:** Board or Table filtered to current iteration.

Show Priority, Work Type, Area, Estimate and Iteration fields.

## 4. Add issues to the project

- Epic: #1
- Stories: #2–#8 and the new stories linked from [backlog index](github-backlog-index.md).
- Tasks: all open `[TASK]` Issues listed in the backlog index.
- Exclude #21, which is closed as a duplicate of #20.

## 5. Link story/task hierarchy

Use GitHub's native Add sub-issue action where available. Task-to-story links are also written in each task body and the backlog index. Link each story to Epic #1 if the UI supports it.

## 6. Operating rules

- Move an Issue to In Progress only when work starts.
- Move it to In Review when a PR is ready.
- Close it only when acceptance/completion criteria are met.
- Record scope changes as Issues, not silent scope expansion.
- Link Pull Requests with `Closes #<number>` when the PR fully satisfies an Issue.
