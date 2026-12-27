import { Routes } from '@angular/router';

import { ShellComponent } from './shell/shell-component/shell-component';
import { authGuard, guestGuard } from './core/auth/auth-guard';

export const routes: Routes = [
  // --- auth pages: no header or footer ---
  {
    path: 'login',
    // canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then(m =>m.Login )
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register/register').then(m => m.Register)
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password').then(m => m.ForgotPassword)
  },
 
  // --- shop pages: header + footer ---
  {
    path: '',
    component: ShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/landing-page/landing-page').then(m => m.LandingPage)
      },
      {
        path: 'shop',
        loadComponent: () => import('./features/shop/shop').then(m => m.Shop)
      },
      {
        path: 'products/:id',
        loadComponent: () =>
          import('./features/product-details/product-details').then(m => m.ProductDetails)
      },
   
       {
        path: 'contact',
        loadComponent: () => import('./features/contact/contact').then(m => m.Contact)
      },
       {
  path: 'checkout',
  // canActivate: [authGuard],
  loadComponent: () =>
    import('./features/checkout/checkout').then(m => m.Checkout),
},
{
        path: 'cart',
        loadComponent: () => import('./features/cart/cart').then(m => m.Cart)
      },
{
  path: 'orders/:id',
  // canActivate: [authGuard],
  loadComponent: () =>
    import('./features/order/order-detail/order-detail').then(m => m.OrderDetail),
},
{
  path: 'orders',
  // canActivate: [authGuard],
  loadComponent: () =>
    import('./features/order/order-list/order-list').then(m => m.OrderList),
},
      // add when the checkout page exists:
      // { path: 'checkout', canActivate: [authGuard], loadComponent: () => ... },
       {
  path: 'account',
  canActivate: [authGuard],
  loadComponent: () =>
    import('./features/account/account-shell/account-shell').then(m => m.AccountShell),
  children: [
    { path: '', redirectTo: 'profile', pathMatch: 'full' },
    {
      path: 'profile',
      loadComponent: () =>
        import('./features/account/profile/profile').then(m => m.Profile),
    },
       {
        path: 'cart',
        loadComponent: () => import('./features/cart/cart').then(m => m.Cart)
      },
    {
      path: 'orders',
      loadComponent: () =>
        import('./features/order/order-list/order-list').then(m => m.OrderList),
    },
    {
      path: 'orders/:id',
      loadComponent: () =>
        import('./features/order/order-detail/order-detail').then(m => m.OrderDetail),
    },
    {
      path: 'wishlist',
      loadComponent: () =>
        import('./features/account/wishlist/wishlist').then(m => m.Wishlist),
    },
    {
      path: 'addresses',
      loadComponent: () =>
        import('./features/account/addresses/addresses').then(m => m.Addresses),
    },
    {
      path: 'settings',
      loadComponent: () =>
        import('./features/account/settings/settings').then(m => m.Settings),
    },
  ],
},
      { path: '**', redirectTo: '' }
    ]
  },
 
];
