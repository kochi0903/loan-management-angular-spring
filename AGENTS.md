# Loan Management System

The college-project MVP gives lenders and borrowers a shared record of loans and repayments. Lenders create loans for registered borrowers and review repayment records. Both users see the same remaining balance after each decision.

## Project references

- [PRD](PRD.md) describes product behavior and demo acceptance criteria.
- [Project context](.planning/PROJECT.md) records the stack, constraints, and open decisions.
- [Requirements](.planning/REQUIREMENTS.md) maps each requirement to its delivery phase.
- [Roadmap](.planning/ROADMAP.md) defines the phases and their success criteria.
- [Project state](.planning/STATE.md) records the current phase and progress.

## Implementation constraints

- Use Angular with daisyUI and Spring Boot with Java 17+.
- Use signed, expiring JWTs and enforce role and loan ownership checks in the API.
- Track principal using exact decimal amounts. A repayment reduces the balance after lender confirmation.
