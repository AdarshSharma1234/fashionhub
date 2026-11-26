
import { Routes } from '@angular/router';

import { CustomerLayoutComponent } from './layouts/customer-layout/customer-layout.component';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';

import {
  authGuard,
  adminGuard,
  guestGuard
} from './core/guards/auth.guard';

export const routes: Routes = [
  // ================= CUSTOMER ROUTES =================
  {
    path: '',
    component: CustomerLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./modules/home/home.component')
            .then(m => m.HomeComponent)
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./modules/products/product-list/product-list.component')
            .then(m => m.ProductListComponent)
      },
      {
        path: 'products/:id',
        loadComponent: () =>
          import('./modules/products/product-detail/product-detail.component')
            .then(m => m.ProductDetailComponent)
      },
      {
        path: 'cart',
        loadComponent: () =>
          import('./modules/cart/cart.component')
            .then(m => m.CartComponent),
        canActivate: [authGuard]
      },
      {
        path: 'checkout',
        loadComponent: () =>
          import('./modules/checkout/checkout.component')
            .then(m => m.CheckoutComponent),
        canActivate: [authGuard]
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./modules/orders/orders.component')
            .then(m => m.OrdersComponent),
        canActivate: [authGuard]
      },
      {
        path: 'orders/:id',
        loadComponent: () =>
          import('./modules/orders/order-detail/order-detail.component')
            .then(m => m.OrderDetailComponent),
        canActivate: [authGuard]
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./modules/profile/profile.component')
            .then(m => m.ProfileComponent),
        canActivate: [authGuard]
      },
      {
        path: 'wishlist',
        loadComponent: () =>
          import('./modules/wishlist/wishlist.component')
            .then(m => m.WishlistComponent),
        canActivate: [authGuard]
      }
    ]
  },

  // ================= AUTH ROUTES =================
  {
    path: 'auth',
    component: AuthLayoutComponent,
    canActivate: [guestGuard],
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./modules/auth/login/login.component')
            .then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./modules/auth/register/register.component')
            .then(m => m.RegisterComponent)
      },
      {
        path: 'forgot-password',
        loadComponent: () =>
          import('./modules/auth/forgot-password/forgot-password.component')
            .then(m => m.ForgotPasswordComponent)
      },
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      }
    ]
  },

  // ================= ADMIN ROUTES =================
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard, adminGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./admin/dashboard/admin-dashboard.component')
            .then(m => m.AdminDashboardComponent)
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./admin/products/admin-products.component')
            .then(m => m.AdminProductsComponent)
      },
      {
        path: 'products/add',
        loadComponent: () =>
          import('./admin/products/add-product/add-product.component')
            .then(m => m.AddProductComponent)
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./admin/orders/admin-orders.component')
            .then(m => m.AdminOrdersComponent)
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./admin/users/admin-users.component')
            .then(m => m.AdminUsersComponent)
      },
      {
        path: 'payments',
        loadComponent: () =>
          import('./admin/payments/admin-payments.component')
            .then(m => m.AdminPaymentsComponent)
      }
    ]
  },

  // ================= FALLBACK ROUTE =================
  {
    path: '**',
    redirectTo: ''
  }
];
