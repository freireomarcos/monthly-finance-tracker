import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ConfigService } from './config.service';
import { ApiErrorBody, AuthSession, AuthUser } from './models';
import { Role } from './roles';

const REQUESTED_WITH = { 'X-Requested-With': 'MonthlyFinance' };
const REFRESH_LOCK = 'monthly-finance-refresh';
const RENEW_MARGIN_MS = 30_000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly config = inject(ConfigService);
  private readonly router = inject(Router);

  private readonly userSignal = signal<AuthUser | null>(null);
  private accessToken: string | null = null;
  private expiresAt = 0;
  private inFlight: Promise<boolean> | null = null;

  readonly user = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.userSignal() !== null);

  hasRole(role: Role): boolean {
    return this.userSignal()?.roles.includes(role) ?? false;
  }

  async bootstrap(): Promise<void> {
    await this.refresh();
  }

  token(): string | null {
    return this.accessToken;
  }

  async validToken(): Promise<string | null> {
    if (this.accessToken && Date.now() < this.expiresAt - RENEW_MARGIN_MS) {
      return this.accessToken;
    }

    return (await this.refresh()) ? this.accessToken : null;
  }

  async signInWithGoogle(credential: string): Promise<void> {
    const response = await fetch(this.config.apiUrl('api/auth/google'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...REQUESTED_WITH },
      credentials: 'same-origin',
      body: JSON.stringify({ credential })
    });

    if (!response.ok) {
      throw new Error(await this.errorMessage(response));
    }

    this.apply((await response.json()) as AuthSession);
  }

  refresh(): Promise<boolean> {
    this.inFlight ??= this.refreshExclusive().finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  }

  async logout(): Promise<void> {
    try {
      await fetch(this.config.apiUrl('api/auth/logout'), {
        method: 'POST',
        headers: REQUESTED_WITH,
        credentials: 'same-origin'
      });
    } finally {
      this.clear();
      await this.router.navigateByUrl('/login');
    }
  }

  expire(): void {
    this.clear();
    void this.router.navigateByUrl('/login');
  }

  private async refreshExclusive(): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.locks) {
      return navigator.locks.request(REFRESH_LOCK, () => this.callRefresh());
    }

    return this.callRefresh();
  }

  private async callRefresh(): Promise<boolean> {
    let response: Response;
    try {
      response = await fetch(this.config.apiUrl('api/auth/refresh'), {
        method: 'POST',
        headers: REQUESTED_WITH,
        credentials: 'same-origin'
      });
    } catch {
      return false;
    }

    if (!response.ok) {
      this.clear();
      return false;
    }

    this.apply((await response.json()) as AuthSession);
    return true;
  }

  private apply(session: AuthSession): void {
    this.accessToken = session.accessToken;
    this.expiresAt = Date.now() + session.expiresInSeconds * 1000;
    this.userSignal.set(session.user);
  }

  private clear(): void {
    this.accessToken = null;
    this.expiresAt = 0;
    this.userSignal.set(null);
  }

  private async errorMessage(response: Response): Promise<string> {
    try {
      const body = (await response.json()) as ApiErrorBody;
      return body.errors?.[0] ?? 'Não foi possível entrar.';
    } catch {
      return 'Não foi possível entrar.';
    }
  }
}
