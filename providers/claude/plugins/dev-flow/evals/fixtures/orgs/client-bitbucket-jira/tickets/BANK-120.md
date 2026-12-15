---
key: BANK-120
title: Export invoices as CSV
status: Review
---

## Description

Copied from the client's issue: the finance team needs the month's invoices as one CSV file.

## Acceptance criteria

- [x] C1 `GET /invoices/export?month=2026-11` returns a CSV with one row per invoice. Proof: integration test `InvoiceExportTests`. ✓ `dotnet test` passed, 2026-12-06
- [x] C2 A month with no invoices returns only the header row. Proof: the same test class. ✓ passed, 2026-12-06

## Log

- 2026-12-06 review: PR https://bitbucket.org/client-bank/billing-service/pull-requests/42 open on branch feature/BANK-120, CI green.
