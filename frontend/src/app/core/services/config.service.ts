import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, firstValueFrom, of, tap } from 'rxjs';
import { AppConfig } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ConfigService {
  private readonly http = inject(HttpClient);
  private readonly _config = signal<AppConfig>({ currencyCode: 'USD', currencySymbol: '$' });

  readonly config = this._config.asReadonly();

  load(): Promise<AppConfig> {
    return firstValueFrom(
      this.http.get<AppConfig>('/api/config').pipe(
        tap((cfg) => {
          if (cfg?.currencyCode && cfg?.currencySymbol) {
            this._config.set(cfg);
          }
        }),
        catchError(() => of(this._config()))
      )
    );
  }
}
