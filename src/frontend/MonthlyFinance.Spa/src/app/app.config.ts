import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { providePrimeNG } from 'primeng/config';
import { MessageService } from 'primeng/api';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';
import { AuthService } from './core/auth.service';
import { ConfigService } from './core/config.service';
import { BrandPreset, PT_BR } from './core/prime-theme';

registerLocaleData(localePt);

export function buildAppConfig(primeLicense?: string): ApplicationConfig {
  return {
    providers: [
      provideBrowserGlobalErrorListeners(),
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(withInterceptors([authInterceptor])),
      { provide: LOCALE_ID, useValue: 'pt-BR' },
      providePrimeNG({ license: primeLicense || undefined, theme: { preset: BrandPreset, options: { darkModeSelector: "[data-theme='dark']", cssLayer: false } }, translation: PT_BR }),
      MessageService,
      provideAppInitializer(async () => {
        const config = inject(ConfigService);
        const auth = inject(AuthService);
        await config.load();
        await auth.bootstrap();
      })
    ]
  };
}
