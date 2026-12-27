// core/data/home.mock.ts

import { Category, FeatureItem, FooterColumn, HeroSlide, Product } from "../shared/models/shop.models";


export const CATEGORIES: Category[] = [
  { id: 'electronics', label: 'Electronics' },
  { id: 'fashion',     label: 'Fashion' },
  { id: 'home',        label: 'Home' },
  { id: 'beauty',      label: 'Beauty' },
  { id: 'sports',      label: 'Sports' }
];

// export const PRODUCTS: Product[] = [
//   { id: 1, name: 'Wireless Headphones', price: 49, oldPrice: 59, rating: 4.5, reviewCount: 324, category: 'electronics', image: 'assets/products/product_1.png' },
//   { id: 2, name: 'Everyday Backpack',   price: 29, rating: 4.5, reviewCount: 188, category: 'fashion',      image: 'assets/products/product_1.png' },
//   { id: 3, name: 'Smart Watch',         price: 35, rating: 4.5, reviewCount: 512, category: 'electronics', image: 'assets/products/product_1.png' },
//   { id: 4, name: 'Cotton T-Shirt',      price: 19, rating: 4.5, reviewCount: 287, category: 'fashion',      image: 'assets/products/product_1.png' },
//   { id: 5, name: 'Portable Speaker',    price: 39, rating: 4.5, reviewCount: 421, category: 'electronics', image: 'assets/products/product_1.png' },
//   { id: 6, name: 'Ceramic Mug',         price: 12, rating: 4.5, reviewCount: 118, category: 'home',         image: 'assets/products/product_1.png' },
//   { id: 7, name: 'Running Shoes',       price: 59, rating: 4.5, reviewCount: 196, category: 'sports',       image: 'assets/products/product_1.png' },
//   { id: 8, name: 'Desk Lamp',           price: 24, rating: 4.5, reviewCount: 143, category: 'home',         image: 'assets/products/product_1.png' }
// ];

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 1,
    title: 'ShopHub',
    highlight: 'Essentials',
    subtitle: 'Everyday finds. Exceptional value.',
    description: 'Discover top electronics, home essentials, fashion and more, all in one place.',
    ctaLabel: 'Shop now',
    ctaLink: '/shop',
    image: 'assets/hero/hero-1.png'
  },
  {
    id: 2,
    title: 'New',
    highlight: 'Arrivals',
    subtitle: 'Fresh styles every week.',
    description: 'Check out the latest in fashion and sports gear.',
    ctaLabel: 'Explore',
    ctaLink: '/shop?category=fashion',
    image: 'assets/hero/hero-1.png'
  },
  {
    id: 3,
    title: 'Home',
    highlight: 'Comforts',
    subtitle: 'Make your space yours.',
    description: 'Lighting, kitchenware and decor at friendly prices.',
    ctaLabel: 'Browse home',
    ctaLink: '/shop?category=home',
    image: 'assets/hero/hero-1.png'
  }
];

export const FEATURES: FeatureItem[] = [
  { icon: 'pi pi-truck',      label: 'Free delivery' },
  { icon: 'pi pi-lock',       label: 'Secure payment' },
  { icon: 'pi pi-replay',     label: 'Easy returns' },
  { icon: 'pi pi-headphones', label: '24/7 support' }
];

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: 'Quick links',
    links: [
      { label: 'Home',    route: '/' },
      { label: 'Shop',    route: '/shop' },
      { label: 'About',   route: '/about' },
      { label: 'Contact', route: '/contact' }
    ]
  },
  {
    title: 'Customer service',
    links: [
      { label: 'FAQ',      route: '/faq' },
      { label: 'Shipping', route: '/shipping' },
      { label: 'Returns',  route: '/returns' },
      { label: 'Privacy',  route: '/privacy' },
      { label: 'Terms',    route: '/terms' }
    ]
  }
];

export const CONTACT = {
  email: 'hello@shophub.example',
  socials: [
    { icon: 'pi pi-instagram', url: '#', label: 'Instagram' },
    { icon: 'pi pi-facebook',  url: '#', label: 'Facebook' },
    { icon: 'pi pi-youtube',   url: '#', label: 'YouTube' },
    { icon: 'pi pi-twitter',   url: '#', label: 'X' },
    { icon: 'pi pi-linkedin',  url: '#', label: 'LinkedIn' }
  ]
};

export const PAYMENT_METHODS = ['Visa', 'Mastercard', 'UPI', 'Cash on Delivery'];