import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ConfigService } from '../../core/services/config.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="bg-white border-b border-[#DCE6E2] sticky top-0 z-30">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div class="flex items-center gap-4 min-w-0">
          <a routerLink="/loans" class="flex items-center gap-2.5 text-[#144D43] font-extrabold text-xl tracking-tight no-underline">
            <span class="w-8 h-8 rounded-lg bg-[#144D43] text-white grid place-items-center text-sm font-bold">L</span>
            <span>Ledger<span class="text-[#D9933B]">.</span></span>
          </a>
          <span class="hidden sm:inline-block text-xs text-[#5E7275] border-l border-[#DCE6E2] pl-4">
            Shared loan &amp; repayment record ({{ configService.config().currencyCode }})
          </span>
        </div>

        @if (auth.user(); as user) {
          <div class="flex items-center gap-3">
            <div class="hidden md:flex items-center gap-2.5 bg-[#F6F8F7] border border-[#DCE6E2] rounded-lg px-3 py-1.5">
              <span class="text-xs font-semibold px-2 py-0.5 rounded bg-[#E1F3EA] text-[#144D43]">
                {{ user.role === 'LENDER' ? 'Lender' : 'Borrower' }}
              </span>
              <span class="text-sm font-medium text-[#172A2E] truncate max-w-[160px]">{{ user.name }}</span>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-outline border-[#DCE6E2] text-[#172A2E] hover:bg-[#F6F8F7] hover:border-[#144D43]"
              (click)="auth.logout(true)">
              Sign out
            </button>
          </div>
        }
      </div>
    </header>
  `
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  readonly configService = inject(ConfigService);
}
