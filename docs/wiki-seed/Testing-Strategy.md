# Testing Strategy

Initial testing direction, to be refined after architecture design:

- Domain unit tests: invariants, interval overlap, state transitions and cancellation rules.
- Application tests: use-case orchestration and port interaction.
- API integration tests: authentication, authorization, validation and HTTP error mapping.
- Database integration tests: persistence constraints and transaction behavior.
- Concurrency test: parallel overlapping reservation requests must yield exactly one success.
- Flutter tests: widget states, navigation and user-visible error handling.

Critical business rules must be testable without requiring UI tests.
