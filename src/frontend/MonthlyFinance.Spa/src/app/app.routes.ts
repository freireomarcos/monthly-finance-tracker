import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/guards';
import { Roles } from './core/roles';
import { Shell } from './shell/shell';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Entrar',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/login.page').then((m) => m.LoginPage)
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'month' },
      {
        path: 'month',
        title: 'Controle mensal',
        loadComponent: () => import('./features/month/month.page').then((m) => m.MonthPage)
      },
      {
        path: 'history',
        title: 'Histórico',
        loadComponent: () => import('./features/history/history.page').then((m) => m.HistoryPage)
      },
      {
        path: 'charts',
        title: 'Gráficos',
        loadComponent: () => import('./features/charts/charts.page').then((m) => m.ChartsPage)
      },
      {
        path: 'investments',
        title: 'Investimentos',
        loadComponent: () => import('./features/investments/investments.page').then((m) => m.InvestmentsPage)
      },
      {
        path: 'bills',
        title: 'Contas recorrentes',
        loadComponent: () => import('./features/bills/bills.page').then((m) => m.BillsPage)
      },
      { path: 'management', pathMatch: 'full', redirectTo: 'management/categories' },
      {
        path: 'management/:slug',
        title: 'Administração',
        canActivate: [roleGuard(Roles.Administrator)],
        loadComponent: () => import('./features/management/management.page').then((m) => m.ManagementPage)
      },
      { path: '**', redirectTo: 'month' }
    ]
  }
];
