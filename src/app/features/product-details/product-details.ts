import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { RouterLink, ActivatedRoute, Router, Params } from '@angular/router';
import { MessageService, MenuItem } from 'primeng/api';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PopoverModule } from 'primeng/popover';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TabsModule } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { map, switchMap, startWith, of } from 'rxjs';
import { CartService } from '../../core/service/cart.service';
import { ShopService } from '../../core/service/shop.service';
import { Product, ProductVariant, Review, SpecRow } from '../../shared/models/shop.models';
import { discountPercent } from '../../shared/product.utils';
import { StarRating } from '../../shared/star-rating/star-rating';
import { ProductGrid } from '../../shared/product-grid/product-grid';
import { ReviewCard } from '../components/review-card/review-card';
import { QuantityStepper } from '../components/quantity-stepper/quantity-stepper';
import { ColorSwatches } from '../components/color-swatches/color-swatches';
import { ImageGallery } from '../components/image-gallery/image-gallery';

import { PRICING } from '../../shared/pricing';
import { MoneyPipe } from '../../shared/pipes/money-pipe';
import { WishlistService } from '../../core/service/wishlist.service';


type TabId = 'description' | 'specifications' | 'reviews';
const TABS: TabId[] = ['description', 'specifications', 'reviews'];

type ReviewSort = 'recent' | 'highest' | 'lowest' | 'helpful';
const REVIEW_SORTS: { label: string; value: ReviewSort }[] = [
  { label: 'Most Recent',   value: 'recent' },
  { label: 'Highest rated', value: 'highest' },
  { label: 'Lowest rated',  value: 'lowest' },
  { label: 'Most helpful',  value: 'helpful' }
];
const REVIEWS_PER_STEP = 5;
const FREE_SHIPPING_FROM = PRICING.freeShippingFrom;
const MAX_QTY = 10;

const REGION_BY_FIRST_DIGIT: Record<string, string> = {
  '1': 'Delhi / North', '2': 'Uttar Pradesh', '3': 'Gujarat / Rajasthan', '4': 'Maharashtra',
  '5': 'Karnataka / Telangana', '6': 'Tamil Nadu / Kerala', '7': 'West Bengal', '8': 'Bihar / Jharkhand'
};
const METRO_BY_PREFIX: Record<string, string> = {
  '110': 'New Delhi', '400': 'Mumbai', '411': 'Pune', '500': 'Hyderabad',
  '560': 'Bengaluru', '600': 'Chennai', '700': 'Kolkata', '380': 'Ahmedabad'
};

/** Mock estimate: 3-5 days to start, plus a 3-day window. Replace with a real shipping API. */
function deliveryRange(zip: string): { from: Date; to: Date } {
  const start = 3 + ((Number(zip[0]) || 0) % 3);
  const from = new Date(); from.setDate(from.getDate() + start);
  const to = new Date();   to.setDate(to.getDate() + start + 3);
  return { from, to };
}

@Component({
  selector: 'app-product-details',
  imports: [  DatePipe, DecimalPipe, FormsModule, RouterLink,
    BreadcrumbModule, ButtonModule, InputTextModule, PopoverModule, SelectModule,
    SkeletonModule, TabsModule, TagModule, ToastModule,
    ColorSwatches, ImageGallery,
    QuantityStepper, ReviewCard, StarRating,MoneyPipe],
     providers: [MessageService],
  templateUrl: './product-details.html',
  styleUrl: './product-details.scss',
})
export class ProductDetails {
    private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly shop = inject(ShopService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(MessageService);
  private readonly title = inject(Title);
  readonly wishlist = inject(WishlistService);

  private readonly tabsAnchor = viewChild<ElementRef<HTMLElement>>('tabsAnchor');

  readonly homeItem: MenuItem = { label: 'Home', routerLink: '/' };
  readonly reviewSorts = REVIEW_SORTS;
  readonly freeShippingFrom = FREE_SHIPPING_FROM;

  // ---- data ------------------------------------------------------------------
  private readonly id$ = this.route.paramMap.pipe(map(m => Number(m.get('id'))));

  /** null = loading, 'missing' = not found */
  private readonly state = toSignal(
    this.id$.pipe(
      switchMap(id => this.shop.getProductById(id).pipe(
        map(p => p ?? ('missing' as const)),
        startWith(null)
      ))
    ),
    { initialValue: null as Product | 'missing' | null }
  );

  readonly product = computed(() => {
    const s = this.state();
    return s && s !== 'missing' ? s : null;
  });
  readonly notFound = computed(() => this.state() === 'missing');

  readonly categories = toSignal(this.shop.getCategories(), { initialValue: [] });
  readonly reviews = toSignal(
    this.id$.pipe(switchMap(id => this.shop.getReviews(id))),
    { initialValue: [] as Review[] }
  );
  readonly related = toSignal(
    toObservable(this.product).pipe(
      switchMap(p => (p ? this.shop.getRelatedProducts(p, 4) : of([] as Product[])))
    ),
    { initialValue: [] as Product[] }
  );

  // ---- URL state (?color=navy&tab=reviews) -------------------------------------
  private readonly colorParam = toSignal(
    this.route.queryParamMap.pipe(map(m => m.get('color'))),
    { initialValue: this.route.snapshot.queryParamMap.get('color') }
  );
  readonly tab = toSignal(
    this.route.queryParamMap.pipe(map(m => {
      const t = m.get('tab') as TabId | null;
      return t && TABS.includes(t) ? t : 'description';
    })),
    { initialValue: 'description' as TabId }
  );

  // ---- derived -----------------------------------------------------------------
  readonly variants = computed(() => this.product()?.variants ?? []);
readonly variant = computed<ProductVariant | null>(() => {
  const list = this.variants();
  return list.find(v => v.id === this.colorParam()) ?? list[0] ?? null;
});

  readonly images = computed(() => {
    const p = this.product();
    if (!p) return [];
    const v = this.variant();
    if (v?.images?.length) return v.images;
    return p.images?.length ? p.images : [p.image];
  });

  readonly inStock = computed(() => {
    const p = this.product();
    if (!p) return false;
    return this.variant()?.inStock ?? p.inStock;
  });
  readonly lowStock = computed(() => {
    const stock = this.product()?.stock;
    return this.inStock() && stock !== undefined && stock <= 5;
  });
  readonly maxQty = computed(() => Math.min(MAX_QTY, this.product()?.stock ?? MAX_QTY));

  readonly quantity = linkedSignal<number>(() => {
    this.product(); this.variant();   // reset when the product or color changes
    return 1;
  });

  readonly discount = computed(() => {
    const p = this.product();
    return p ? discountPercent(p) : 0;
  });

  readonly specs = computed<SpecRow[]>(() => {
    const s = this.product()?.specs;
    if (!s) return [];
    return Array.isArray(s) ? s : Object.entries(s).map(([label, value]) => ({ label, value }));
  });

  readonly breadcrumb = computed<MenuItem[]>(() => {
    const p = this.product();
    if (!p) return [];
    const categoryLabel =
      p.categoryPath?.[0] ?? this.categories().find(c => c.id === p.category)?.label ?? 'Shop';
    return [
      { label: categoryLabel, routerLink: '/shop', queryParams: { category: p.category } },
      ...(p.categoryPath?.slice(1) ?? []).map(label => ({ label })),
      { label: p.name }
    ];
  });

  // delivery
  readonly zip = signal('600001');
  readonly zipDraft = signal('600001');
  readonly zipValid = computed(() => /^\d{6}$/.test(this.zipDraft()));
  readonly city = computed(() => METRO_BY_PREFIX[this.zip().slice(0, 3)] ?? REGION_BY_FIRST_DIGIT[this.zip()[0]] ?? '');
  readonly eta = computed(() => deliveryRange(this.zip()));
  readonly freeShipping = computed(() => (this.product()?.price ?? 0) * this.quantity() >= FREE_SHIPPING_FROM);

  // reviews
  readonly reviewSort = signal<ReviewSort>('recent');
  readonly visibleCount = linkedSignal<Product | null, number>({
    source: this.product,
    computation: () => REVIEWS_PER_STEP
  });
  readonly sortedReviews = computed(() => {
    const list = [...this.reviews()];
    switch (this.reviewSort()) {
      case 'highest': return list.sort((a, b) => b.rating - a.rating || a.daysAgo - b.daysAgo);
      case 'lowest':  return list.sort((a, b) => a.rating - b.rating || a.daysAgo - b.daysAgo);
      case 'helpful': return list.sort((a, b) => b.helpful - a.helpful);
      default:        return list.sort((a, b) => a.daysAgo - b.daysAgo);
    }
  });
  readonly visibleReviews = computed(() => this.sortedReviews().slice(0, this.visibleCount()));
  readonly hasMoreReviews = computed(() => this.sortedReviews().length > this.visibleCount());

  readonly trustBadges = computed(() => [
    { icon: 'pi pi-shield', title: this.product()?.warranty ?? '1 Year Warranty', text: 'Quality assured' },
    { icon: 'pi pi-history', title: '30-Day Returns', text: 'Hassle-free returns' },
    { icon: 'pi pi-lock', title: 'Secure Checkout', text: '100% protected' }
  ]);

  constructor() {
    effect(() => {
      const p = this.product();
      if (p) this.title.setTitle(`${p.name} | ShopHub`);
    });
  }

  // ---- URL updates ---------------------------------------------------------------
  private setQuery(params: Params): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  onColor(id: string): void { this.setQuery({ color: id }); }

  onTab(value: string | number | undefined): void {
    this.setQuery({ tab: value && value !== 'description' ? value : null });
  }

  showReviews(): void {
    this.setQuery({ tab: 'reviews' });
    setTimeout(() => this.tabsAnchor()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  // ---- actions ----------------------------------------------------------------------
  addToCart(): boolean {
    const p = this.product();
    if (!p || !this.inStock()) return false;
    const v = this.variant();
    this.cart.add(p, this.quantity(), v ? { id: v.id, label: v.label } : undefined);
    return true;
  }

  onAddToCart(): void {
    if (this.addToCart()) {
      this.toast.add({
        severity: 'success', summary: 'Added to cart',
        detail: `${this.quantity()} × ${this.product()!.name}`, life: 2500
      });
    }
  }

  onBuyNow(): void {
    if (this.addToCart()) this.router.navigate(['/checkout']);
  }

  onToggleWishlist(): void {
    const p = this.product();
    if (!p) return;
     const added = this.wishlist.toggle(p);
    this.toast.add({
      severity: 'info', summary: added ? 'Saved to wishlist' : 'Removed from wishlist',
      detail: p.name, life: 2000
    });
  }

  async onShare(): Promise<void> {
    const p = this.product();
    if (!p) return;
    const url = window.location.href;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try { await navigator.share({ title: p.name, url }); } catch { /* user cancelled */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      this.toast.add({ severity: 'success', summary: 'Link copied', life: 2000 });
    } catch {
      this.toast.add({ severity: 'warn', summary: 'Could not copy the link', detail: url, life: 4000 });
    }
  }

  applyZip(): boolean {
    if (!this.zipValid()) return false;
    this.zip.set(this.zipDraft());
    return true;
  }

  loadMoreReviews(): void { this.visibleCount.update(n => n + REVIEWS_PER_STEP); }

  onReport(): void {
    this.toast.add({ severity: 'info', summary: 'Thanks', detail: 'We will review this report.', life: 2500 });
  }}
