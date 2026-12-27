
import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Params, Router } from '@angular/router';
import { map, startWith, switchMap } from 'rxjs';
import { MenuItem, MessageService } from 'primeng/api';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { ButtonModule } from 'primeng/button';
import { DrawerModule } from 'primeng/drawer';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { ShopService } from '../../core/service/shop.service';
import { CartService } from '../../core/service/cart.service';
import { ProductGrid } from '../../shared/product-grid/product-grid';
import { ProductFilter } from '../components/product-filter/product-filter';
import { CATEGORY_IDS, CategoryId, Facets, FilterValue, PAGE_SIZE, Product, ProductPage, ProductQuery, SortKey, StockOption } from '../../shared/models/shop.models';
import { CategoryTab } from '../components/category-tab/category-tab';
import { WishlistService } from '../../core/service/wishlist.service';


const SORT_OPTIONS: { label: string; value: SortKey }[] = [
  { label: 'Relevance',          value: 'relevance' },
  { label: 'Price: low to high', value: 'price-asc' },
  { label: 'Price: high to low', value: 'price-desc' },
  { label: 'Top rated',          value: 'rating' },
  { label: 'Newest',             value: 'newest' }
];
const SORT_KEYS = SORT_OPTIONS.map(o => o.value);

/** URL query params -> typed query. The URL is the single source of truth. */
function parseQuery(m: ParamMap): ProductQuery {
  const num = (key: string): number | undefined => {
    const raw = m.get(key);
    const n = raw === null || raw === '' ? NaN : Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };
  const category = m.get('category') as CategoryId | null;
  const sort = m.get('sort') as SortKey | null;
  const stock = (m.get('stock') ?? '').split(',').filter((s): s is StockOption => s === 'in' || s === 'out');

  return {
    category: category && CATEGORY_IDS.includes(category) ? category : undefined,
    q: m.get('q') ?? undefined,
    minPrice: num('minPrice'),
    maxPrice: num('maxPrice'),
    minRating: num('rating'),
    availability: stock.length ? stock : undefined,
    minDiscount: num('discount'),
    sort: sort && SORT_KEYS.includes(sort) ? sort : 'relevance',
    page: Math.max(1, num('page') ?? 1)
  };
}

const FILTER_PARAMS_RESET: Params = {
  minPrice: null, maxPrice: null, rating: null, stock: null, discount: null, page: null
};

@Component({
  selector: 'app-shop',
  imports: [  FormsModule,
    BreadcrumbModule, ButtonModule, DrawerModule, PaginatorModule, SelectModule, ToastModule,
    CategoryTab, ProductGrid, ProductFilter],
      providers: [MessageService],
  templateUrl: './shop.html',
  styleUrl: './shop.scss',
})
export class Shop {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly shop = inject(ShopService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(MessageService);
  private readonly scroller = inject(ViewportScroller);

  readonly pageSize = PAGE_SIZE;
  readonly sortOptions = SORT_OPTIONS;
  readonly homeItem: MenuItem = { label: 'Home', routerLink: '/' };

  readonly categories = toSignal(this.shop.getCategories(), { initialValue: [] });

  readonly query = toSignal(this.route.queryParamMap.pipe(map(parseQuery)), {
    initialValue: parseQuery(this.route.snapshot.queryParamMap)
  });
private readonly wishlistService = inject(WishlistService);

readonly wishlistIds = computed<ReadonlySet<number>>(
  () => new Set(this.wishlistService.items().map(p => Number(p.id)))
);
  /** null while loading */
  readonly result = toSignal(
    this.route.queryParamMap.pipe(
      map(parseQuery),
      switchMap(q => this.shop.getProducts(q).pipe(startWith(null)))
    ),
    { initialValue: null as ProductPage | null }
  );

  /** keep the last facets while a new result loads, so the sidebar does not flicker */
readonly facets = linkedSignal<ProductPage | null, Facets | null>({
  source: this.result,
  computation: (r, previous) => r?.facets ?? previous?.value ?? null
});

  readonly loading = computed(() => this.result() === null);
  readonly items = computed(() => this.result()?.items ?? []);
  readonly total = computed(() => this.result()?.total ?? 0);
  readonly page = computed(() => this.result()?.page ?? this.query().page);

  readonly filterValue = computed<FilterValue>(() => {
    const q = this.query();
    return {
      minPrice: q.minPrice, maxPrice: q.maxPrice, minRating: q.minRating,
      availability: q.availability, minDiscount: q.minDiscount
    };
  });

  readonly categoryLabel = computed(
    () => this.categories().find(c => c.id === this.query().category)?.label
  );

  readonly title = computed(() => {
    const { q } = this.query();
    return q ? `Results for "${q}"` : (this.categoryLabel() ?? 'All products');
  });

  readonly breadcrumb = computed<MenuItem[]>(() => [{ label: this.categoryLabel() ?? 'Shop' }]);

  readonly drawerOpen = signal(false);

  // ---- URL updates -------------------------------------------------------

  private go(params: Params): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge'
    });
  }

  onCategory(id: CategoryId | null): void {
    // facets and price bounds depend on the category, so reset the filters too
    this.go({ category: id, ...FILTER_PARAMS_RESET });
  }

  onSort(sort: SortKey): void {
    this.go({ sort: sort === 'relevance' ? null : sort, page: null });
  }

  onApply(v: FilterValue): void {
    this.go({
      minPrice: v.minPrice ?? null,
      maxPrice: v.maxPrice ?? null,
      rating: v.minRating ?? null,
      stock: v.availability?.join(',') ?? null,
      discount: v.minDiscount ?? null,
      page: null
    });
    this.drawerOpen.set(false);
  }

  onClear(): void {
    this.go(FILTER_PARAMS_RESET);
    this.drawerOpen.set(false);
  }

  onPage(e: PaginatorState): void {
    const page = (e.page ?? 0) + 1;
    this.go({ page: page === 1 ? null : page });
    this.scroller.scrollToPosition([0, 0]);
  }

  // ---- card events -------------------------------------------------------

  onAddToCart(product: Product): void {
    this.cart.add(product);
    this.toast.add({ severity: 'success', summary: 'Added to cart', detail: product.name, life: 2500 });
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
