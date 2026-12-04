import { Component, input } from '@angular/core';
import { LoanStatus, RepaymentStatus } from '../../core/models/api.models';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span [class]="badgeClass()">
      {{ label() }}
    </span>
  `
})
export class StatusBadgeComponent {
  readonly status = input.required<LoanStatus | RepaymentStatus>();

  badgeClass(): string {
    switch (this.status()) {
      case 'ACTIVE':
        return 'badge badge-sm font-semibold border-0 bg-[#E1F3EA] text-[#144D43] px-2.5 py-2.5';
      case 'PAID':
        return 'badge badge-sm font-semibold border-0 bg-[#E5EEF9] text-[#284B7E] px-2.5 py-2.5';
      case 'PENDING':
        return 'badge badge-sm font-semibold border-0 bg-[#FDF0DC] text-[#945812] px-2.5 py-2.5';
      case 'CONFIRMED':
        return 'badge badge-sm font-semibold border-0 bg-[#E1F3EA] text-[#144D43] px-2.5 py-2.5';
      case 'REJECTED':
        return 'badge badge-sm font-semibold border-0 bg-[#FCE8E6] text-[#9E2A2B] px-2.5 py-2.5';
    }
  }

  label(): string {
    switch (this.status()) {
      case 'ACTIVE':
        return 'Active';
      case 'PAID':
        return 'Repaid';
      case 'PENDING':
        return 'Pending';
      case 'CONFIRMED':
        return 'Confirmed';
      case 'REJECTED':
        return 'Rejected';
    }
  }
}
