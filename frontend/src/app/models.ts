export type Role = 'LENDER' | 'BORROWER';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Loan {
  id: number;
  lenderId: number;
  lenderName: string;
  borrowerId: number;
  borrowerName: string;
  principal: number;
  confirmedAmount: number;
  remainingBalance: number;
  purpose: string;
  status: 'ACTIVE' | 'PAID' | 'CANCELLED';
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
  amount: number;
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED';
  createdAt: string;
  confirmedAt: string | null;
  reference: string | null;
}
