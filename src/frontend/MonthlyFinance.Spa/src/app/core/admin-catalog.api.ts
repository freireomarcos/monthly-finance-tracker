import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { CatalogApi } from './catalog.api';
import { ConfigService } from './config.service';

@Injectable({ providedIn: 'root' })
export class AdminCatalogApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ConfigService);
  private readonly catalog = inject(CatalogApi);

  createCategory(name: string, sortOrder: number, isInvestment: boolean): Observable<void> {
    return this.changed(this.http.post<void>(this.url('bill-categories'), { name, sortOrder, isInvestment }));
  }

  updateCategory(id: number, name: string, sortOrder: number, isInvestment: boolean): Observable<void> {
    return this.changed(this.http.put<void>(this.url(`bill-categories/${id}`), { name, sortOrder, isInvestment }));
  }

  setCategoryActive(id: number, isActive: boolean): Observable<void> {
    return this.changed(this.http.patch<void>(this.url(`bill-categories/${id}/active`), { isActive }));
  }

  createPaymentMethod(name: string): Observable<void> {
    return this.changed(this.http.post<void>(this.url('payment-methods'), { name }));
  }

  updatePaymentMethod(id: number, name: string): Observable<void> {
    return this.changed(this.http.put<void>(this.url(`payment-methods/${id}`), { name }));
  }

  setPaymentMethodActive(id: number, isActive: boolean): Observable<void> {
    return this.changed(this.http.patch<void>(this.url(`payment-methods/${id}/active`), { isActive }));
  }

  createCard(name: string): Observable<void> {
    return this.changed(this.http.post<void>(this.url('cards'), { name }));
  }

  updateCard(id: number, name: string): Observable<void> {
    return this.changed(this.http.put<void>(this.url(`cards/${id}`), { name }));
  }

  setCardActive(id: number, isActive: boolean): Observable<void> {
    return this.changed(this.http.patch<void>(this.url(`cards/${id}/active`), { isActive }));
  }

  createOperationType(name: string): Observable<void> {
    return this.changed(this.http.post<void>(this.url('operation-types'), { name }));
  }

  updateOperationType(id: number, name: string): Observable<void> {
    return this.changed(this.http.put<void>(this.url(`operation-types/${id}`), { name }));
  }

  setOperationTypeActive(id: number, isActive: boolean): Observable<void> {
    return this.changed(this.http.patch<void>(this.url(`operation-types/${id}/active`), { isActive }));
  }

  createTemplate(name: string, billCategoryId: number, defaultAmount: number): Observable<void> {
    return this.changed(this.http.post<void>(this.url('bill-templates'), { name, billCategoryId, defaultAmount }));
  }

  updateTemplate(id: number, name: string, billCategoryId: number, defaultAmount: number): Observable<void> {
    return this.changed(this.http.put<void>(this.url(`bill-templates/${id}`), { name, billCategoryId, defaultAmount }));
  }

  setTemplateActive(id: number, isActive: boolean): Observable<void> {
    return this.changed(this.http.patch<void>(this.url(`bill-templates/${id}/active`), { isActive }));
  }

  private changed(request: Observable<void>): Observable<void> {
    return request.pipe(tap(() => this.catalog.invalidate()));
  }

  private url(path: string): string {
    return this.config.apiUrl(`api/admin/${path}`);
  }
}
