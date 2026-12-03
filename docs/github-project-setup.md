# GitHub Projects - ResourceHub MVP

This guide completes the GitHub Projects v2 setup for this repository.

> The connected GitHub actions can create repository files and Issues, but do not expose Project v2 creation, custom-field management, or native sub-issue linking. Complete those UI-only steps below.

## 1. Create the Project

1. Open the repository: https://github.com/manypark/shared-resources-booking-system
2. Open the **Projects** tab.
3. Select **New project** and choose a **Board**.
4. Name it **ResourceHub - MVP**.
5. Ensure the project is linked to this repository.

## 2. Add fields

| Field | Type | Values |
|---|---|---|
| Status | Built-in Status | Backlog, Ready, In Progress, In Review, Done, Blocked |
| Priority | Single select | P0, P1, P2, P3 |
| Work Type | Single select | Epic, User Story, Task, Bug, Spike |
| Area | Single select | Mobile, API, Domain, Database, UX, Docs, Infrastructure, Testing |
| Estimate | Number | Use relative points: 1, 2, 3, 5, 8 |
| Iteration | Iteration | One 14-day MVP iteration |

Use these priorities initially:
- P0: create reservation and concurrency consistency (US-04).
- P1: sign-in, browse resources, availability, own reservations, cancel, admin resources.
- P2: documentation, UX polish and non-critical refinements.
- P3: ideas explicitly outside MVP.

## 3. Create views

### Board
- Layout: Board
- Group by: Status
- Filter: repository = this repository
- Show fields: Priority, Work Type, Area, Estimate, Iteration

### Backlog
- Layout: Table
- Sort by: Priority, then Estimate
- Show closed items only when auditing completed work.

### MVP iteration
- Layout: Board or Table
- Filter: Iteration = current MVP iteration
- Group by: Status

## 4. Add existing issues

Add the epic, user stories and technical tasks:
- Epic: #1
- User Stories: #2 through #8
- Technical Tasks: #9 through #20 and #22 through #36
- Duplicate closed task: #21 (do not add)

## 5. Link story/task hierarchy

For each technical task, open the parent user story and use **Convert to sub-issue** / **Add sub-issue** to associate it with the story. Parent mapping:

| Parent story | Task issues |
|---|---|
| #2 US-01 | #9–#12 |
| #3 US-02 | #13–#16 |
| #4 US-03 | #17–#20 |
| #5 US-04 | #22–#26 |
| #6 US-05 | #27–#29 |
| #7 US-06 | #30–#32 |
| #8 US-07 | #33–#36 |

Add each story as a child/sub-issue of Epic #1 if the repository's Projects experience supports that hierarchy. Otherwise, retain the issue references in the Epic body.

## 6. Suggested initial status

- Epic #1: Ready for analysis approval.
- Stories #2–#8: Backlog.
- Technical tasks #9–#20 and #22–#36: Backlog.
- Day 1 analysis and UX review tasks (see their issues): In Progress once you start them.

## 7. Operating rules

- Move an Issue to In Progress only when work actually starts.
- Move it to In Review when a PR is ready.
- Close it only when its acceptance/completion criteria are met.
- Keep scope changes visible as new Issues rather than silently expanding a story.
- Link Pull Requests to Issues using `Closes #<number>` when the PR fully satisfies the Issue.
