import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-star-rating',
  imports: [],
  templateUrl: './star-rating.html',
  styleUrl: './star-rating.scss',
})
export class StarRating {
  readonly rating = input.required<number>();
  readonly percent = computed(() => Math.max(0, Math.min(100, (this.rating() / 5) * 100)));
}
