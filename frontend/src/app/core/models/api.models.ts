export type Role = 'LENDER' | 'BORROWER';

export type LoanStatus = 'ACTIVE' | 'PAID';

export type RepaymentStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export type ListingType = 'BORROW_REQUEST' | 'LEND_OFFER';

export type ListingStatus = 'OPEN' | 'ACCEPTED' | 'CANCELLED';

export interface AppConfig {
  currencyCode: string;
  currencySymbol: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface AccountSummary {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Loan {
  id: number;
  lenderId: number;
  lenderName: string;
  borrowerId: number;
  borrowerName: string;
  principal: number;
  interestRate: number;
  totalPayable: number;
  confirmedAmount: number;
  remainingBalance: number;
  purpose: string;
  status: LoanStatus;
  createdAt: string;
}

export interface LoanPage {
  content: Loan[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface Repayment {
  id: number;
  loanId: number;
  amount: number;
  status: RepaymentStatus;
  createdAt: string;
  confirmedAt: string | null;
  reference: string | null;
}

export interface LoanListing {
  id: number;
  creatorId: number;
  creatorName: string;
  creatorRole: Role;
  type: ListingType;
  amount: number;
  interestRate: number;
  totalPayable: number;
  purpose: string;
  status: ListingStatus;
  createdLoanId: number | null;
  createdAt: string;
  mine: boolean;
}
