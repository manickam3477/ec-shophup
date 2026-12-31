import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { ToastModule } from 'primeng/toast';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';
import { AdminProductService } from '../../../core/service/admin-product.service';
import { CategoryId, CATEGORY_IDS, Product } from '../../../shared/models/shop.models';
type StockFilter = 'ALL' | 'IN' | 'OUT';
@Component({
  selector: 'app-admin-products',
 imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    TableModule,
    TagModule,
    DialogModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    TextareaModule,
    ToggleSwitchModule,
    ToastModule,
    MoneyPipe,
  ],
  providers: [MessageService],
  templateUrl: './admin-products.html',
  styleUrl: './admin-products.scss',
})
export class AdminProducts implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(AdminProductService);
  private readonly toast = inject(MessageService);

  readonly allProducts = this.productService.products;

  readonly searchQuery = signal('');
  readonly categoryFilter = signal<'ALL' | CategoryId>('ALL');
  readonly stockFilter = signal<StockFilter>('ALL');

  readonly dialogVisible = signal(false);
  readonly editingId = signal<number | null>(null);

  readonly categoryFilterOptions: { label: string; value: 'ALL' | CategoryId }[] = [
    { label: 'All Categories', value: 'ALL' },
    ...CATEGORY_IDS.map(id => ({ label: id.charAt(0).toUpperCase() + id.slice(1), value: id })),
  ];

  readonly categoryOptions: { label: string; value: CategoryId }[] = CATEGORY_IDS.map(id => ({
    label: id.charAt(0).toUpperCase() + id.slice(1),
    value: id,
  }));

  readonly stockFilterOptions: { label: string; value: StockFilter }[] = [
    { label: 'All Stock', value: 'ALL' },
    { label: 'In Stock', value: 'IN' },
    { label: 'Out of Stock', value: 'OUT' },
  ];

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    brand: [''],
    category: ['electronics' as CategoryId, [Validators.required]],
    price: [999, [Validators.required, Validators.min(1)]],
    oldPrice: [null as number | null],
    stock: [10, [Validators.min(0)]],
    image: ['assets/images/product-placeholder.webp', [Validators.required]],
    description: [''],
    hsn: [''],
    featured: [false],
    inStock: [true],
  });

  readonly filteredProducts = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cat = this.categoryFilter();
    const stock = this.stockFilter();

    return this.allProducts().filter(p => {
      const matchesCat = cat === 'ALL' || p.category === cat;
      const matchesStock =
        stock === 'ALL' || (stock === 'IN' ? p.inStock : !p.inStock);
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.brand ?? '').toLowerCase().includes(q) ||
        String(p.id).includes(q);
      return matchesCat && matchesStock && matchesQuery;
    });
  });

  async ngOnInit(): Promise<void> {
    await this.productService.ensureLoaded();
  }

  openAdd(): void {
    this.editingId.set(null);
    this.form.reset({
      name: '',
      brand: '',
      category: 'electronics',
      price: 999,
      oldPrice: null,
      stock: 10,
      image: 'assets/images/product-placeholder.webp',
      description: '',
      hsn: '',
      featured: false,
      inStock: true,
    });
    this.dialogVisible.set(true);
  }

  openEdit(product: Product): void {
    this.editingId.set(product.id);
    this.form.reset({
      name: product.name,
      brand: product.brand ?? '',
      category: product.category,
      price: product.price,
      oldPrice: product.oldPrice ?? null,
      stock: product.stock ?? 0,
      image: product.image,
      description: product.description ?? '',
      hsn: product.hsn ?? '',
      featured: product.featured,
      inStock: product.inStock,
    });
    this.dialogVisible.set(true);
  }

  saveProduct(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      name: raw.name.trim(),
      brand: raw.brand.trim() || undefined,
      category: raw.category,
      price: Number(raw.price),
      oldPrice: raw.oldPrice ? Number(raw.oldPrice) : undefined,
      stock: Number(raw.stock ?? 0),
      image: raw.image.trim(),
      description: raw.description.trim() || undefined,
      hsn: raw.hsn.trim() || undefined,
      featured: raw.featured,
      inStock: raw.inStock,
    };

    const id = this.editingId();
    if (id !== null) {
      this.productService.updateProduct(id, payload);
      this.toast.add({
        severity: 'success',
        summary: 'Product updated',
        detail: `${payload.name} has been saved.`,
        life: 2500,
      });
    } else {
      this.productService.addProduct(payload);
      this.toast.add({
        severity: 'success',
        summary: 'Product added',
        detail: `${payload.name} is now in the catalog.`,
        life: 2500,
      });
    }

    this.dialogVisible.set(false);
  }

  onToggleStock(product: Product): void {
    this.productService.toggleStock(product.id);
    this.toast.add({
      severity: 'info',
      summary: 'Stock updated',
      detail: `${product.name} marked as ${!product.inStock ? 'In Stock' : 'Out of Stock'}.`,
      life: 2000,
    });
  }

  onDelete(product: Product): void {
    if (!confirm(`Delete "${product.name}"?`)) return;
    this.productService.deleteProduct(product.id);
    this.toast.add({
      severity: 'warn',
      summary: 'Product deleted',
      detail: `${product.name} was removed.`,
      life: 2500,
    });
  }
}
