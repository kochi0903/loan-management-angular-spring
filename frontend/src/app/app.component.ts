import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { LoanApiService } from './loan-api.service';
import { Loan, Repayment, Role, User } from './models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly loanApi = inject(LoanApiService);

  user: User | null = null;
  loans: Loan[] = [];
  selectedLoan: Loan | null = null;
  repayments: Repayment[] = [];
  historyError = '';
  loadingHistory = false;
  registerMode = false;
  showCreate = false;
  busy = false;
  loadingLoans = false;
  loanPage = 0;
  totalLoanPages = 0;
  loanLoadError = '';
  message = '';
  name = '';
  email = '';
  password = '';
  role: Role = 'LENDER';
  borrowerEmail = '';
  principal: number | null = null;
  purpose = 'Personal loan';
  repaymentAmount: number | null = null;
  repaymentReference = '';

  ngOnInit() {
    const token = sessionStorage.getItem('token');
    if (token) {
      this.http.get<User>('/api/me', { headers: this.authHeaders() }).subscribe({
        next: user => { this.user = user; this.loadLoans(); },
        error: () => sessionStorage.removeItem('token')
      });
    }
  }

  private authHeaders() {
    return new HttpHeaders({ Authorization: `Bearer ${sessionStorage.getItem('token') ?? ''}` });
  }

  switchMode(register: boolean) { this.registerMode = register; this.message = ''; this.password = ''; }

  submit() {
    this.busy = true; this.message = '';
    if (this.registerMode) {
      this.http.post('/api/auth/register', { name: this.name, email: this.email, password: this.password, role: this.role }).subscribe({
        next: () => { this.busy = false; this.registerMode = false; this.password = ''; this.message = 'Account created. Sign in to continue.'; },
        error: (error: HttpErrorResponse) => { this.busy = false; this.message = error.status === 409 ? 'That email is already registered.' : 'Could not create your account. Check your details and try again.'; }
      });
    } else {
      this.http.post<{ token: string; user: User }>('/api/auth/login', { email: this.email, password: this.password }).subscribe({
        next: response => { sessionStorage.setItem('token', response.token); this.user = response.user; this.password = ''; this.busy = false; this.loadLoans(); },
        error: (error: HttpErrorResponse) => { this.busy = false; this.message = error.status === 401 ? 'Email or password is incorrect.' : 'Could not sign in. Try again.'; }
      });
    }
  }

  loadLoans(page = 0) {
    this.loadingLoans = true; this.loanLoadError = '';
    this.loanApi.list(page).subscribe({ next: result => { this.loans = result.content; this.loanPage = result.page; this.totalLoanPages = result.totalPages; this.loadingLoans = false; }, error: () => { this.loadingLoans = false; this.loanLoadError = 'Could not load your loans. Check your connection and try again.'; } });
  }

  createLoan() {
    if (!this.principal || this.principal <= 0) { this.message = 'Enter a positive principal amount.'; return; }
    this.busy = true; this.message = '';
    this.loanApi.create({ borrowerEmail: this.borrowerEmail, principal: this.principal, purpose: this.purpose }).subscribe({
      next: loan => { this.loadLoans(); this.openLoan(loan); this.showCreate = false; this.busy = false; this.borrowerEmail = ''; this.principal = null; this.purpose = 'Personal loan'; this.message = 'Loan created and shared with the borrower.'; },
      error: (error: HttpErrorResponse) => { this.busy = false; this.message = error.status === 404 ? 'No borrower account matches that email.' : error.status === 403 ? 'Only lenders can create loans.' : 'Could not create the loan. Check the details.'; }
    });
  }

  openLoan(loan: Loan) {
    this.selectedLoan = loan; this.repayments = []; this.historyError = ''; this.loadingHistory = true;
    this.loanApi.repayments(loan.id).subscribe({
      next: entries => { if (this.selectedLoan?.id === loan.id) { this.repayments = entries; this.loadingHistory = false; } },
      error: () => { if (this.selectedLoan?.id === loan.id) { this.historyError = 'Could not load repayment history.'; this.loadingHistory = false; } }
    });
  }

  refreshSelectedLoan() {
    if (this.selectedLoan) this.refreshLoan(this.selectedLoan.id);
  }

  get hasPending() { return this.repayments.some(entry => entry.status === 'PENDING'); }

  submitRepayment() {
    const loan = this.selectedLoan;
    if (!loan || !this.repaymentAmount || this.busy) return;
    this.busy = true; this.message = '';
    this.loanApi.submitRepayment(loan.id, this.repaymentAmount, this.repaymentReference).subscribe({
      next: () => { this.busy = false; this.repaymentAmount = null; this.repaymentReference = ''; this.message = 'Repayment submitted for review.'; this.refreshLoan(loan.id); },
      error: (error: HttpErrorResponse) => { this.busy = false; this.message = error.error?.error || 'Could not submit the repayment.'; }
    });
  }

  decideRepayment(entry: Repayment, decision: 'confirm' | 'reject') {
    const loan = this.selectedLoan;
    if (!loan || this.busy) return;
    this.busy = true; this.message = '';
    this.loanApi.decide(loan.id, entry.id, decision).subscribe({
      next: () => { this.busy = false; this.message = decision === 'confirm' ? 'Repayment confirmed.' : 'Repayment rejected.'; this.refreshLoan(loan.id); },
      error: (error: HttpErrorResponse) => { this.busy = false; this.message = error.error?.error || 'Could not update the repayment.'; this.refreshLoan(loan.id); }
    });
  }

  private refreshLoan(id: number) {
    this.loanApi.get(id).subscribe({ next: loan => { this.loans = this.loans.map(item => item.id === id ? loan : item); if (this.selectedLoan?.id === id) this.openLoan(loan); }, error: () => { this.message = 'Could not refresh the loan. Select it again.'; } });
  }

  signOut() { sessionStorage.removeItem('token'); this.user = null; this.loans = []; this.selectedLoan = null; this.loanPage = 0; this.totalLoanPages = 0; this.loanLoadError = ''; this.showCreate = false; this.password = ''; this.message = ''; }

  formatAmount(value: number) { return value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  counterpart(loan: Loan) { return this.user?.role === 'LENDER' ? loan.borrowerName : loan.lenderName; }
}
