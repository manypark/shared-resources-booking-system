# Setup Guide

The app and API have not been scaffolded yet. This guide will be expanded during the initial repository setup.

## Expected local dependencies
- Flutter stable SDK and Dart SDK.
- Node.js LTS and a package manager.
- PostgreSQL 19.0 for the current project baseline.
- Docker / Docker Compose for local dependencies, if selected.

## Environment and security
- Store configuration in environment variables.
- Commit only an example environment file with placeholder values.
- Never commit DB passwords, JWT secrets, refresh token secrets or private keys.
- Keep client tokens in secure device storage.
- Provide separate local/test database configuration.

## Repository convention
All 10 microprojects will live inside the same portfolio monorepo. Each project will have its own frontend/backend folders and project documentation; no additional GitHub repository will be created for an individual project.
