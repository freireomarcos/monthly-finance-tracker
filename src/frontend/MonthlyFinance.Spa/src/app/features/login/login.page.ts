import { MatCardModule } from '@angular/material/card';
import { Icon } from '../../shared/icon';
import { Alert } from '../../shared/alert';
import { ChangeDetectionStrategy, Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ConfigService } from '../../core/config.service';
import { loadGoogleIdentity } from '../../core/google-identity';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Alert, MatCardModule, Icon],
  template: `
    <div class="shell">
      <mat-card appearance="outlined" class="card">
        <mat-card-content>
          <div class="logo"><app-icon name="calendar" [size]="20" /></div>
          <h1>Controle Financeiro</h1>
          <p class="muted">Entre com sua conta Google para continuar</p>

          @if (error(); as message) {
            <app-alert kind="error">{{ message }}</app-alert>
          }

          @if (configured()) {
            <div #button class="google-button" [style.opacity]="busy() ? 0.5 : 1" [style.pointer-events]="busy() ? 'none' : 'auto'"></div>
          } @else {
            <app-alert kind="error">O login do Google não foi configurado neste ambiente.</app-alert>
          }

          <p class="muted foot">Você só vê os seus dados</p>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: `
    .shell {
      display: grid;
      place-items: center;
      min-height: 100vh;
      padding: 24px;
      background: var(--mat-sys-surface-container);
    }

    .card {
      width: 100%;
      max-width: 400px;
    }

    mat-card-content {
      display: grid;
      gap: 12px;
      justify-items: center;
      padding: 32px 28px;
      text-align: center;
    }

    .logo {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 8px;
      background: var(--mat-sys-primary);
      color: var(--mat-sys-on-primary);
    }

    h1 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
    }

    p {
      margin: 0;
      font-size: 13px;
    }

    app-alert {
      width: 100%;
      text-align: left;
    }

    .google-button {
      display: flex;
      justify-content: center;
      min-height: 44px;
      margin: 8px 0;
    }

    .foot {
      font-size: 12px;
    }
  `
})
export class LoginPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly config = inject(ConfigService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly button = viewChild<ElementRef<HTMLElement>>('button');

  protected readonly configured = signal(this.config.googleClientId.length > 0);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    if (!this.configured()) {
      return;
    }

    try {
      const google = await loadGoogleIdentity();
      google.initialize({
        client_id: this.config.googleClientId,
        callback: (response) => void this.signIn(response.credential)
      });

      queueMicrotask(() => {
        const host = this.button()?.nativeElement;
        if (host) {
          google.renderButton(host, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'pt-BR' });
        }
      });
    } catch (failure) {
      this.error.set(failure instanceof Error ? failure.message : 'Não foi possível carregar o login do Google.');
    }
  }

  private async signIn(credential: string): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.signInWithGoogle(credential);
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
      await this.router.navigateByUrl(returnUrl && returnUrl.startsWith('/') ? returnUrl : '/');
    } catch (failure) {
      this.error.set(failure instanceof Error ? failure.message : 'Não foi possível entrar.');
    } finally {
      this.busy.set(false);
    }
  }
}
