import { Routes } from '@angular/router';

export const workspaceRoutes: Routes = [
  {
    path: '',
    title: $localize`Case workspace`,
    loadComponent: () => import('./case-list-page').then((m) => m.CaseListPage),
  },
  {
    path: ':caseId',
    title: $localize`Case`,
    loadComponent: () => import('./case-page').then((m) => m.CasePage),
  },
];
