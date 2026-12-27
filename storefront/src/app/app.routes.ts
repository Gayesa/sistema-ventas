import { Routes } from '@angular/router';
import { StorefrontPageComponent } from './pages/storefront-page/storefront-page.component';

export const routes: Routes = [
  { path: 't/:slug', component: StorefrontPageComponent },
  { path: '**', component: StorefrontPageComponent },
];
