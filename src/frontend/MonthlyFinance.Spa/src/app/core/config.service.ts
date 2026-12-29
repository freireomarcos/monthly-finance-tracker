import { Injectable } from '@angular/core';

export interface AppConfig {
  apiBaseUrl: string;
  googleClientId: string;
}

@Injectable({ providedIn: 'root' })
export class ConfigService {
  private config: AppConfig = { apiBaseUrl: '/', googleClientId: '' };

  get apiBaseUrl(): string {
    return this.config.apiBaseUrl;
  }

  get googleClientId(): string {
    return this.config.googleClientId;
  }

  async load(): Promise<void> {
    const url = new URL('config.json', document.baseURI).toString();
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Nao foi possivel carregar a configuracao (${response.status}).`);
    }

    const loaded = (await response.json()) as Partial<AppConfig>;
    this.config = {
      apiBaseUrl: this.withTrailingSlash(loaded.apiBaseUrl ?? '/'),
      googleClientId: loaded.googleClientId ?? ''
    };
  }

  apiUrl(path: string): string {
    return this.config.apiBaseUrl + path.replace(/^\//, '');
  }

  private withTrailingSlash(value: string): string {
    return value.endsWith('/') ? value : value + '/';
  }
}
