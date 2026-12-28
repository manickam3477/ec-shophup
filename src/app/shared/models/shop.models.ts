export type CategoryId = 'electronics' | 'fashion' | 'home' | 'beauty' | 'sports';
export const CATEGORY_IDS: CategoryId[] = ['electronics', 'fashion', 'home', 'beauty', 'sports'];

export interface Category { id: CategoryId; label: string; icon?: string; }

export interface Product {
  id: number;
  name: string;
  brand?: string;
  category: CategoryId;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  featured: boolean;
  image: string;
  createdAt: string;

  // ---- optional detail-page fields (all have fallbacks) ----
  description?: string;
  images?: string[];
  variants?: ProductVariant[];
  specs?: SpecRow[] | Record<string, string>;
  categoryPath?: string[];       // e.g. ['Electronics', 'Audio', 'Headphones']
  warranty?: string;             // e.g. '1 Year Warranty'
  stock?: number;                // units left
  hsn?:any;
}

export interface ProductVariant {
  id: string;                    // used in the URL: ?color=navy
  label: string;                 // 'Midnight Black'
  color: string;                 // css color for the swatch
  images?: string[];
  inStock?: boolean;
}

export interface SpecRow { label: string; value: string; }

export interface Review {
  id: number;
  productId: number;
  author: string;
  rating: number;
  title: string;
  body: string;
  daysAgo: number;               // keeps mock dates fresh
  verified: boolean;
  helpful: number;
}

export type SortKey = 'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'newest';
export type StockOption = 'in' | 'out';

/** The values controlled by the filter sidebar. */
export interface FilterValue {
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  availability?: StockOption[];
  minDiscount?: number;
}

export interface ProductQuery extends FilterValue {
  category?: CategoryId;
  q?: string;
  sort: SortKey;
  page: number;          // 1-based
}

/** Counts shown in brackets, e.g. "4★ & above (82)". */
export interface Facets {
  priceMin: number;
  priceMax: number;
  rating: Record<number, number>;
  stock: { in: number; out: number };
  discount: Record<number, number>;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  facets: Facets;
}

export const PAGE_SIZE = 10;

export interface HeroSlide {
  id: number; title: string; highlight: string; subtitle: string;
  description: string; ctaLabel: string; ctaLink: string; image: string;
}
export interface FeatureItem { icon: string; label: string; }
export interface FooterColumn { title: string; links: { label: string; route: string }[]; }