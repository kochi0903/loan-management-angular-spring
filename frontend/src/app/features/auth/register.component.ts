import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { Role } from '../../core/models/api.models';
import { switchMap } from 'rxjs';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-[calc(100vh-4rem)] grid lg:grid-cols-2">
      <section class="bg-[#E5EFEA] px-6 py-12 sm:px-12 lg:px-16 flex flex-col justify-between gap-10">
        <div class="max-w-md">
          <p class="text-sm font-semibold text-[#144D43] mb-3">Self-service onboarding</p>
          <h1 class="text-3xl sm:text-5xl font-extrabold text-[#172A2E] tracking-tight leading-[1.12] mb-5">
            Choose your role and start tracking.
          </h1>
          <p class="text-[#465E61] text-base leading-relaxed">
            Register as a lender to issue loans and confirm repayments, or as a borrower to view assigned loans and report payments.
          </p>
        </div>

        <div class="max-w-md space-y-3 text-sm text-[#354E4F]">
          <div class="bg-white/80 border border-[#CFE0D8] rounded-lg p-4">
            <strong class="block text-[#144D43] mb-1">Lender accounts</strong>
            Create loans by borrower email and review each submitted repayment before it reduces the balance.
          </div>
          <div class="bg-white/80 border border-[#CFE0D8] rounded-lg p-4">
            <strong class="block text-[#144D43] mb-1">Borrower accounts</strong>
            See all loans linked to your email, submit repayment records, and follow confirmation status through payoff.
          </div>
        </div>
      </section>

      <section class="bg-white px-6 py-12 sm:px-12 flex items-center justify-center">
        <div class="w-full max-w-md">
          <h2 class="text-2xl font-extrabold text-[#172A2E] tracking-tight">Create an account</h2>
          <p class="text-sm text-[#5E7275] mt-1 mb-6">
            Each account has one permanent role.
          </p>

          @if (errorMessage()) {
            <div role="alert" class="alert bg-[#FCE8E6] text-[#9E2A2B] border border-[#F5C6C2] text-sm mb-5 py-3">
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
            <label class="form-control w-full">
              <div class="label pt-0">
                <span class="label-text font-semibold text-[#172A2E]">Full name</span>
              </div>
              <input
                type="text"
                formControlName="name"
                placeholder="Alex Rivera"
                autocomplete="name"
                class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none" />
              @if (form.controls.name.touched && form.controls.name.invalid) {
                <div class="label pb-0">
                  <span class="label-text-alt text-[#9E2A2B]">Name is required (max 100 characters).</span>
                </div>
              }
            </label>

            <label class="form-control w-full">
              <div class="label pt-0">
                <span class="label-text font-semibold text-[#172A2E]">Email address</span>
              </div>
              <input
                type="email"
                formControlName="email"
                placeholder="alex@example.com"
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
                placeholder="At least 8 characters"
                autocomplete="new-password"
                class="input input-bordered w-full bg-white border-[#C9D8D3] focus:border-[#144D43] focus:outline-none" />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <div class="label pb-0">
                  <span class="label-text-alt text-[#9E2A2B]">Password must be 8 to 72 characters.</span>
                </div>
              }
            </label>

            <fieldset class="space-y-2">
              <legend class="text-sm font-semibold text-[#172A2E] mb-1">Account role</legend>
              <div class="grid grid-cols-2 gap-3">
                <label
                  class="border rounded-lg p-3 cursor-pointer flex items-start gap-2.5 transition-colors"
                  [class.border-[#144D43]]="form.controls.role.value === 'LENDER'"
                  [class.bg-[#F0F7F4]]="form.controls.role.value === 'LENDER'"
                  [class.border-[#DCE6E2]]="form.controls.role.value !== 'LENDER'">
                  <input type="radio" formControlName="role" value="LENDER" class="radio radio-sm mt-0.5 accent-[#144D43]" />
                  <span>
                    <strong class="block text-sm text-[#172A2E]">Lender</strong>
                    <small class="text-xs text-[#5E7275]">Create loans &amp; confirm</small>
                  </span>
                </label>

                <label
                  class="border rounded-lg p-3 cursor-pointer flex items-start gap-2.5 transition-colors"
                  [class.border-[#144D43]]="form.controls.role.value === 'BORROWER'"
                  [class.bg-[#F0F7F4]]="form.controls.role.value === 'BORROWER'"
                  [class.border-[#DCE6E2]]="form.controls.role.value !== 'BORROWER'">
                  <input type="radio" formControlName="role" value="BORROWER" class="radio radio-sm mt-0.5 accent-[#144D43]" />
                  <span>
                    <strong class="block text-sm text-[#172A2E]">Borrower</strong>
                    <small class="text-xs text-[#5E7275]">Report repayments</small>
                  </span>
                </label>
              </div>
            </fieldset>

            <button
              type="submit"
              [disabled]="submitting()"
              class="btn w-full bg-[#144D43] hover:bg-[#0E3A32] text-white border-0 h-12 text-base font-semibold mt-2">
              @if (submitting()) {
                <span class="loading loading-spinner loading-sm"></span>
              }
              Create account
            </button>
          </form>

          <p class="text-sm text-[#5E7275] mt-6 text-center">
            Already registered?
            <a routerLink="/login" class="font-semibold text-[#144D43] hover:underline ml-1">Sign in</a>
          </p>
        </div>
      </section>
    </div>
  `
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    role: ['LENDER' as Role, [Validators.required]]
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    const { name, email, password, role } = this.form.getRawValue();
    this.auth
      .register({ name: name.trim(), email: email.trim(), password, role })
      .pipe(switchMap(() => this.auth.login(email.trim(), password)))
      .subscribe({
        next: () => {
          this.submitting.set(false);
          void this.router.navigate(['/loans']);
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          this.errorMessage.set(
            err.status === 409
              ? 'An account with this email already exists.'
              : (err.error?.error ?? 'Unable to create account.')
          );
        }
      });
  }
}
