import { bootstrapApplication } from '@angular/platform-browser';
import { buildAppConfig } from './app/app.config';
import { App } from './app/app';
import { clearStaleChunkFlag } from './app/core/stale-chunk';

async function readPrimeLicense(): Promise<string | undefined> {
  try {
    const response = await fetch(new URL('config.json', document.baseURI), { cache: 'no-store' });
    return response.ok ? ((await response.json()) as { primeLicense?: string }).primeLicense : undefined;
  } catch {
    return undefined;
  }
}

readPrimeLicense()
  .then((license) => bootstrapApplication(App, buildAppConfig(license)))
  .then(() => clearStaleChunkFlag())
  .catch((err) => console.error(err));
