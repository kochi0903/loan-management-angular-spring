import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AccountSummary,
  ListingType,
  Loan,
  LoanListing,
  LoanPage,
  LoanStatus,
  Repayment
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class LoanApiService {
  private readonly http = inject(HttpClient);

  list(page = 0, size = 12, status?: LoanStatus | null): Observable<LoanPage> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString())
      .set('sort', 'createdAt');
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<LoanPage>('/api/loans', { params });
  }

  create(payload: { borrowerEmail: string; principal: number; purpose: string; interestRate?: number }): Observable<Loan> {
    return this.http.post<Loan>('/api/loans', payload);
  }

  get(id: number): Observable<Loan> {
    return this.http.get<Loan>(`/api/loans/${id}`);
  }

  repayments(id: number): Observable<Repayment[]> {
    return this.http.get<Repayment[]>(`/api/loans/${id}/repayments`);
  }

  submitRepayment(id: number, amount: number, reference?: string | null): Observable<Repayment> {
    return this.http.post<Repayment>(`/api/loans/${id}/repayments`, {
      amount,
      reference: reference?.trim() || null
    });
  }

  decide(id: number, repaymentId: number, decision: 'confirm' | 'reject'): Observable<Repayment> {
    return this.http.post<Repayment>(`/api/loans/${id}/repayments/${repaymentId}/${decision}`, {});
  }

  searchBorrowers(query: string): Observable<AccountSummary[]> {
    const params = new HttpParams().set('q', query.trim());
    return this.http.get<AccountSummary[]>('/api/accounts/borrowers', { params });
  }

  listListings(page = 0, size = 20, type?: ListingType | null): Observable<LoanPage & { content: LoanListing[] }> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (type) {
      params = params.set('type', type);
    }
    return this.http.get<LoanPage & { content: LoanListing[] }>('/api/listings', { params });
  }

  createListing(payload: {
    type: ListingType;
    amount: number;
    interestRate: number;
    purpose: string;
  }): Observable<LoanListing> {
    return this.http.post<LoanListing>('/api/listings', payload);
  }

  acceptListing(id: number): Observable<Loan> {
    return this.http.post<Loan>(`/api/listings/${id}/accept`, {});
  }

  cancelListing(id: number): Observable<LoanListing> {
    return this.http.post<LoanListing>(`/api/listings/${id}/cancel`, {});
  }
}
