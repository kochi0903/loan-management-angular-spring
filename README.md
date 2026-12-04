# Loan Management System

An Angular and Spring Boot application for shared loan and repayment records.

## Start with Docker and PostgreSQL

Requirements: Docker Desktop with Compose, Node.js 20, and npm.

From the project root in PowerShell, set a JWT signing secret of at least 32 UTF-8 bytes and start the API and PostgreSQL:

```powershell
$env:APP_JWT_SECRET = "replace-with-a-long-random-secret-32-bytes-or-more"
docker compose up --build -d
```

In another terminal:

```powershell
cd frontend
npm install
npm start
```

Open http://localhost:4200. The Angular development server proxies API calls to port 8080. PostgreSQL and the API listen on localhost ports 15432 and 8080. Set `DB_PORT` to change the exposed PostgreSQL port; when running the API locally, also set `DB_URL` to use that port. PostgreSQL data is stored in the `loan_postgres_data` Docker volume. `docker compose down` stops the containers without deleting that volume.

The local database credentials default to `loans` / `loans_local`. Set `DB_USERNAME` and `DB_PASSWORD` before starting to override them. Set credentials before the database volume is first initialized; changing them later does not change existing PostgreSQL users.

If port 8080 is in use, set `API_PORT` before starting Compose. The Angular proxy defaults to 8080; update `frontend/proxy.conf.json` to match a different API port.

## Run the API locally

Java 17 or later and Maven are required. Set `APP_JWT_SECRET` as above, start PostgreSQL with `docker compose up -d database`, then run `mvn spring-boot:run` from the `backend` directory. The API uses the local Compose database by default. Set `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` to override the connection.

Existing H2 files under `backend/data` are not imported automatically and remain untouched. The project's existing H2 accounts were migrated to PostgreSQL on 2026-12-03; their IDs and password hashes were preserved. H2 is retained only for fast automated tests; the PostgreSQL Testcontainers test requires a running Docker daemon. The migration utility in `backend/tools` refuses to copy into a nonempty PostgreSQL database.

## Verification

Run backend tests with `mvn test` from `backend`, and build the frontend with `npm run build` from `frontend`. The browser workflow test runs with `npm run test:e2e` from `frontend` and uses an installed Google Chrome. It mocks the API and keeps its test data in memory; it does not verify the real PostgreSQL-backed API. Verify the full workflow separately against an isolated test database before relying on the demo.
