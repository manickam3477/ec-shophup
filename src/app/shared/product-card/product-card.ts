
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { RatingModule } from 'primeng/rating';
import { Product } from '../models/shop.models';
import { discountPercent } from '../product.utils';
import { TagModule } from 'primeng/tag';
import { StarRating } from '../star-rating/star-rating';
import { RouterLink } from '@angular/router';
import { MoneyPipe } from '../pipes/money-pipe';
@Component({
  selector: 'app-product-card',
  imports: [FormsModule, ButtonModule, CardModule, RatingModule, TagModule,StarRating,RouterLink,MoneyPipe],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
})
export class ProductCard {
  readonly product = input.required<Product>();
  readonly wishlisted = input(false);

  readonly addToCart = output<Product>();
readonly toggleWishlist = output<Product>();

  readonly discount = computed(() => discountPercent(this.product()));

  onImgError(event: Event): void {
    (event.target as HTMLImageElement).src = 'assets/products/placeholder.svg';
  }
}
