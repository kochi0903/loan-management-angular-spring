import { Injectable, computed, inject, signal } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Router } from "@angular/router";
import { Observable, tap } from "rxjs";
import { AuthResponse, Role, User } from "../models/api.models";

const TOKEN_KEY = "token";
const USER_KEY = "user";

@Injectable({ providedIn: "root" })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _user = signal<User | null>(this.readStoredUser());
  private readonly _token = signal<string | null>(
    sessionStorage.getItem(TOKEN_KEY),
  );

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() =>
    Boolean(this._token() && this._user()),
  );
  readonly isLender = computed(() => this._user()?.role === "LENDER");
  readonly isBorrower = computed(() => this._user()?.role === "BORROWER");

  get token(): string | null {
    return this._token();
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>("/api/auth/login", { email, password })
      .pipe(
        tap((res) => {
          sessionStorage.setItem(TOKEN_KEY, res.token);
          sessionStorage.setItem(USER_KEY, JSON.stringify(res.user));
          this._token.set(res.token);
          this._user.set(res.user);
        }),
      );
  }

  register(payload: {
    name: string;
    email: string;
    password: string;
    role: Role;
  }): Observable<User> {
    return this.http.post<User>("/api/auth/register", payload);
  }

  refreshMe(): Observable<User> {
    return this.http.get<User>("/api/me").pipe(
      tap((user) => {
        sessionStorage.setItem(USER_KEY, JSON.stringify(user));
        this._user.set(user);
      }),
    );
  }

  logout(redirectToLogin = true): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    this._token.set(null);
    this._user.set(null);
    if (redirectToLogin) {
      void this.router.navigate(["/login"]);
    }
  }

  private readStoredUser(): User | null {
    const raw = sessionStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      sessionStorage.removeItem(USER_KEY);
      return null;
    }
  }
}
