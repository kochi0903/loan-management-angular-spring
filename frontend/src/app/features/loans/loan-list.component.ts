import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { LoanApiService } from '../../core/services/loan-api.service';
import { AccountSummary, ListingType, Loan, LoanListing, LoanPage, LoanStatus } from '../../core/models/api.models';
import { AppCurrencyPipe } from '../../shared/pipes/app-currency.pipe';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

const TWO_DECIMALS = /^\d+(\.\d{1,2})?$/;

@Component({
  selector: 'app-loan-list',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, DecimalPipe, AppCurrencyPipe, StatusBadgeComponent],
  template: `
    <main class="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <section class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p class="text-sm font-semibold text-[#144D43]">
              {{ auth.isLender() ? 'Lender workspace' : 'Borrower workspace' }}
            </p>
            <h1 class="text-3xl font-extrabold text-[#172A2E] tracking-tight mt-1">Loans</h1>
            <p class="text-sm text-[#5E7275] mt-1">
              {{ auth.isLender()
                ? 'Create loans for registered borrowers and review submitted repayments.'
                : 'Track your assigned loans, report repayments, and follow lender decisions.' }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              class="btn btn-outline border-[#C9D8D3] text-[#144D43] hover:bg-[#E5EFEA] hover:border-[#144D43] font-semibold"
              (click)="toggleListingForm()">
              {{ showListingForm() ? 'Close post' : (auth.isLender() ? 'Request money' : 'Offer money to lend') }}
            </button>
            @if (auth.isLender()) {
              <button
                type="button"
                class="btn bg-[#144D43] hover:bg-[#0E3A32] text-white border-0 font-semibold"
                (click)="toggleCreateForm()">
                {{ showCreateForm() ? 'Cancel' : 'New loan' }}
              </button>
            }
          </div>
        </div>

        @if (errorMessage()) {
          <div role="alert" class="alert bg-[#FCE8E6] text-[#9E2A2B] border border-[#F5C6C2] text-sm py-3">
            <span>{{ errorMessage() }}</span>
          </div>
        }

        @if (showCreateForm() && auth.isLender()) {
          <section class="bg-white border border-[#CFE0D8] rounded-xl p-6 shadow-sm">
            <h2 class="text-lg font-bold text-[#172A2E] mb-1">Create a new loan</h2>
            <p class="text-sm text-[#5E7275] mb-5">
              Search a registered borrower by name or email, or enter their email directly.
            </p>

            @if (createError()) {
              <div role="alert" class="alert bg-[#FCE8E6] text-[#9E2A2B] border border-[#F5C6C2] text-sm mb-4 py-2.5">
                <span>{{ createError() }}</span>
              </div>
            }

            <form [formGroup]="createForm" (ngSubmit)="createLoan()" class="grid md:grid-cols-12 gap-4 items-start">
              <div class="form-control md:col-span-4 relative">
                <div class="label pt-0">
                  <span class="label-text font-semibold text-[#172A2E]">Borrower (search or email)</span>
                </div>
                <input
                  type="text"
                  formControlName="borrowerEmail"
                  placeholder="Search name or borrower@example.com"
                  autocomplete="off"
                  (focus)="onBorrowerQueryFocus()"
                  (input)="onBorrowerQueryInput()"
                  class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none" />
                @if (showBorrowerResults() && borrowerResults().length > 0) {
                  <ul
                    role="listbox"
                    aria-label="Matching borrowers"
                    class="absolute left-0 right-0 top-[4.5rem] z-20 bg-white border border-[#C9D8D3] rounded-lg shadow-lg max-h-56 overflow-y-auto divide-y divide-[#EEF3F1]">
                    @for (b of borrowerResults(); track b.id) {
                      <li>
                        <button
                          type="button"
                          class="w-full text-left px-3.5 py-2.5 hover:bg-[#F0F7F4] transition-colors flex flex-col"
                          (click)="selectBorrower(b)">
                          <span class="text-sm font-semibold text-[#172A2E]">{{ b.name }}</span>
                          <span class="text-xs text-[#5E7275]">{{ b.email }}</span>
                        </button>
                      </li>
                    }
                  </ul>
                }
                @if (createForm.controls.borrowerEmail.touched && createForm.controls.borrowerEmail.invalid) {
                  <div class="label pb-0">
                    <span class="label-text-alt text-[#9E2A2B]">Valid borrower email is required.</span>
                  </div>
                }
              </div>

              <label class="form-control md:col-span-2">
                <div class="label pt-0">
                  <span class="label-text font-semibold text-[#172A2E]">Principal</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  formControlName="principal"
                  placeholder="1000.00"
                  class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none tabular-nums" />
                @if (createForm.controls.principal.touched && createForm.controls.principal.invalid) {
                  <div class="label pb-0">
                    <span class="label-text-alt text-[#9E2A2B]">Positive, max 2 decimals.</span>
                  </div>
                }
              </label>

              <label class="form-control md:col-span-2">
                <div class="label pt-0">
                  <span class="label-text font-semibold text-[#172A2E]">Interest (%)</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  formControlName="interestRate"
                  placeholder="0.00"
                  class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none tabular-nums" />
              </label>

              <label class="form-control md:col-span-2">
                <div class="label pt-0">
                  <span class="label-text font-semibold text-[#172A2E]">Purpose</span>
                </div>
                <input
                  type="text"
                  formControlName="purpose"
                  placeholder="Equipment"
                  class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none" />
                @if (createForm.controls.purpose.touched && createForm.controls.purpose.invalid) {
                  <div class="label pb-0">
                    <span class="label-text-alt text-[#9E2A2B]">Required.</span>
                  </div>
                }
              </label>

              <div class="md:col-span-2 md:pt-7">
                <button
                  type="submit"
                  [disabled]="creating()"
                  class="btn w-full bg-[#144D43] hover:bg-[#0E3A32] text-white border-0 font-semibold">
                  @if (creating()) {
                    <span class="loading loading-spinner loading-xs"></span>
                  }
                  Create loan
                </button>
              </div>
            </form>
          </section>
        }

        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE6E2] pb-3">
          <div role="tablist" aria-label="Filter loans by status" class="tabs tabs-boxed bg-[#EBF1EE] p-1">
            <button
              type="button"
              role="tab"
              class="tab text-sm font-semibold"
              [class.bg-white]="statusFilter() === null"
              [class.text-[#144D43]]="statusFilter() === null"
              [class.shadow-sm]="statusFilter() === null"
              (click)="setStatusFilter(null)">
              All
            </button>
            <button
              type="button"
              role="tab"
              class="tab text-sm font-semibold"
              [class.bg-white]="statusFilter() === 'ACTIVE'"
              [class.text-[#144D43]]="statusFilter() === 'ACTIVE'"
              [class.shadow-sm]="statusFilter() === 'ACTIVE'"
              (click)="setStatusFilter('ACTIVE')">
              Active
            </button>
            <button
              type="button"
              role="tab"
              class="tab text-sm font-semibold"
              [class.bg-white]="statusFilter() === 'PAID'"
              [class.text-[#144D43]]="statusFilter() === 'PAID'"
              [class.shadow-sm]="statusFilter() === 'PAID'"
              (click)="setStatusFilter('PAID')">
              Repaid
            </button>
          </div>

          <p class="text-sm text-[#5E7275]">
            {{ totalElements() }} {{ totalElements() === 1 ? 'loan' : 'loans' }}
          </p>
        </div>

        @if (loading()) {
          <div class="bg-white border border-[#DCE6E2] rounded-xl p-12 flex justify-center">
            <span class="loading loading-spinner loading-md text-[#144D43]"></span>
          </div>
        } @else if (loans().length === 0) {
          <div class="bg-white border border-[#DCE6E2] rounded-xl p-12 text-center">
            <h2 class="text-lg font-bold text-[#172A2E]">No loans found</h2>
            <p class="text-sm text-[#5E7275] mt-1 max-w-md mx-auto">
              @if (statusFilter() !== null) {
                No loans match the selected status filter. Clear the filter to view all loans.
              } @else if (auth.isLender()) {
                Create your first loan by searching a registered borrower or accept an open marketplace offer below.
              } @else {
                Loans created for your account or accepted from the marketplace will appear here.
              }
            </p>
            @if (statusFilter() !== null) {
              <button
                type="button"
                class="btn btn-sm btn-outline border-[#DCE6E2] mt-4"
                (click)="setStatusFilter(null)">
                Show all loans
              </button>
            }
          </div>
        } @else {
          <div class="bg-white border border-[#DCE6E2] rounded-xl overflow-hidden shadow-sm">
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr class="bg-[#F6F8F7] text-[#5E7275] border-b border-[#DCE6E2]">
                    <th>Counterpart</th>
                    <th>Purpose</th>
                    <th>Status</th>
                    <th class="text-right">Principal</th>
                    <th class="text-right">Interest</th>
                    <th class="text-right">Remaining balance</th>
                    <th>Created</th>
                    <th class="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (loan of loans(); track loan.id) {
                    <tr class="hover:bg-[#F9FBFA] border-b border-[#EEF3F1] last:border-b-0">
                      <td class="font-semibold text-[#172A2E]">
                        {{ loan.lenderId === auth.user()?.id ? loan.borrowerName : loan.lenderName }}
                        <span class="block text-xs font-normal text-[#5E7275]">
                          {{ loan.lenderId === auth.user()?.id ? 'Borrower' : 'Lender' }}
                        </span>
                      </td>
                      <td class="text-[#465E61] max-w-[220px] truncate">{{ loan.purpose }}</td>
                      <td>
                        <app-status-badge [status]="loan.status" />
                      </td>
                      <td class="text-right tabular-nums text-[#5E7275]">{{ loan.principal | appCurrency }}</td>
                      <td class="text-right tabular-nums text-[#5E7275]">{{ loan.interestRate | number:'1.2-2' }}%</td>
                      <td class="text-right tabular-nums font-bold text-[#144D43]">{{ loan.remainingBalance | appCurrency }}</td>
                      <td class="text-sm text-[#5E7275] whitespace-nowrap">{{ loan.createdAt | date:'mediumDate' }}</td>
                      <td class="text-right">
                        <a
                          [routerLink]="['/loans', loan.id]"
                          class="btn btn-xs btn-outline border-[#DCE6E2] text-[#144D43] hover:bg-[#144D43] hover:text-white hover:border-[#144D43]">
                          View details
                        </a>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          @if (totalPages() > 1) {
            <div class="flex items-center justify-between pt-2">
              <button
                type="button"
                class="btn btn-sm btn-outline border-[#DCE6E2]"
                [disabled]="page() === 0"
                (click)="goToPage(page() - 1)">
                Previous
              </button>
              <span class="text-sm text-[#5E7275]">Page {{ page() + 1 }} of {{ totalPages() }}</span>
              <button
                type="button"
                class="btn btn-sm btn-outline border-[#DCE6E2]"
                [disabled]="page() + 1 >= totalPages()"
                (click)="goToPage(page() + 1)">
                Next
              </button>
            </div>
          }
        }
      </section>

      <section class="space-y-5 border-t border-[#DCE6E2] pt-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p class="text-sm font-semibold text-[#144D43]">Peer marketplace</p>
            <h2 class="text-2xl font-extrabold text-[#172A2E] tracking-tight mt-0.5">
              Open requests &amp; lending offers
            </h2>
            <p class="text-sm text-[#5E7275] mt-1">
              Lenders and borrowers can post funding requests or interest-bearing lending offers for the other side to accept.
            </p>
          </div>

          <div role="tablist" aria-label="Filter marketplace listings" class="tabs tabs-boxed bg-[#EBF1EE] p-1">
            <button
              type="button"
              role="tab"
              class="tab text-xs sm:text-sm font-semibold"
              [class.bg-white]="listingFilter() === null"
              [class.text-[#144D43]]="listingFilter() === null"
              [class.shadow-sm]="listingFilter() === null"
              (click)="setListingFilter(null)">
              All open
            </button>
            <button
              type="button"
              role="tab"
              class="tab text-xs sm:text-sm font-semibold"
              [class.bg-white]="listingFilter() === 'BORROW_REQUEST'"
              [class.text-[#144D43]]="listingFilter() === 'BORROW_REQUEST'"
              [class.shadow-sm]="listingFilter() === 'BORROW_REQUEST'"
              (click)="setListingFilter('BORROW_REQUEST')">
              Borrow requests
            </button>
            <button
              type="button"
              role="tab"
              class="tab text-xs sm:text-sm font-semibold"
              [class.bg-white]="listingFilter() === 'LEND_OFFER'"
              [class.text-[#144D43]]="listingFilter() === 'LEND_OFFER'"
              [class.shadow-sm]="listingFilter() === 'LEND_OFFER'"
              (click)="setListingFilter('LEND_OFFER')">
              Lend offers
            </button>
          </div>
        </div>

        @if (showListingForm()) {
          <section class="bg-white border border-[#CFE0D8] rounded-xl p-6 shadow-sm">
            <h3 class="text-lg font-bold text-[#172A2E] mb-1">Post to the marketplace</h3>
            <p class="text-sm text-[#5E7275] mb-4">
              Choose whether you want to borrow funds or offer your own funds to lend with interest.
            </p>

            @if (listingError()) {
              <div role="alert" class="alert bg-[#FCE8E6] text-[#9E2A2B] border border-[#F5C6C2] text-sm mb-4 py-2.5">
                <span>{{ listingError() }}</span>
              </div>
            }

            <form [formGroup]="listingForm" (ngSubmit)="createListing()" class="grid md:grid-cols-12 gap-4 items-start">
              <label class="form-control md:col-span-3">
                <div class="label pt-0">
                  <span class="label-text font-semibold text-[#172A2E]">Listing type</span>
                </div>
                <select
                  formControlName="type"
                  class="select select-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none">
                  <option value="BORROW_REQUEST">I want to borrow money</option>
                  <option value="LEND_OFFER">I have money to lend</option>
                </select>
              </label>

              <label class="form-control md:col-span-2">
                <div class="label pt-0">
                  <span class="label-text font-semibold text-[#172A2E]">Amount</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  formControlName="amount"
                  placeholder="500.00"
                  class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none tabular-nums" />
              </label>

              <label class="form-control md:col-span-2">
                <div class="label pt-0">
                  <span class="label-text font-semibold text-[#172A2E]">Interest (%)</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  formControlName="interestRate"
                  placeholder="5.00"
                  class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none tabular-nums" />
              </label>

              <label class="form-control md:col-span-3">
                <div class="label pt-0">
                  <span class="label-text font-semibold text-[#172A2E]">Purpose / terms</span>
                </div>
                <input
                  type="text"
                  formControlName="purpose"
                  placeholder="30-day bridge or working capital"
                  class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none" />
              </label>

              <div class="md:col-span-2 md:pt-7">
                <button
                  type="submit"
                  [disabled]="postingListing()"
                  class="btn w-full bg-[#144D43] hover:bg-[#0E3A32] text-white border-0 font-semibold">
                  @if (postingListing()) {
                    <span class="loading loading-spinner loading-xs"></span>
                  }
                  Publish post
                </button>
              </div>
            </form>
          </section>
        }

        @if (listingActionError()) {
          <div role="alert" class="alert bg-[#FCE8E6] text-[#9E2A2B] border border-[#F5C6C2] text-sm py-3">
            <span>{{ listingActionError() }}</span>
          </div>
        }

        @if (listingsLoading()) {
          <div class="bg-white border border-[#DCE6E2] rounded-xl p-8 flex justify-center">
            <span class="loading loading-spinner loading-md text-[#144D43]"></span>
          </div>
        } @else if (listings().length === 0) {
          <div class="bg-white border border-[#DCE6E2] rounded-xl p-8 text-center text-sm text-[#5E7275]">
            No open requests or lending offers right now. Post one to let the other side respond.
          </div>
        } @else {
          <div class="grid md:grid-cols-2 gap-4">
            @for (item of listings(); track item.id) {
              <article class="bg-white border border-[#DCE6E2] rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4">
                <div class="space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <span
                      class="badge badge-sm font-semibold border-0 px-2.5 py-2.5"
                      [class.bg-[#FDF0DC]]="item.type === 'BORROW_REQUEST'"
                      [class.text-[#945812]]="item.type === 'BORROW_REQUEST'"
                      [class.bg-[#E1F3EA]]="item.type === 'LEND_OFFER'"
                      [class.text-[#144D43]]="item.type === 'LEND_OFFER'">
                      {{ item.type === 'BORROW_REQUEST' ? 'Borrow request' : 'Lend offer' }}
                    </span>
                    <span class="text-xs text-[#5E7275]">
                      Posted by <strong class="text-[#172A2E]">{{ item.creatorName }}</strong>
                      ({{ item.creatorRole === 'LENDER' ? 'Lender' : 'Borrower' }})
                    </span>
                  </div>

                  <div>
                    <h3 class="font-bold text-[#172A2E]">{{ item.purpose }}</h3>
                    <div class="grid grid-cols-3 gap-3 mt-3 text-sm bg-[#F6F8F7] rounded-lg p-3">
                      <div>
                        <span class="block text-xs text-[#5E7275]">Principal</span>
                        <strong class="text-[#172A2E] tabular-nums">{{ item.amount | appCurrency }}</strong>
                      </div>
                      <div>
                        <span class="block text-xs text-[#5E7275]">Interest</span>
                        <strong class="text-[#172A2E] tabular-nums">{{ item.interestRate | number:'1.2-2' }}%</strong>
                      </div>
                      <div>
                        <span class="block text-xs text-[#5E7275]">Total payable</span>
                        <strong class="text-[#144D43] tabular-nums">{{ item.totalPayable | appCurrency }}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-3 border-t border-[#EEF3F1] pt-3">
                  <span class="text-xs text-[#5E7275]">{{ item.createdAt | date:'medium' }}</span>
                  @if (item.mine) {
                    <button
                      type="button"
                      [disabled]="actingListingId() === item.id"
                      class="btn btn-xs btn-outline border-[#D9827E] text-[#9E2A2B] hover:bg-[#FCE8E6] hover:border-[#9E2A2B]"
                      (click)="cancelListing(item.id)">
                      Cancel post
                    </button>
                  } @else {
                    <button
                      type="button"
                      [disabled]="actingListingId() === item.id"
                      class="btn btn-sm bg-[#144D43] hover:bg-[#0E3A32] text-white border-0 font-semibold"
                      (click)="acceptListing(item.id)">
                      {{ item.type === 'BORROW_REQUEST' ? 'Fund request' : 'Accept offer' }}
                    </button>
                  }
                </div>
              </article>
            }
          </div>
        }
      </section>
    </main>
  `
})
export class LoanListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(LoanApiService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  private readonly loanPage = signal<LoanPage | null>(null);
  readonly loans = computed<Loan[]>(() => this.loanPage()?.content ?? []);
  readonly totalElements = computed(() => this.loanPage()?.totalElements ?? 0);
  readonly totalPages = computed(() => this.loanPage()?.totalPages ?? 0);

  readonly page = signal(0);
  readonly statusFilter = signal<LoanStatus | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly showCreateForm = signal(false);
  readonly creating = signal(false);
  readonly createError = signal<string | null>(null);

  readonly borrowerResults = signal<AccountSummary[]>([]);
  readonly showBorrowerResults = signal(false);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly listings = signal<LoanListing[]>([]);
  readonly listingsLoading = signal(true);
  readonly listingFilter = signal<ListingType | null>(null);
  readonly showListingForm = signal(false);
  readonly postingListing = signal(false);
  readonly listingError = signal<string | null>(null);
  readonly listingActionError = signal<string | null>(null);
  readonly actingListingId = signal<number | null>(null);

  readonly createForm = this.fb.nonNullable.group({
    borrowerEmail: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    principal: ['', [Validators.required, Validators.min(0.01), Validators.pattern(TWO_DECIMALS)]],
    interestRate: ['0.00', [Validators.required, Validators.min(0), Validators.max(100), Validators.pattern(TWO_DECIMALS)]],
    purpose: ['', [Validators.required, Validators.maxLength(500)]]
  });

  readonly listingForm = this.fb.nonNullable.group({
    type: [(this.auth.isLender() ? 'BORROW_REQUEST' : 'LEND_OFFER') as ListingType, [Validators.required]],
    amount: ['', [Validators.required, Validators.min(0.01), Validators.pattern(TWO_DECIMALS)]],
    interestRate: ['5.00', [Validators.required, Validators.min(0), Validators.max(100), Validators.pattern(TWO_DECIMALS)]],
    purpose: ['', [Validators.required, Validators.maxLength(500)]]
  });

  ngOnInit(): void {
    this.loadLoans();
    this.loadListings();
  }

  toggleCreateForm(): void {
    this.showCreateForm.update((v) => !v);
    this.createError.set(null);
    this.showBorrowerResults.set(false);
  }

  toggleListingForm(): void {
    this.showListingForm.update((v) => !v);
    this.listingError.set(null);
  }

  onBorrowerQueryFocus(): void {
    if (this.auth.isLender()) {
      this.fetchBorrowers(this.createForm.controls.borrowerEmail.value);
    }
  }

  onBorrowerQueryInput(): void {
    if (!this.auth.isLender()) return;
    if (this.searchTimer) clearTimeout(this.searchTimer);
    const q = this.createForm.controls.borrowerEmail.value;
    this.searchTimer = setTimeout(() => this.fetchBorrowers(q), 200);
  }

  private fetchBorrowers(query: string): void {
    this.api.searchBorrowers(query).subscribe({
      next: (results) => {
        this.borrowerResults.set(results);
        this.showBorrowerResults.set(results.length > 0);
      },
      error: () => {
        this.borrowerResults.set([]);
        this.showBorrowerResults.set(false);
      }
    });
  }

  selectBorrower(borrower: AccountSummary): void {
    this.createForm.controls.borrowerEmail.setValue(borrower.email);
    this.showBorrowerResults.set(false);
  }

  setStatusFilter(status: LoanStatus | null): void {
    this.statusFilter.set(status);
    this.page.set(0);
    this.loadLoans();
  }

  goToPage(nextPage: number): void {
    this.page.set(nextPage);
    this.loadLoans();
  }

  loadLoans(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.api.list(this.page(), 12, this.statusFilter()).subscribe({
      next: (result) => {
        this.loanPage.set(result);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        if (err.status === 404) {
          this.loanPage.set({ content: [], page: 0, size: 12, totalElements: 0, totalPages: 0 });
          return;
        }
        this.errorMessage.set(err.error?.error ?? 'Unable to load loans.');
      }
    });
  }

  createLoan(): void {
    this.showBorrowerResults.set(false);
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }
    this.creating.set(true);
    this.createError.set(null);

    const { borrowerEmail, principal, interestRate, purpose } = this.createForm.getRawValue();
    this.api
      .create({
        borrowerEmail: borrowerEmail.trim(),
        principal: Number(principal),
        interestRate: Number(interestRate || 0),
        purpose: purpose.trim()
      })
      .subscribe({
        next: (created) => {
          this.creating.set(false);
          this.createForm.reset({ borrowerEmail: '', principal: '', interestRate: '0.00', purpose: '' });
          this.showCreateForm.set(false);
          void this.router.navigate(['/loans', created.id]);
        },
        error: (err: HttpErrorResponse) => {
          this.creating.set(false);
          this.createError.set(err.error?.error ?? 'Could not create loan.');
        }
      });
  }

  setListingFilter(type: ListingType | null): void {
    this.listingFilter.set(type);
    this.loadListings();
  }

  loadListings(): void {
    this.listingsLoading.set(true);
    this.listingActionError.set(null);
    this.api.listListings(0, 20, this.listingFilter()).subscribe({
      next: (page) => {
        this.listings.set(page.content);
        this.listingsLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.listingsLoading.set(false);
        if (err.status === 404) {
          this.listings.set([]);
          return;
        }
        this.listingActionError.set(err.error?.error ?? 'Unable to load marketplace listings.');
      }
    });
  }

  createListing(): void {
    if (this.listingForm.invalid) {
      this.listingForm.markAllAsTouched();
      return;
    }
    this.postingListing.set(true);
    this.listingError.set(null);

    const { type, amount, interestRate, purpose } = this.listingForm.getRawValue();
    this.api
      .createListing({
        type,
        amount: Number(amount),
        interestRate: Number(interestRate || 0),
        purpose: purpose.trim()
      })
      .subscribe({
        next: () => {
          this.postingListing.set(false);
          this.listingForm.reset({
            type: this.auth.isLender() ? 'BORROW_REQUEST' : 'LEND_OFFER',
            amount: '',
            interestRate: '5.00',
            purpose: ''
          });
          this.showListingForm.set(false);
          this.loadListings();
        },
        error: (err: HttpErrorResponse) => {
          this.postingListing.set(false);
          this.listingError.set(err.error?.error ?? 'Could not publish marketplace post.');
        }
      });
  }

  acceptListing(id: number): void {
    this.actingListingId.set(id);
    this.listingActionError.set(null);
    this.api.acceptListing(id).subscribe({
      next: (loan) => {
        this.actingListingId.set(null);
        void this.router.navigate(['/loans', loan.id]);
      },
      error: (err: HttpErrorResponse) => {
        this.actingListingId.set(null);
        this.listingActionError.set(err.error?.error ?? 'Could not accept listing.');
        this.loadListings();
      }
    });
  }

  cancelListing(id: number): void {
    this.actingListingId.set(id);
    this.listingActionError.set(null);
    this.api.cancelListing(id).subscribe({
      next: () => {
        this.actingListingId.set(null);
        this.loadListings();
      },
      error: (err: HttpErrorResponse) => {
        this.actingListingId.set(null);
        this.listingActionError.set(err.error?.error ?? 'Could not cancel listing.');
      }
    });
  }
}
