import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { LoanApiService } from '../../core/services/loan-api.service';
import { Loan, Repayment } from '../../core/models/api.models';
import { AppCurrencyPipe } from '../../shared/pipes/app-currency.pipe';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

const TWO_DECIMALS = /^\d+(\.\d{1,2})?$/;

@Component({
  selector: 'app-loan-detail',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, DecimalPipe, AppCurrencyPipe, StatusBadgeComponent],
  template: `
    <main class="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <a routerLink="/loans" class="text-sm font-semibold text-[#144D43] hover:underline">
          Back to loans
        </a>
      </div>

      @if (loading()) {
        <div class="bg-white border border-[#DCE6E2] rounded-xl p-12 flex justify-center">
          <span class="loading loading-spinner loading-md text-[#144D43]"></span>
        </div>
      } @else if (loadError()) {
        <div role="alert" class="alert bg-[#FCE8E6] text-[#9E2A2B] border border-[#F5C6C2] text-sm py-4">
          <span>{{ loadError() }}</span>
        </div>
      } @else {
        @if (loan(); as current) {
        <section class="bg-white border border-[#DCE6E2] rounded-xl p-6 sm:p-8 shadow-sm">
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <p class="text-sm text-[#5E7275]">
                {{ isLoanLender(current) ? 'Borrower' : 'Lender' }}:
                <strong class="text-[#172A2E]">{{ isLoanLender(current) ? current.borrowerName : current.lenderName }}</strong>
              </p>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-[#172A2E] tracking-tight mt-1">
                {{ current.purpose }}
              </h1>
              <p class="text-xs text-[#5E7275] mt-1">
                Created {{ current.createdAt | date:'medium' }}
              </p>
            </div>
            <app-status-badge [status]="current.status" />
          </div>

          <div class="grid sm:grid-cols-4 gap-6 border-t border-[#DCE6E2] mt-6 pt-6">
            <div>
              <span class="block text-xs font-medium text-[#5E7275]">Principal</span>
              <strong class="text-lg font-bold text-[#172A2E] tabular-nums mt-1 block">
                {{ current.principal | appCurrency }}
              </strong>
            </div>
            <div>
              <span class="block text-xs font-medium text-[#5E7275]">Interest ({{ current.interestRate | number:'1.2-2' }}%)</span>
              <strong class="text-lg font-bold text-[#172A2E] tabular-nums mt-1 block">
                {{ current.totalPayable | appCurrency }} total
              </strong>
            </div>
            <div>
              <span class="block text-xs font-medium text-[#5E7275]">Confirmed repaid</span>
              <strong class="text-lg font-bold text-[#172A2E] tabular-nums mt-1 block">
                {{ current.confirmedAmount | appCurrency }}
              </strong>
            </div>
            <div>
              <span class="block text-xs font-medium text-[#5E7275]">Remaining balance</span>
              <strong class="text-2xl sm:text-3xl font-extrabold text-[#144D43] tabular-nums mt-0.5 block">
                {{ current.remainingBalance | appCurrency }}
              </strong>
            </div>
          </div>
        </section>

        @if (actionError()) {
          <div role="alert" class="alert bg-[#FCE8E6] text-[#9E2A2B] border border-[#F5C6C2] text-sm py-3">
            <span>{{ actionError() }}</span>
          </div>
        }

        @if (isLoanBorrower(current) && current.status === 'ACTIVE') {
          <section class="bg-white border border-[#DCE6E2] rounded-xl p-6 shadow-sm">
            @if (pendingRepayment(); as pending) {
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 class="text-base font-bold text-[#172A2E]">Repayment pending review</h2>
                  <p class="text-sm text-[#5E7275] mt-0.5">
                    Your repayment of <strong class="text-[#172A2E] tabular-nums">{{ pending.amount | appCurrency }}</strong>
                    is awaiting lender confirmation. You can report another repayment once this one is decided.
                  </p>
                </div>
                <app-status-badge status="PENDING" />
              </div>
            } @else {
              <h2 class="text-lg font-bold text-[#172A2E] mb-1">Report a repayment</h2>
              <p class="text-sm text-[#5E7275] mb-4">
                Record a payment made outside the app. The balance updates after the lender confirms it.
              </p>

              <form [formGroup]="repaymentForm" (ngSubmit)="submitRepayment(current)" class="grid sm:grid-cols-12 gap-4 items-start">
                <label class="form-control sm:col-span-4">
                  <div class="label pt-0">
                    <span class="label-text font-semibold text-[#172A2E]">Amount</span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    [max]="current.remainingBalance"
                    formControlName="amount"
                    placeholder="250.00"
                    class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none tabular-nums" />
                  @if (repaymentForm.controls.amount.touched && repaymentForm.controls.amount.invalid) {
                    <div class="label pb-0">
                      <span class="label-text-alt text-[#9E2A2B]">
                        Positive amount up to {{ current.remainingBalance | appCurrency }} (max 2 decimals).
                      </span>
                    </div>
                  }
                </label>

                <label class="form-control sm:col-span-5">
                  <div class="label pt-0">
                    <span class="label-text font-semibold text-[#172A2E]">Reference (optional)</span>
                  </div>
                  <input
                    type="text"
                    formControlName="reference"
                    placeholder="Bank transfer #4821"
                    class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none" />
                </label>

                <div class="sm:col-span-3 sm:pt-7">
                  <button
                    type="submit"
                    [disabled]="submitting()"
                    class="btn w-full bg-[#144D43] hover:bg-[#0E3A32] text-white border-0 font-semibold">
                    @if (submitting()) {
                      <span class="loading loading-spinner loading-xs"></span>
                    }
                    Submit repayment
                  </button>
                </div>
              </form>
            }
          </section>
        }

        @if (isLoanLender(current) && pendingRepayment(); as pending) {
          <section class="bg-[#FDF8EE] border border-[#EED9B3] rounded-xl p-6 shadow-sm">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p class="text-xs font-semibold text-[#945812]">Action required</p>
                <h2 class="text-lg font-bold text-[#172A2E] mt-0.5">
                  Review pending repayment of <span class="tabular-nums">{{ pending.amount | appCurrency }}</span>
                </h2>
                <p class="text-sm text-[#5E7275] mt-1">
                  Submitted {{ pending.createdAt | date:'medium' }}
                  @if (pending.reference) {
                    <span> — Reference: <strong class="text-[#172A2E]">{{ pending.reference }}</strong></span>
                  }
                </p>
              </div>
              <div class="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  [disabled]="submitting()"
                  class="btn btn-sm bg-[#144D43] hover:bg-[#0E3A32] text-white border-0 font-semibold"
                  (click)="decideRepayment(current.id, pending.id, 'confirm')">
                  Confirm repayment
                </button>
                <button
                  type="button"
                  [disabled]="submitting()"
                  class="btn btn-sm btn-outline border-[#D9827E] text-[#9E2A2B] hover:bg-[#FCE8E6] hover:border-[#9E2A2B]"
                  (click)="decideRepayment(current.id, pending.id, 'reject')">
                  Reject
                </button>
              </div>
            </div>
          </section>
        }

        <section class="bg-white border border-[#DCE6E2] rounded-xl overflow-hidden shadow-sm">
          <div class="px-6 py-4 border-b border-[#DCE6E2] flex items-center justify-between">
            <h2 class="text-lg font-bold text-[#172A2E]">Repayment history</h2>
            <span class="text-sm text-[#5E7275]">{{ repayments().length }} entries</span>
          </div>

          @if (repayments().length === 0) {
            <div class="p-8 text-center text-sm text-[#5E7275]">
              No repayments have been recorded for this loan yet.
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr class="bg-[#F6F8F7] text-[#5E7275] border-b border-[#DCE6E2]">
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Decided</th>
                    <th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  @for (entry of repayments(); track entry.id) {
                    <tr class="border-b border-[#EEF3F1] last:border-b-0">
                      <td class="font-bold text-[#172A2E] tabular-nums">{{ entry.amount | appCurrency }}</td>
                      <td>
                        <app-status-badge [status]="entry.status" />
                      </td>
                      <td class="text-sm text-[#5E7275] whitespace-nowrap">{{ entry.createdAt | date:'medium' }}</td>
                      <td class="text-sm text-[#5E7275] whitespace-nowrap">
                        {{ entry.confirmedAt ? (entry.confirmedAt | date:'medium') : '—' }}
                      </td>
                      <td class="text-sm text-[#465E61]">{{ entry.reference || '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
        }
      }
    </main>
  `
})
export class LoanDetailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(LoanApiService);
  readonly auth = inject(AuthService);

  readonly loan = signal<Loan | null>(null);
  readonly repayments = signal<Repayment[]>([]);
  readonly pendingRepayment = computed(() => this.repayments().find((r) => r.status === 'PENDING') ?? null);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly actionError = signal<string | null>(null);

  readonly repaymentForm = this.fb.nonNullable.group({
    amount: ['', [Validators.required, Validators.min(0.01), Validators.pattern(TWO_DECIMALS)]],
    reference: ['', [Validators.maxLength(255)]]
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isFinite(id) || id <= 0) {
      this.loading.set(false);
      this.loadError.set('Invalid loan identifier.');
      return;
    }
    this.loadDetail(id);
  }

  isLoanLender(current: Loan): boolean {
    return current.lenderId === this.auth.user()?.id;
  }

  isLoanBorrower(current: Loan): boolean {
    return current.borrowerId === this.auth.user()?.id;
  }

  loadDetail(id: number): void {
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({
      loan: this.api.get(id),
      repayments: this.api.repayments(id)
    }).subscribe({
      next: ({ loan, repayments }) => {
        this.loan.set(loan);
        this.repayments.set(repayments);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        if (err.status === 404) {
          this.loan.set(null);
          return;
        }
        this.loadError.set(
          err.status === 403
            ? 'You do not have access to this loan.'
            : (err.error?.error ?? 'Unable to load loan details.')
        );
      }
    });
  }

  submitRepayment(current: Loan): void {
    if (this.repaymentForm.invalid) {
      this.repaymentForm.markAllAsTouched();
      return;
    }
    const rawAmount = Number(this.repaymentForm.controls.amount.value);
    if (rawAmount > current.remainingBalance) {
      this.actionError.set('Repayment amount cannot exceed the remaining balance.');
      return;
    }

    this.submitting.set(true);
    this.actionError.set(null);

    this.api
      .submitRepayment(current.id, rawAmount, this.repaymentForm.controls.reference.value)
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.repaymentForm.reset();
          this.loadDetail(current.id);
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          this.actionError.set(err.error?.error ?? 'Could not submit repayment.');
        }
      });
  }

  decideRepayment(loanId: number, repaymentId: number, decision: 'confirm' | 'reject'): void {
    this.submitting.set(true);
    this.actionError.set(null);
    this.api.decide(loanId, repaymentId, decision).subscribe({
      next: () => {
        this.submitting.set(false);
        this.loadDetail(loanId);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        this.actionError.set(err.error?.error ?? 'Could not record repayment decision.');
      }
    });
  }
}
