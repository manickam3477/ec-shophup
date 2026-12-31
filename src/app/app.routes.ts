import { Routes } from '@angular/router';

import { ShellComponent } from './shell/shell-component/shell-component';
import { adminGuard, authGuard, guestGuard } from './core/auth/auth-guard';

export const routes: Routes = [
  // --- auth pages: no header or footer ---
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
  },
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-shell/admin-shell').then((m) => m.AdminShell),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/admin/admin-dahsboard/admin-dahsboard').then((m) => m.AdminDahsboard),
      },
       {
        path: 'orders',
        loadComponent: () =>
          import('./features/admin/admin-orders/admin-orders').then((m) => m.AdminOrders),
      },
      {
  path: 'orders/:id',
  loadComponent: () =>
    import('./features/admin/admin-order-detail/admin-order-detail').then(
      m => m.AdminOrderDetail
    ),
},
      {
  path: 'products',
  loadComponent: () =>
    import('./features/admin/admin-products/admin-products').then(m => m.AdminProducts),
},
      // orders, products, categories, customers, coupons and settings are added one by one
      { path: '**', redirectTo: '' },
    ],
  },
  // --- shop pages: header + footer ---
  {
    path: '',
    component: ShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/landing-page/landing-page').then((m) => m.LandingPage),
      },
      { path: 'shop', loadComponent: () => import('./features/shop/shop').then((m) => m.Shop) },
      {
        path: 'products/:id',
        loadComponent: () =>
          import('./features/product-details/product-details').then((m) => m.ProductDetails),
      },
      {
        path: 'contact',
        loadComponent: () => import('./features/contact/contact').then((m) => m.Contact),
      },
      { path: 'cart', loadComponent: () => import('./features/cart/cart').then((m) => m.Cart) },

      // signed-in only
      {
        path: 'checkout',
        canActivate: [authGuard],
        loadComponent: () => import('./features/checkout/checkout').then((m) => m.Checkout),
      },
      { path: 'orders', redirectTo: 'account/orders', pathMatch: 'full' },
      { path: 'orders/:id', redirectTo: 'account/orders/:id' },
      {
        path: 'account',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/account/account-shell/account-shell').then((m) => m.AccountShell),
        children: [
          { path: '', redirectTo: 'profile', pathMatch: 'full' },
          {
            path: 'profile',
            loadComponent: () =>
              import('./features/account/profile/profile').then((m) => m.Profile),
          },
          {
            path: 'orders',
            loadComponent: () =>
              import('./features/order/order-list/order-list').then((m) => m.OrderList),
          },
          {
            path: 'orders/:id',
            loadComponent: () =>
              import('./features/order/order-detail/order-detail').then((m) => m.OrderDetail),
          },
          {
            path: 'wishlist',
            loadComponent: () =>
              import('./features/account/wishlist/wishlist').then((m) => m.Wishlist),
          },
          {
            path: 'addresses',
            loadComponent: () =>
              import('./features/account/addresses/addresses').then((m) => m.Addresses),
          },
          {
            path: 'settings',
            loadComponent: () =>
              import('./features/account/settings/settings').then((m) => m.Settings),
          },
        ],
      },

      // { path: '**', redirectTo: '' },
    ],
  },
];
