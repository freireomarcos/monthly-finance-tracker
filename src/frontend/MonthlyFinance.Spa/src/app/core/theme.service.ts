import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'monthly-finance-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<'light' | 'dark'>(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  toggle(): void {
    const next = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    if (next === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      return;
    }
  }
}
