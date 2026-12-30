import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';
import { InvestmentSummary, OpeningRequest } from './models';

@Injectable({ providedIn: 'root' })
export class InvestmentsApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ConfigService);

  summary(): Observable<InvestmentSummary> {
    return this.http.get<InvestmentSummary>(this.config.apiUrl('api/investments'));
  }

  addOpening(request: OpeningRequest): Observable<void> {
    return this.http.post<void>(this.config.apiUrl('api/investments/openings'), request);
  }

  removeOpening(id: string): Observable<void> {
    return this.http.delete<void>(this.config.apiUrl(`api/investments/openings/${id}`));
  }
}
