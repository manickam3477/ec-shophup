
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { SkeletonModule } from 'primeng/skeleton';
import { Product } from '../models/shop.models';
import { ProductCard } from '../product-card/product-card';
@Component({
  selector: 'app-product-grid',
  imports: [ProductCard,SkeletonModule],
  templateUrl: './product-grid.html',
  styleUrl: './product-grid.scss',
})
export class ProductGrid {
readonly products = input<Product[]>([]);
  readonly loading = input(false);
  readonly wishlist = input<ReadonlySet<number>>(new Set());
  readonly minCardWidth = input('260px');
  readonly skeletonCount = input(8);
  readonly emptyMessage = input('No products found. Try another category.');

  readonly addToCart = output<Product>();
readonly toggleWishlist = output<Product>();

  readonly skeletons = computed(() => Array.from({ length: this.skeletonCount() }, (_, i) => i));
}
