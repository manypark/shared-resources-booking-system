# Architecture Overview

This page will be completed after the product analysis is accepted.

The architecture must:
- Keep domain rules independent from Flutter, NestJS transport concerns and persistence.
- Define clear application use cases.
- Make infrastructure adapters replaceable through explicit contracts where that abstraction pays for itself.
- Enforce reservation consistency in the persistence boundary, not only through client-side or preflight availability checks.

Do not select patterns before the domain and use-case boundaries are understood. Record material choices as ADRs.
