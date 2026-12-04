import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { AppCurrencyPipe } from '../../shared/pipes/app-currency.pipe';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AppCurrencyPipe],
  template: `
    <div class="min-h-[calc(100vh-4rem)] grid lg:grid-cols-2">
      <section class="bg-[#E5EFEA] px-6 py-12 sm:px-12 lg:px-16 flex flex-col justify-between gap-10">
        <div class="max-w-md">
          <p class="text-sm font-semibold text-[#144D43] mb-3">Bilateral loan tracking</p>
          <h1 class="text-3xl sm:text-5xl font-extrabold text-[#172A2E] tracking-tight leading-[1.12] mb-5">
            One shared balance for lender and borrower.
          </h1>
          <p class="text-[#465E61] text-base leading-relaxed">
            Lenders create loans and verify repayments. Borrowers report payments made outside the app. Both see the exact same balance after every decision.
          </p>
        </div>

        <div class="max-w-md w-full bg-white border border-[#CFE0D8] rounded-xl p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <span class="font-bold text-[#172A2E]">Equipment Bridge Loan</span>
            <span class="badge badge-sm border-0 bg-[#E1F3EA] text-[#144D43] font-semibold">Active</span>
          </div>
          <div class="space-y-2.5 text-sm">
            <div class="flex justify-between text-[#5E7275]">
              <span>Original principal</span>
              <strong class="text-[#172A2E] tabular-nums">{{ 1000 | appCurrency }}</strong>
            </div>
            <div class="flex justify-between text-[#5E7275]">
              <span>Confirmed repayments</span>
              <strong class="text-[#172A2E] tabular-nums">{{ 250 | appCurrency }}</strong>
            </div>
          </div>
          <div class="border-t border-[#DCE6E2] mt-4 pt-4 flex items-baseline justify-between">
            <span class="text-sm text-[#5E7275]">Remaining balance</span>
            <strong class="text-2xl font-extrabold text-[#144D43] tabular-nums">{{ 750 | appCurrency }}</strong>
          </div>
        </div>

        <p class="text-xs text-[#4E6B66]">
          Only repayments confirmed by the originating lender reduce the balance.
        </p>
      </section>

      <section class="bg-white px-6 py-12 sm:px-12 flex items-center justify-center">
        <div class="w-full max-w-md">
          <h2 class="text-2xl font-extrabold text-[#172A2E] tracking-tight">Sign in to Ledger</h2>
          <p class="text-sm text-[#5E7275] mt-1 mb-6">
            Access your lender or borrower workspace.
          </p>

          @if (errorMessage()) {
            <div role="alert" class="alert bg-[#FCE8E6] text-[#9E2A2B] border border-[#F5C6C2] text-sm mb-5 py-3">
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
            <label class="form-control w-full">
              <div class="label pt-0">
                <span class="label-text font-semibold text-[#172A2E]">Email address</span>
              </div>
              <input
                type="email"
                formControlName="email"
                placeholder="you@example.com"
                autocomplete="email"
                class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none" />
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <div class="label pb-0">
                  <span class="label-text-alt text-[#9E2A2B]">Enter a valid email address.</span>
                </div>
              }
            </label>

            <label class="form-control w-full">
              <div class="label pt-0">
                <span class="label-text font-semibold text-[#172A2E]">Password</span>
              </div>
              <input
                type="password"
                formControlName="password"
                placeholder="Enter your password"
                autocomplete="current-password"
                class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none" />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <div class="label pb-0">
                  <span class="label-text-alt text-[#9E2A2B]">Password is required.</span>
                </div>
              }
            </label>

            <button
              type="submit"
              [disabled]="submitting()"
              class="btn w-full bg-[#144D43] hover:bg-[#0E3A32] text-white border-0 h-12 text-base font-semibold">
              @if (submitting()) {
                <span class="loading loading-spinner loading-sm"></span>
              }
              Sign in
            </button>
          </form>

          <p class="text-sm text-[#5E7275] mt-6 text-center">
            Need an account?
            <a routerLink="/register" class="font-semibold text-[#144D43] hover:underline ml-1">Create one</a>
          </p>
        </div>
      </section>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.form.getRawValue();
    this.auth.login(email.trim(), password).subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/loans']);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(
          err.status === 401
            ? 'Invalid email or password.'
            : (err.error?.error ?? 'Unable to sign in right now.')
        );
      }
    });
  }
}
