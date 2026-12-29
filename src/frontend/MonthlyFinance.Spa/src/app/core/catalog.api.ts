import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { ConfigService } from './config.service';
import { Catalog } from './models';

@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ConfigService);

  private catalog$?: Observable<Catalog>;

  catalog(): Observable<Catalog> {
    this.catalog$ ??= this.http.get<Catalog>(this.config.apiUrl('api/catalog')).pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.catalog$;
  }

  invalidate(): void {
    this.catalog$ = undefined;
  }
}
