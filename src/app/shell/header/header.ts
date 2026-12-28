import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MenuItem } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { MenubarModule } from 'primeng/menubar';
import { OverlayBadgeModule } from 'primeng/overlaybadge';
import { CATEGORIES } from '../../data/home.mock';
import { CartService } from '../../core/service/cart.service';
import { AuthService } from '../../core/service/auth.service';
import { MenuModule } from 'primeng/menu';
import { WishlistService } from '../../core/service/wishlist.service';

@Component({
  selector: 'app-header',
  imports: [
    FormsModule,
    RouterLink,
    MenubarModule,
    ButtonModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    OverlayBadgeModule,
    MenuModule
  ],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
   private readonly router = inject(Router);
  private readonly cart = inject(CartService);

  readonly cartCount = this.cart.count;
  readonly hasItems = computed(() => this.cartCount() > 0);
  readonly query = signal('');
readonly wishlist = inject(WishlistService);
  private readonly auth = inject(AuthService);
  readonly user = this.auth.user;
  readonly wishlistCount = this.wishlist.count;
  readonly firstName = computed(() => this.user()?.name.split(' ')[0] ?? '');
  readonly accountItems: MenuItem[] = [
 { label: 'Profile', icon: 'pi pi-user', routerLink: '/account/profile' },
//  { label: 'Cartlist', icon: 'pi pi-box', routerLink: '/account/cart'},
  { label: 'Orders', icon: 'pi pi-box', routerLink: '/account/orders' },
  {
  label: this.wishlist.count() > 0
      ? `Wishlist (${this.wishlist.count()})`
      : 'Wishlist',
    icon: 'pi pi-heart',
    routerLink: '/account/wishlist',
  },
  { label: 'Addresses', icon: 'pi pi-map-marker', routerLink: '/account/addresses' },
  { label: 'Settings', icon: 'pi pi-cog', routerLink: '/account/settings' },
  { separator: true },
  {
    label: 'Logout',
    icon: 'pi pi-sign-out',
    command: () => {
      this.auth.logout();
      this.router.navigate(['/']);
    },
  },
  ];

  goTo(path: string): void {  
    this.router.navigateByUrl(path);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }

  readonly menuItems: MenuItem[] = [
    { label: 'Home', routerLink: '/' },
    { label: 'Shop', routerLink: '/shop' },
    // {
    //   label: 'Categories',
    //   items: CATEGORIES.map(c => ({
    //     label: c.label,
    //     routerLink: '/shop',
    //     queryParams: { category: c.id }
    //   }))
    // }
       { label: 'Contact', routerLink: '/contact' },
  ];

  search(): void {
    const q = this.query().trim();
    if (q) {
      this.router.navigate(['/shop'], { queryParams: { q } });
    }
  }}
