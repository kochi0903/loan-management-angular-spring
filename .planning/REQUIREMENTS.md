# Requirements for Loan Management System

**Defined:** 2026-12-02  
**Source:** [PRD.md](../PRD.md)  
**Core Value:** Both parties see the same balance, which changes only when the lender confirms a repayment.

## v1 Requirements

### Account Access

- [ ] **AUTH-01**: A user can register with a name, a case-insensitively unique email, a password, and one selectable role. The backend stores a password hash. (FR-01)
- [ ] **AUTH-02**: Either role can sign in and access their workspace with a signed, expiring JWT. Protected requests without a valid JWT return HTTP 401. (FR-02)

### Loans

- [ ] **LOAN-01**: A lender can create an active loan using a registered borrower's email and a positive principal with no more than two decimal places. Invalid borrower accounts and amounts create no loan. (FR-03)
- [ ] **LOAN-02**: The originating lender and assigned borrower can see their own persisted loans and loan details, including the counterpart's name, principal, confirmed total, remaining balance, status, and repayment history. Repayment entries show amount, status, submission time, and any reference. (FR-04)
- [ ] **LOAN-03**: The API enforces lender-only loan creation and restricts loan reads to the originating lender and assigned borrower. An unrelated account cannot retrieve loan data by ID. (FR-02)

### Repayments

- [ ] **PAY-01**: Only the assigned borrower can submit a positive repayment with up to two decimal places and an optional reference for an Active loan. The amount cannot exceed the remaining balance. The app permits one Pending record per loan. (FR-02, FR-05)
- [ ] **PAY-02**: Only the originating lender can confirm or reject a Pending repayment. The system stores the decision and its timestamp. A repeated or simultaneous decision cannot apply credit twice. (FR-02, FR-06)
- [ ] **PAY-03**: Pending and rejected records leave the balance unchanged. Confirmed amounts reduce the balance exactly once. A zero balance marks the loan Repaid and prevents further repayment submissions. Both parties retain access to the repayment history. (FR-04, FR-07)

### Demo Verification

- [ ] **DEMO-01**: Two separate lender-borrower pairs can complete the Angular browser workflow from registration through payoff. Spring Boot API checks cover invalid JWTs, wrong roles, unrelated accounts, and repeated decisions. The Angular build and backend checks pass. (PRD UI requirements and success metrics)

## v2 Requirements

- **LOAN-04**: Optionally filter the loan list by Active or Repaid after the P0 requirements pass. (FR-08)

## Out of Scope

| Feature | Reason |
| --- | --- |
| Admin panel, admin role, lender verification, and role changes | The college demo uses two self-selected roles. |
| Loan applications, underwriting, credit checks, and document uploads | A lender creates a loan for an existing borrower. |
| Real disbursements, payment processing, and bank integrations | The app records simulated activity and repayments made outside it. |
| Interest, fees, schedules, refunds, overpayments, and repayment reversals | The demo tracks principal and a simple repayment history. |
| Loan editing or deletion, notifications, password resets, and refresh tokens | The demo focuses on account access, loan creation, and repayment review. |

## Traceability

| Requirement | Phase | Status |
| --- | --- | --- |
| AUTH-01 | Phase 1 | Pending |
| AUTH-02 | Phase 1 | Pending |
| LOAN-01 | Phase 2 | Pending |
| LOAN-02 | Phase 2 | Pending |
| LOAN-03 | Phase 2 | Pending |
| PAY-01 | Phase 3 | Pending |
| PAY-02 | Phase 3 | Pending |
| PAY-03 | Phase 3 | Pending |
| DEMO-01 | Phase 4 | Pending |

**Coverage**

- v1 requirements: 9
- Mapped to phases: 9
- Unmapped: 0

---
*Requirements defined 2026-12-02.*
