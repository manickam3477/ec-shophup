
import { inject, Injectable } from '@angular/core';
import { Observable, of, delay, shareReplay, map } from 'rxjs';

import { CategoryId, Category, HeroSlide, Product, ProductQuery, ProductPage, Facets, PAGE_SIZE, Review } from '../../shared/models/shop.models';
import { CATEGORIES, HERO_SLIDES } from '../../data/home.mock';
import { HttpClient } from '@angular/common/http';
import { discountPercent } from '../../shared/product.utils';

@Injectable({
  providedIn: 'root',
})
export class ShopService {
 private readonly http = inject(HttpClient);

  // JSON files are loaded once and cached.
  private readonly products$ = this.http
    .get<Product[]>('assets/data/products.json')
    .pipe(shareReplay(1));

  private readonly categories$ = this.http
    .get<Category[]>('assets/data/categories.json')
    .pipe(shareReplay(1));

  private readonly reviews$ = this.http
    .get<Review[]>('assets/data/reviews.json')
    .pipe(shareReplay(1));

  getHeroSlides(): Observable<HeroSlide[]> {
    return of(HERO_SLIDES).pipe(delay(300));
  }

  getCategories(): Observable<Category[]> {
    return this.categories$;
  }

  getFeaturedProducts(category?: CategoryId): Observable<Product[]> {
    return this.products$.pipe(
      map(all => all.filter(p => p.featured && (!category || p.category === category)))
    );
  }

  getProductById(id: number): Observable<Product | undefined> {
    return this.products$.pipe(map(list => list.find(p => p.id === id)), delay(200));
  }

  getRelatedProducts(product: Product, limit = 4): Observable<Product[]> {
    return this.products$.pipe(
      map(list => list.filter(p => p.category === product.category && p.id !== product.id).slice(0, limit))
    );
  }

  getReviews(productId: number): Observable<Review[]> {
    return this.reviews$.pipe(map(list => list.filter(r => r.productId === productId)), delay(200));
  }

  /** Filter + sort + page, all in memory. Swap for an HTTP call later. */
  getProducts(query: ProductQuery): Observable<ProductPage> {
    return this.products$.pipe(
      map(all => runQuery(all, query)),
      delay(300)               // lets you see the skeleton state
    );
  }
  
}

// ------------------------------------------------------------------

function runQuery(all: Product[], q: ProductQuery): ProductPage {
  // 1. base set (category + search) - facet counts are built from this
  const text = q.q?.trim().toLowerCase();
  const base = all.filter(p =>
    (!q.category || p.category === q.category) &&
    (!text || p.name.toLowerCase().includes(text) || (p.brand ?? '').toLowerCase().includes(text))
  );

  // 2. sidebar filters
  const filtered = base.filter(p => matchesFilters(p, q));

  // 3. sort
  const sorted = [...filtered].sort(comparator(q.sort));

  // 4. page (clamped)
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, q.page), pages);
  const items = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return { items, total: sorted.length, page, facets: buildFacets(base) };
}

function matchesFilters(p: Product, q: ProductQuery): boolean {
  if (q.minPrice !== undefined && p.price < q.minPrice) return false;
  if (q.maxPrice !== undefined && p.price > q.maxPrice) return false;
  if (q.minRating !== undefined && p.rating < q.minRating) return false;
  if (q.minDiscount !== undefined && discountPercent(p) < q.minDiscount) return false;

  const stock = q.availability ?? [];
  if (stock.length === 1) {
    return stock[0] === 'in' ? p.inStock : !p.inStock;
  }
  return true; // none or both selected = no stock filter
}

function comparator(sort: ProductQuery['sort']): (a: Product, b: Product) => number {
  switch (sort) {
    case 'price-asc':  return (a, b) => a.price - b.price;
    case 'price-desc': return (a, b) => b.price - a.price;
    case 'rating':     return (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount;
    case 'newest':     return (a, b) => b.createdAt.localeCompare(a.createdAt);
    default:           return (a, b) => b.reviewCount - a.reviewCount; // relevance ~ popularity
  }
}

function buildFacets(list: Product[]): Facets {
  const count = (fn: (p: Product) => boolean) => list.filter(fn).length;
  const prices = list.map(p => p.price);
  return {
    priceMin: prices.length ? Math.min(...prices) : 0,
    priceMax: prices.length ? Math.max(...prices) : 0,
    rating:   { 4: count(p => p.rating >= 4), 3: count(p => p.rating >= 3), 2: count(p => p.rating >= 2) },
    stock:    { in: count(p => p.inStock), out: count(p => !p.inStock) },
    discount: { 50: count(p => discountPercent(p) >= 50), 25: count(p => discountPercent(p) >= 25), 10: count(p => discountPercent(p) >= 10) }
  };
  // admin
  
}
