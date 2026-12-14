import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin-guard';
import { authGuard } from './core/guards/auth-guard';
import { studentGuard } from './core/guards/student-guard';
import { AdminDashboard } from './pages/admin-dashboard/admin-dashboard';
import { EventForm } from './pages/event-form/event-form';
import { Events } from './pages/events/events';
import { Login } from './pages/login/login';
import { MyRegistrations } from './pages/my-registrations/my-registrations';

export const routes: Routes = [
  { path: '', component: Events, title: 'CampusFest | Find your next thing' },
  { path: 'login', component: Login, title: 'Sign in | CampusFest' },
  {
    path: 'my-registrations',
    component: MyRegistrations,
    canActivate: [authGuard, studentGuard],
    title: 'My registrations | CampusFest',
  },
  {
    path: 'admin/events/new',
    component: EventForm,
    canActivate: [authGuard, adminGuard],
    title: 'Create event | CampusFest',
  },
  {
    path: 'admin/events/:id/edit',
    component: EventForm,
    canActivate: [authGuard, adminGuard],
    title: 'Edit event | CampusFest',
  },
  {
    path: 'admin',
    component: AdminDashboard,
    canActivate: [authGuard, adminGuard],
    title: 'Admin dashboard | CampusFest',
  },
  { path: '**', redirectTo: '' },
];
