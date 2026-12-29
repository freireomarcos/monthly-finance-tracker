import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService } from './config.service';
import { UserBill, UserBillRequest } from './models';

@Injectable({ providedIn: 'root' })
export class UserBillsApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ConfigService);

  list(): Observable<UserBill[]> {
    return this.http.get<UserBill[]>(this.url());
  }

  create(request: UserBillRequest): Observable<UserBill> {
    return this.http.post<UserBill>(this.url(), request);
  }

  update(id: string, request: UserBillRequest): Observable<void> {
    return this.http.put<void>(`${this.url()}/${id}`, request);
  }

  setActive(id: string, isActive: boolean): Observable<void> {
    return this.http.patch<void>(`${this.url()}/${id}/active`, { isActive });
  }

  addFromTemplates(templateIds: number[], includeInCurrentMonth: boolean): Observable<UserBill[]> {
    return this.http.post<UserBill[]>(`${this.url()}/from-templates`, { templateIds, includeInCurrentMonth });
  }

  private url(): string {
    return this.config.apiUrl('api/user-bills');
  }
}
