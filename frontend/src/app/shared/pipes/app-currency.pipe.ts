import { Pipe, PipeTransform, inject } from '@angular/core';
import { ConfigService } from '../../core/services/config.service';

@Pipe({
  name: 'appCurrency',
  standalone: true,
  pure: false
})
export class AppCurrencyPipe implements PipeTransform {
  private readonly configService = inject(ConfigService);

  transform(value: number | string | null | undefined): string {
    const numeric = Number(value ?? 0);
    const { currencySymbol } = this.configService.config();
    if (!Number.isFinite(numeric)) {
      return `${currencySymbol}0.00`;
    }
    const formatted = numeric.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `${currencySymbol}${formatted}`;
  }
}
