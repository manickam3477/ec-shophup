
import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AccordionModule } from 'primeng/accordion';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputNumberModule } from 'primeng/inputnumber';
import { SliderModule } from 'primeng/slider';
import { Facets, FilterValue, StockOption } from '../../../shared/models/shop.models';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';

let nextId = 0;
@Component({
  selector: 'app-product-filter',
  imports: [FormsModule, AccordionModule, ButtonModule, CheckboxModule, InputNumberModule, SliderModule,MoneyPipe],
  templateUrl: './product-filter.html',
  styleUrl: './product-filter.scss',
})
export class ProductFilter {
    /** facet counts + price bounds */
  readonly facets = input<Facets | null>(null);
  /** currently applied filters (from the URL) */
  readonly value = input<FilterValue>({});
  readonly showTitle = input(true);

  readonly apply = output<FilterValue>();
  readonly clear = output<void>();

  readonly uid = `pf${nextId++}`;
  readonly openPanels = ['price', 'rating', 'availability', 'discount'];

  readonly ratingOptions = [
    { value: 4, label: '4★ & above' },
    { value: 3, label: '3★ & above' },
    { value: 2, label: '2★ & above' }
  ];
  readonly discountOptions = [
    { value: 50, label: '50% or more' },
    { value: 25, label: '25% or more' },
    { value: 10, label: '10% or more' }
  ];

  readonly bounds = computed(() => {
    const f = this.facets();
    return { min: 0, max: f ? Math.max(1000, Math.ceil(f.priceMax / 1000) * 1000) : 1000 };
  });

  // Draft state: resets whenever the applied value (URL) or bounds change.
  readonly range = linkedSignal<[number, number]>(() => [
    this.value().minPrice ?? this.bounds().min,
    this.value().maxPrice ?? this.bounds().max
  ]);
  readonly rating = linkedSignal<number | null>(() => this.value().minRating ?? null);
  readonly stock = linkedSignal<StockOption[]>(() => this.value().availability ?? []);
  readonly discount = linkedSignal<number | null>(() => this.value().minDiscount ?? null);

  setMin(v: number | null): void {
    const { min } = this.bounds();
    const [, hi] = this.range();
    this.range.set([Math.min(Math.max(v ?? min, min), hi), hi]);
  }

  setMax(v: number | null): void {
    const { max } = this.bounds();
    const [lo] = this.range();
    this.range.set([lo, Math.max(Math.min(v ?? max, max), lo)]);
  }

  toggleStock(option: StockOption, checked: boolean): void {
    this.stock.update(list =>
      checked ? [...new Set([...list, option])] : list.filter(o => o !== option)
    );
  }

  onApply(): void {
    const b = this.bounds();
    const [lo, hi] = this.range();
    this.apply.emit({
      minPrice: lo > b.min ? lo : undefined,
      maxPrice: hi < b.max ? hi : undefined,
      minRating: this.rating() ?? undefined,
      availability: this.stock().length ? this.stock() : undefined,
      minDiscount: this.discount() ?? undefined
    });
  }}
