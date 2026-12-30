import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';
import { CategoryReportLine, MonthDetail, MonthSummary, OneOffBillRequest, PaymentRequest } from './models';

@Injectable({ providedIn: 'root' })
export class MonthsApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ConfigService);

  list(): Observable<MonthSummary[]> {
    return this.http.get<MonthSummary[]>(this.config.apiUrl('api/months'));
  }

  get(competence: string): Observable<MonthDetail> {
    return this.http.get<MonthDetail>(this.config.apiUrl(`api/months/${competence.slice(0, 7)}`));
  }

  categories(competence: string): Observable<CategoryReportLine[]> {
    return this.http.get<CategoryReportLine[]>(this.config.apiUrl(`api/months/${competence.slice(0, 7)}/categories`));
  }

  open(): Observable<string> {
    return this.http.post<string>(this.config.apiUrl('api/months/open'), {});
  }

  addBill(competence: string, userBillId: string, plannedAmount: number): Observable<void> {
    return this.http.post<void>(this.config.apiUrl(`api/months/${competence.slice(0, 7)}/bills`), { userBillId, plannedAmount });
  }

  addOneOffBill(competence: string, request: OneOffBillRequest): Observable<void> {
    return this.http.post<void>(this.config.apiUrl(`api/months/${competence.slice(0, 7)}/one-off-bills`), request);
  }

  updateBill(id: string, plannedAmount: number, notes: string | null): Observable<void> {
    return this.http.put<void>(this.config.apiUrl(`api/monthly-bills/${id}`), { plannedAmount, notes });
  }

  removeBill(id: string): Observable<void> {
    return this.http.delete<void>(this.config.apiUrl(`api/monthly-bills/${id}`));
  }

  report(competence: string): Observable<HttpResponse<Blob>> {
    return this.http.get(this.config.apiUrl(`api/months/${competence.slice(0, 7)}/report`), { responseType: 'blob', observe: 'response' });
  }

  registerPayment(billId: string, request: PaymentRequest): Observable<void> {
    return this.http.post<void>(this.config.apiUrl(`api/monthly-bills/${billId}/payments`), request);
  }

  removePayment(id: string): Observable<void> {
    return this.http.delete<void>(this.config.apiUrl(`api/payments/${id}`));
  }

  registerWithdrawal(billId: string, request: { amount: number; date: string; notes: string | null }): Observable<void> {
    return this.http.post<void>(this.config.apiUrl(`api/monthly-bills/${billId}/withdrawals`), request);
  }

  removeWithdrawal(id: string): Observable<void> {
    return this.http.delete<void>(this.config.apiUrl(`api/withdrawals/${id}`));
  }

  addIncome(competence: string, description: string, amount: number): Observable<void> {
    return this.http.post<void>(this.config.apiUrl(`api/months/${competence.slice(0, 7)}/incomes`), { description, amount });
  }

  updateIncome(id: string, description: string, amount: number): Observable<void> {
    return this.http.put<void>(this.config.apiUrl(`api/incomes/${id}`), { description, amount });
  }

  removeIncome(id: string): Observable<void> {
    return this.http.delete<void>(this.config.apiUrl(`api/incomes/${id}`));
  }
}
