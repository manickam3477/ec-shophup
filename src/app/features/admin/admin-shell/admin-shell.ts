import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';
import { AuthService } from '../../../core/service/auth.service';
import { MenuItem } from 'primeng/api';

@Component({
  selector: 'app-admin-shell',
imports: [RouterOutlet, RouterLink, RouterLinkActive, ButtonModule, MenuModule],
  templateUrl: './admin-shell.html',
  styleUrl: './admin-shell.scss',
})
export class AdminShell {
   private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly user = this.auth.user;

  readonly nav = [
    { label: 'Dashboard',  icon: 'pi pi-home',         link: '/admin', exact: true },
    { label: 'Orders',     icon: 'pi pi-shopping-bag', link: '/admin/orders', exact: false },
    { label: 'Products',   icon: 'pi pi-box',          link: '/admin/products', exact: false },
    { label: 'Categories', icon: 'pi pi-tags',         link: '/admin/categories', exact: false },
    { label: 'Customers',  icon: 'pi pi-users',        link: '/admin/customers', exact: false },
    { label: 'Coupons',    icon: 'pi pi-ticket',       link: '/admin/coupons', exact: false },
    { label: 'Settings',   icon: 'pi pi-cog',          link: '/admin/settings', exact: false }
  ];
readonly menu: MenuItem[] = [
    { label: 'View store', icon: 'pi pi-external-link', routerLink: '/' },
    { separator: true },
    { label: 'Logout', icon: 'pi pi-sign-out', command: () => this.logout() }
  ];

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }
}
