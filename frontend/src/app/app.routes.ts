import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'report' },
  {
    path: 'report',
    title: $localize`Report a problem`,
    loadComponent: () => import('./report/report-page').then((m) => m.ReportPage),
  },
  {
    path: 'my-case/:accessToken',
    title: $localize`Your case`,
    loadComponent: () =>
      import('./customer-case/customer-case-page').then((m) => m.CustomerCasePage),
  },
  {
    path: 'cases',
    loadChildren: () => import('./workspace/workspace.routes').then((m) => m.workspaceRoutes),
  },
  {
    path: '**',
    title: $localize`Page not found`,
    loadComponent: () => import('./not-found-page').then((m) => m.NotFoundPage),
  },
];
