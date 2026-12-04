import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Loan, LoanPage, Repayment } from './models';

@Injectable({ providedIn: 'root' })
export class LoanApiService {
  private readonly http = inject(HttpClient);

  private headers() {
    return new HttpHeaders({ Authorization: `Bearer ${sessionStorage.getItem('token') ?? ''}` });
  }

  list(page = 0) {
    return this.http.get<LoanPage>(`/api/loans?page=${page}&size=20&sort=createdAt`, { headers: this.headers() });
  }

  create(payload: { borrowerEmail: string; principal: number; purpose: string }) {
    return this.http.post<Loan>('/api/loans', payload, { headers: this.headers() });
  }

  get(id: number) {
    return this.http.get<Loan>(`/api/loans/${id}`, { headers: this.headers() });
  }

  repayments(id: number) {
    return this.http.get<Repayment[]>(`/api/loans/${id}/repayments`, { headers: this.headers() });
  }
  submitRepayment(id: number, amount: number, reference: string) {
    return this.http.post<Repayment>(`/api/loans/${id}/repayments`, { amount, reference }, { headers: this.headers() });
  }
  decide(id: number, repaymentId: number, decision: 'confirm' | 'reject') {
    return this.http.post<Repayment>(`/api/loans/${id}/repayments/${repaymentId}/${decision}`, {}, { headers: this.headers() });
  }
}
