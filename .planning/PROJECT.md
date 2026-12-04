# Loan Management System

## What This Is

A college-level SaaS project where lenders and borrowers share a record of their loans and repayments. Both roles self-register. Lenders create loans for registered borrowers and decide whether to accept repayment records the borrowers submit.

## Core Value

Both users can see the same remaining balance, and only repayments confirmed by the loan's lender reduce that balance.

## Requirements

### Validated

Validation begins with the first working phase.

### Active

- [ ] Lender and borrower registration, login, and API access control.
- [ ] Lender-created loans with account-scoped lists and details for both roles.
- [ ] Borrower repayment submissions, lender decisions, and accurate payoff status.
- [ ] Browser and API verification of the full workflow with separate accounts.

### Out of Scope

- Admin panel, admin role, lender verification, and account role changes.
- Borrower loan applications, underwriting, credit checks, and document uploads.
- Real disbursements, payment processing, and bank integrations.
- Interest, fees, installment schedules, overpayments, refunds, and reversal of confirmed repayments.
- Loan editing or deletion, notifications, password reset, and refresh tokens.

## Context

This is a new project. The [PRD](../PRD.md) records the product decisions and demo acceptance criteria. The demo uses fictional accounts. The lender checks an externally made payment before confirming the corresponding record in the app.

## Constraints

- **Frontend** uses Angular and daisyUI.
- **Backend** uses Spring Boot and Java 17+. Spring Security provides password hashing and validates signed, expiring JWTs. The API checks account roles and loan ownership.
- **Data** uses a relational database. Loan amounts use exact decimal arithmetic with up to two decimal places.
- **Demo** uses principal-only loans, one currency, and one pending repayment record per loan.

## Key Decisions

| Decision | Rationale | Outcome |
| --- | --- | --- |
| Self-registration for both roles | Supports the two-user demo directly. | Confirmed |
| Lenders link loans to borrowers by registered email | Associates the loan with an existing borrower account. | PRD assumption |
| Only confirmed repayments reduce balance | Keeps both views aligned with the lender's decision. | Confirmed |
| Database engine and demo currency | The PRD proposes file-backed H2 for a local demo and a configured currency. | Open |

---
*Last updated 2026-12-02 during project initialization.*
