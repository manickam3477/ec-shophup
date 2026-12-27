import { Component, inject } from '@angular/core';
import { AuthService } from '../../../core/service/auth.service';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-account-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './account-shell.html',
  styleUrl: './account-shell.scss',
})
export class AccountShell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly navItems = [
    { label: 'Profile', route: '/account/profile', icon: 'pi pi-user' },
// { label: 'Cartlist', icon: 'pi pi-box', route: '/account/cart'},
    { label: 'Wishlist', route: '/account/wishlist', icon: 'pi pi-heart' },
        { label: 'Orders', route: '/account/orders', icon: 'pi pi-box' },
    { label: 'Addresses', route: '/account/addresses', icon: 'pi pi-map-marker' },
    { label: 'Settings', route: '/account/settings', icon: 'pi pi-cog' },
  ];

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
