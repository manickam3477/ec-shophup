import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ShopService } from '../../core/service/shop.service';
import { CategoryId, Product } from '../../shared/models/shop.models';
import { FEATURES } from '../../data/home.mock';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CarouselModule } from 'primeng/carousel';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ToastModule } from 'primeng/toast';
import { ProductGrid } from '../../shared/product-grid/product-grid';
import { CartService } from '../../core/service/cart.service';
import { WishlistService } from '../../core/service/wishlist.service';
@Component({
  selector: 'app-landing-page',
imports: [
    FormsModule, RouterLink,
    ButtonModule, CarouselModule, SelectButtonModule, ToastModule,
    ProductGrid
  ],
  providers: [MessageService],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.scss',
})
export class LandingPage {
   private readonly shop = inject(ShopService);
  private readonly toast = inject(MessageService);
private readonly cart = inject(CartService);
private readonly wishlistService = inject(WishlistService);

  readonly slides = toSignal(this.shop.getHeroSlides(), { initialValue: [] });
  readonly categories = toSignal(this.shop.getCategories(), { initialValue: [] });
  /** null = still loading */
  readonly products = toSignal<Product[] | null>(this.shop.getFeaturedProducts(), { initialValue: null });
  readonly features = FEATURES;

  readonly selectedCategory = signal<CategoryId | null>(null);
// Derived Set of IDs for <app-product-grid [wishlist]="wishlistIds()">
readonly wishlistIds = computed<ReadonlySet<number>>(
  () => new Set(this.wishlistService.items().map(p => Number(p.id)))
);
  readonly loading = computed(() => this.products() === null);

  readonly visibleProducts = computed(() => {
    const all = this.products() ?? [];
    const cat = this.selectedCategory();
    return cat ? all.filter(p => p.category === cat) : all;
  });

  onCategoryChange(id: CategoryId | null): void {
    this.selectedCategory.set(id);
  }
onAddToCart(product: Product): void {
  if (!product.inStock) return;
  this.cart.add(product, 1);
  this.toast.add({
    severity: 'success',
    summary: 'Added to cart',
    detail: product.name,
    life: 2500
  });
}

onToggleWishlist(product: Product): void {
const added = this.wishlistService.toggle(product);
  this.toast.add({
    severity: 'info',
    summary: added ? 'Saved to wishlist' : 'Removed from wishlist',
    detail: product.name,
    life: 2000,
  });
}
}
