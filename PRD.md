# Loan Management System PRD

**Scope** · College-project MVP  
**Roles** · Lender and Borrower  
**Stack** · Angular with daisyUI, Spring Boot with Java 17+, and JWT authentication

## Problem and target users

Lenders and borrowers need a shared record of a loan, its remaining balance, and which repayments have been accepted. Tracking this separately makes it hard to know whether a payment has been reported, verified, or credited to the loan.

| User | Need |
| --- | --- |
| Lender | Create a loan for a registered borrower, track its balance, and review repayment records submitted by that borrower. |
| Borrower | View loans assigned to their account, record a repayment made outside the app, and see the lender's decision and updated balance. |

## MVP goals

- Demonstrate the full workflow from self-registration through a fully repaid loan.
- Keep the loan balance consistent for both users and show the status of every repayment record.
- Enforce role permissions and loan ownership in the Spring Boot API.

## Core workflows

1. **Register and sign in.** A user enters a name, email, and password and chooses Lender or Borrower. After sign-in, Angular shows the loan list for that role.
2. **Create and view a loan.** The lender enters the borrower's registered email and the principal amount. The system creates an active loan linked to both accounts. The borrower sees the loan on their next visit or refresh.
3. **Submit a repayment record.** The borrower opens an active loan, enters the amount paid outside the app, and may add a reference. The record appears as pending for both users. The balance stays the same while the lender reviews it.
4. **Review the repayment.** The lender confirms or rejects the pending record. Confirmation reduces the balance by the recorded amount. Rejection leaves the balance as it was and lets the borrower submit a new record. When the balance reaches zero, the loan becomes repaid.

## Prioritized requirements

**P0** is required for the MVP demo. **P1** is optional after the P0 acceptance criteria pass.

| ID | Priority | Requirement |
| --- | --- | --- |
| FR-01 | P0 | Let users register with a display name, unique email, password, and exactly one role. Match emails case-insensitively. Store passwords as hashes using Spring Security's password encoder. |
| FR-02 | P0 | Return a signed, expiring JWT after successful login. On protected requests, the API must validate the JWT and enforce the caller's role and ownership of the loan. Lenders may act on loans they created. Borrowers may act on loans assigned to them. |
| FR-03 | P0 | Let a lender create a loan for an existing Borrower account using its registered email. Require a positive principal with at most two decimal places. Store the authenticated lender, the borrower, the principal, and the creation time. |
| FR-04 | P0 | Provide a loan list and detail view to each role. The detail view shows the counterpart's display name, principal, confirmed amount paid, remaining balance, loan status, and repayment history. Each repayment entry shows its amount, submission time, status, and optional reference. |
| FR-05 | P0 | Let the assigned borrower submit a repayment record for an active loan. Accept a positive amount with at most two decimal places, up to the remaining balance. Allow one pending record per loan at a time. |
| FR-06 | P0 | Let the originating lender confirm or reject a pending repayment. Save the decision and its time. A confirmed or rejected record is final. The database write must prevent repeated or simultaneous decisions from crediting a payment twice. |
| FR-07 | P0 | Calculate the remaining balance as principal minus the total of confirmed repayments. Use exact decimal arithmetic. The initial balance equals the principal. Set the loan status to Repaid when the balance reaches zero. |
| FR-08 | P1 | Allow each user to filter their loan list by Active or Repaid status. |

## User stories and acceptance criteria

### US-01 · Register and access the workspace · FR-01, FR-02

As a lender or borrower, I want my own account so I can sign in and see my loans.

- [ ] A new user can register as either role and sign in to the corresponding loan list. Registering an existing email with different capitalization fails.
- [ ] Invalid credentials return no token. A protected request with a missing, altered, or expired JWT returns HTTP 401.
- [ ] A signed-in borrower cannot create a loan or decide a payment. A signed-in lender cannot submit a borrower repayment. Attempting to open another user's loan by its ID reveals no loan data and causes no data change.

### US-02 · Create and view a loan · FR-03, FR-04

As a lender, I want to create a loan linked to a borrower so we can both track it.

- [ ] When a lender creates a loan of `1,000.00` for a registered borrower, both users can see an Active loan with principal and balance of `1,000.00` and confirmed payments of `0.00`.
- [ ] An unregistered email, a lender's email, or a zero, negative, or over-precision principal produces a validation message and saves no loan.
- [ ] After both users sign out and sign in again, the loan is still visible to those two accounts. It is absent from unrelated users' loan lists.

### US-03 · Submit a repayment · FR-04, FR-05

As a borrower, I want to report a repayment and see whether the lender has reviewed it.

- [ ] From a loan with a `1,000.00` balance, the borrower can submit `250.00`. Both accounts show one Pending record and a balance of `1,000.00`.
- [ ] A zero, negative, or over-precision amount, an amount above the remaining balance, or a second submission while one is pending produces a validation message and creates no new record.
- [ ] After a lender rejects a repayment, the borrower sees Rejected in the history and can submit a new record. Submissions on Repaid loans are rejected.

### US-04 · Confirm or reject a repayment · FR-04, FR-06, FR-07

As a lender, I want to decide whether to accept each repayment so the balance reflects payments I have verified.

- [ ] Confirming `250.00` against a `1,000.00` balance shows Confirmed in the history and `750.00` remaining for both accounts. Repeating or racing the decision applies the credit only once.
- [ ] Rejecting a pending record shows Rejected in the history and preserves the remaining balance.
- [ ] Confirming a final payment of `750.00` brings the balance to `0.00`, marks the loan Repaid, and leaves the complete history available to both accounts.

### US-05 · Filter the loan list · FR-08, optional

As a user with several loans, I want to filter by status so I can find active or repaid loans quickly.

- [ ] With one Active and one Repaid loan in the user's list, either filter returns only the matching loan. Clearing the filter shows both.

## UI and technical requirements

- Build sign-up, sign-in, role-specific loan lists, and loan details in Angular. Use daisyUI for forms, buttons, tables, alerts, and status badges. Pair status colors with visible labels and show an empty state for a user with no loans.
- Use Spring Boot on Java 17+ for the REST API and Spring Security for login, JWT validation, and authorization. Derive identity and permissions from the authenticated account. Store users, loans, and repayment records in a relational database.
- Verify each UI story in a browser. Run the primary scenario with separate lender and borrower sessions and check denied access through direct API requests. Verify that the Angular build and backend checks pass before the demo.

## Out of scope

- Admin panel or admin role, lender verification, and changing an account's role after sign-up.
- Borrower loan applications, underwriting, credit checks, and document uploads.
- Real disbursements, payment processing, payment webhooks, and bank integrations.
- Interest, fees, installment schedules, late-payment rules, overpayments, and refunds.
- Editing or deleting loans, and reversing confirmed repayments.
- Automated notifications, password reset, and refresh tokens.

## Success metrics

| Metric | Proposed demo target | How to verify |
| --- | --- | --- |
| End-to-end completion | Two demo pairs each complete registration, loan creation, repayment submission, confirmation, and payoff. | Run the workflow with distinct test accounts and record each completed step. |
| Balance accuracy | Every tested pending, confirmed, and rejected repayment produces the expected balance for both users. | Compare both users' views with the expected balances in US-03 and US-04, including repeated confirmation. |
| Access control | Zero unauthorized reads or writes in the demo access tests. | Test protected endpoints without a valid JWT, with the wrong role, and with an unrelated account. |

## Assumptions

- The project uses fictional accounts and tracks payments made outside the app. The lender verifies each payment before confirming its record.
- Each account has one self-selected role. The lender already knows the borrower's registered email when creating a loan.
- Each loan has one lender and one borrower. The demo uses one currency, tracks principal only, and does not require a due date.
- A borrower can have one pending repayment per loan at a time. The lender resolves it before another can be submitted on that loan.

## Open decisions

| Decision | Proposed default |
| --- | --- |
| Demo currency and display format | Set a single currency in configuration before the demo and use it for all loan amounts. |
| Relational database | Use file-backed H2 for a local demo. Use the course-mandated database if one is specified. |
