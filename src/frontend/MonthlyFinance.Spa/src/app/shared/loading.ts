import { ChangeDetectionStrategy, Component, Injectable, computed, inject, signal } from '@angular/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Icon } from './icon';

export interface LoadingOptions {
  aiModel?: string;
  hints?: string[];
}

interface LoadingEntry extends LoadingOptions {
  id: number;
  message: string;
}

const HINT_INTERVAL_MS = 2200;

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private readonly entries = signal<LoadingEntry[]>([]);
  private counter = 0;

  readonly current = computed(() => this.entries().at(-1) ?? null);

  async run<T>(message: string, work: () => Promise<T>, options: LoadingOptions = {}): Promise<T> {
    const id = ++this.counter;
    this.entries.update((list) => [...list, { id, message, ...options }]);
    try {
      return await work();
    } finally {
      this.entries.update((list) => list.filter((entry) => entry.id !== id));
    }
  }
}

@Component({
  selector: 'app-loading-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, MatProgressSpinnerModule, MatProgressBarModule],
  template: `
    @if (service.current(); as loading) {
      <div class="scrim" role="status" aria-live="polite">
        <div class="card">
          @if (!loading.aiModel) {
            <mat-spinner diameter="26" strokeWidth="3" />
            <span class="text">{{ loading.message }}</span>
          } @else {
            <span class="spark" aria-hidden="true"><app-icon name="sparkles" [size]="26" /></span>
            <span class="body">
              <span class="text">{{ loading.message }}</span>
              <span class="meta">
                <span class="chip">{{ loading.aiModel }}</span>
                <span class="hints" aria-hidden="true">
                  @for (hint of loading.hints ?? []; track $index) {
                    <span [class.on]="$index === hintIndex()">{{ hint }}</span>
                  }
                </span>
                <i class="dots" aria-hidden="true"><b></b><b></b><b></b></i>
              </span>
            </span>
          }
          <mat-progress-bar class="bar" mode="indeterminate" aria-hidden="true" />
        </div>
      </div>
    }
  `,
  styles: `
    .scrim {
      position: fixed;
      inset: 0;
      z-index: 2000;
      display: flex;
      align-items: center;
      justify-content: center;
      background: color-mix(in srgb, var(--mat-sys-scrim) 45%, transparent);
    }

    .card {
      position: relative;
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 260px;
      max-width: 92vw;
      overflow: hidden;
      padding: 18px 22px 20px;
      border-radius: 16px;
      background: var(--mat-sys-surface-container-high);
      color: var(--mat-sys-on-surface);
      box-shadow: var(--mat-sys-level3);
    }

    .text {
      font-size: 14px;
      font-weight: 500;
    }

    .body {
      display: grid;
      gap: 6px;
    }

    .meta {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      color: var(--mat-sys-on-surface-variant);
    }

    .chip {
      padding: 1px 8px;
      border-radius: 10px;
      background: color-mix(in srgb, var(--mat-sys-primary) 12%, transparent);
      color: var(--mat-sys-primary);
      font-size: 11px;
      font-weight: 500;
    }

    .spark {
      display: flex;
      color: var(--mat-sys-primary);
      animation: twinkle 1.8s ease-in-out infinite;
    }

    .hints {
      display: inline-grid;
    }

    .hints span {
      grid-area: 1 / 1;
      white-space: nowrap;
      opacity: 0;
    }

    .hints span.on {
      animation: hint 0.45s ease-out forwards;
    }

    .dots {
      display: inline-flex;
      gap: 3px;
    }

    .dots b {
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: var(--mat-sys-primary);
      animation: bounce 1s ease-in-out infinite;
    }

    .dots b:nth-child(2) {
      animation-delay: 0.15s;
    }

    .dots b:nth-child(3) {
      animation-delay: 0.3s;
    }

    .bar {
      position: absolute;
      inset: auto 0 0 0;
    }

    @keyframes twinkle {
      0%,
      100% {
        opacity: 1;
        transform: scale(1);
      }

      50% {
        opacity: 0.6;
        transform: scale(0.9);
      }
    }

    @keyframes hint {
      from {
        opacity: 0;
        transform: translateY(4px);
      }

      to {
        opacity: 1;
        transform: none;
      }
    }

    @keyframes bounce {
      0%,
      100% {
        transform: translateY(0);
        opacity: 0.5;
      }

      50% {
        transform: translateY(-3px);
        opacity: 1;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .spark,
      .dots b {
        animation: none;
      }

      .hints span.on {
        animation-duration: 0.01ms;
      }
    }
  `
})
export class LoadingOverlay {
  protected readonly service = inject(LoadingService);
  protected readonly hintIndex = signal(0);

  constructor() {
    setInterval(() => {
      const hints = this.service.current()?.hints ?? [];
      this.hintIndex.update((index) => (hints.length > 0 ? (index + 1) % hints.length : 0));
    }, HINT_INTERVAL_MS);
  }
}
