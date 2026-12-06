# AASA ID Center PostgreSQL integration tests

These tests run against a disposable PostgreSQL 16 service in GitHub Actions. The fixture recreates only the minimum dependencies needed to execute the exact `aasa_issue_member_card` and `aasa_revoke_member_card` function bodies inspected from Production. It does not connect to, read from, or write to the Production Supabase project.

Run locally with a disposable PostgreSQL database by setting `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, and `PGDATABASE`, then executing `bash tests/id-center/run-postgres-tests.sh`.

Validation rerun requested after the initial workflow raced the test-file commits.
