import { Component } from '@angular/core';
import { ChangeDetectionStrategy, input, output } from '@angular/core';
import { ProductVariant } from '../../../shared/models/shop.models';
@Component({
  selector: 'app-color-swatches',
  imports: [],
  templateUrl: './color-swatches.html',
  styleUrl: './color-swatches.scss',
})
export class ColorSwatches {
  readonly variants = input.required<ProductVariant[]>();
  readonly selected = input<string | null>(null);
  readonly choose = output<string>();
}
