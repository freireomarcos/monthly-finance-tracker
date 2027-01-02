import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';
import { InvestmentGoal } from './models';

@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ConfigService);

  investmentGoal(): Observable<InvestmentGoal> {
    return this.http.get<InvestmentGoal>(this.config.apiUrl('api/users/me/investment-goal'));
  }

  setInvestmentGoal(monthlyGoal: number): Observable<InvestmentGoal> {
    return this.http.put<InvestmentGoal>(this.config.apiUrl('api/users/me/investment-goal'), { monthlyGoal });
  }
}
