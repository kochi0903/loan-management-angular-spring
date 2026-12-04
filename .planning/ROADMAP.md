# Roadmap for Loan Management System

## Overview

The MVP gives lenders and borrowers accounts, lets lenders create loans for registered borrowers, and lets both parties track repayments and balances through payoff. The demo verifies the full workflow and its access rules. The optional loan-list status filter is tracked in [requirements](REQUIREMENTS.md).

## Phases

- [ ] **Phase 1: Account Access** - Lenders and borrowers can register and securely sign in.
- [ ] **Phase 2: Loan Creation and Access** - Implementation in progress; browser verification remains.
- [ ] **Phase 3: Repayment Review and Payoff** - A borrower can report repayments and see confirmed amounts credited to their loan.
- [ ] **Phase 4: End-to-End Demo Verification** - Two separate pairs can complete the demo with correct balances and access controls.

## Phase Details

### Phase 1: Account Access

**Goal:** Lenders and borrowers can create accounts and securely reach their role-specific Angular workspaces.
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-01, AUTH-02
**Success Criteria** (what must be TRUE):
  1. A lender and a borrower can each choose their role and register from the sign-up page. Trying to register an existing email again with different capitalization is rejected.
  2. Both accounts can sign in to their respective workspaces. Correct credentials return a signed JWT with an expiry, and incorrect credentials return no token.
  3. A protected API request returns HTTP 401 when the JWT is missing, altered, or expired.
**Plans**: TBD
**UI hint**: yes

### Phase 2: Loan Creation and Access

**Goal:** A lender can create a loan for a registered borrower, and both parties can see the same loan details after signing in again.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: LOAN-01, LOAN-02, LOAN-03
**Success Criteria** (what must be TRUE):
  1. A lender can create a loan of `1,000.00` using a registered borrower's email. It appears in both parties' loan lists and remains visible after they sign in again.
  2. Both detail views show the other party's display name, status Active, principal and remaining balance of `1,000.00`, confirmed total of `0.00`, and an empty repayment history.
  3. An unregistered email, a lender's email, or an amount that is nonpositive or has more than two decimal places yields a validation message and creates no loan.
  4. A borrower cannot create a loan, and an unrelated account cannot retrieve another user's loan by ID or see it in the loan list.
**Plans**: TBD
**UI hint**: yes

### Phase 3: Repayment Review and Payoff

**Goal:** Borrowers and lenders can follow a repayment from submission through decision and see the same balance through payoff.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: PAY-01, PAY-02, PAY-03
**Success Criteria** (what must be TRUE):
  1. The assigned borrower can report a `250.00` repayment on an Active loan with a `1,000.00` balance. Both parties see the amount, submission time, Pending status, and any supplied reference. The balance stays at `1,000.00`.
  2. A submission is rejected when the caller is someone other than the assigned borrower, the loan is Repaid, another repayment is Pending, or the amount is nonpositive, above the balance, or has more than two decimal places.
  3. A decision from anyone other than the originating lender is denied. If the lender rejects a Pending record, both parties see Rejected, the balance stays unchanged, and the borrower can submit a new record.
  4. When the lender confirms a `250.00` repayment on a `1,000.00` balance, both parties see Confirmed and a new balance of `750.00`. The recorded decision has a timestamp. Repeated or simultaneous decisions leave the first decision and resulting balance unchanged.
  5. Confirming the final `750.00` leaves both parties with a `0.00` balance and Repaid status. They can still see the full repayment history.
**Plans**: TBD
**UI hint**: yes

### Phase 4: End-to-End Demo Verification

**Goal:** The complete college demo can be reproduced with separate lender and borrower sessions and verified balances and permissions.
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: DEMO-01
**Success Criteria** (what must be TRUE):
  1. Two distinct lender-and-borrower pairs can complete registration, sign-in, loan creation, repayment submission, and payoff in the browser. Both parties in each pair see the expected balances and repayment statuses throughout.
  2. Direct API checks deny protected requests with invalid JWTs, the wrong role, or an unrelated account and confirm that repeated repayment decisions yield a single credit.
  3. The Angular build and the Spring Boot backend checks pass for the demo revision.
**Plans**: TBD

## Progress

| Phase | Plans Complete | Status | Completed |
| --- | --- | --- | --- |
| 1. Account Access | 0/TBD | Not started | - |
| 2. Loan Creation and Access | 0/TBD | Not started | - |
| 3. Repayment Review and Payoff | 0/TBD | Implemented; browser and PostgreSQL verification pending | - |
| 4. End-to-End Demo Verification | 0/TBD | In progress | - |
