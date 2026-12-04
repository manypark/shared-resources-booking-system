# Setup Guide

The app and API will be scaffolded after architecture design.

## Expected dependencies
- Flutter stable SDK and Dart SDK.
- Node.js LTS and a package manager.
- PostgreSQL 19.0 baseline.
- Docker / Docker Compose if selected for local database orchestration.

## Environment and security
- Configuration through environment variables.
- Commit only example files with placeholder values.
- Never commit DB passwords, JWT secrets, refresh secrets or private keys.
- Store mobile tokens in secure device storage.
- Use separate local/test databases.
- Apply session expiry and refresh-token rotation server-side.

## Repository convention
All 10 microprojects live in the same portfolio monorepo. Each project gets separate frontend/backend directories and documentation; no additional GitHub repository is created.
