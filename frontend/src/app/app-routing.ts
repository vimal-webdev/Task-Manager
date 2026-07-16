import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [authGuard]
  },
  {
    path: 'tasks',
    loadComponent: () => import('./task/task-list/task-list.component').then(m => m.TaskListComponent),
    canActivate: [authGuard]
  },
  {
    path: 'tasks/create',
    loadComponent: () => import('./task/task-create/task-create.component').then(m => m.TaskCreateComponent),
    canActivate: [authGuard]
  },
  {
    path: 'tasks/edit/:id',
    loadComponent: () => import('./task/task-edit/task-edit.component').then(m => m.TaskEditComponent),
    canActivate: [authGuard]
  },
  {
    path: 'tasks/details/:id',
    loadComponent: () => import('./task/task-details/task-details.component').then(m => m.TaskDetailsComponent),
    canActivate: [authGuard]
  },
  {
    path: 'ai-center',
    loadComponent: () => import('./ai/ai.component').then(m => m.AiComponent),
    canActivate: [authGuard]
  },
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
