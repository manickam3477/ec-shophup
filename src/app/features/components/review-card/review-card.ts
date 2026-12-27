import { Component, computed, input, output, signal } from '@angular/core';
import { MenuItem } from 'primeng/api';
import { AvatarModule } from 'primeng/avatar';
import { ButtonModule } from 'primeng/button';
import { MenuModule } from 'primeng/menu';
import { StarRating } from '../../../shared/star-rating/star-rating';
import { Review } from '../../../shared/models/shop.models';
import { timeAgo } from '../../../shared/time.utils';

@Component({
  selector: 'app-review-card',
  imports: [AvatarModule, ButtonModule, MenuModule, StarRating],
  templateUrl: './review-card.html',
  styleUrl: './review-card.scss',
})
export class ReviewCard {
    readonly review = input.required<Review>();
  readonly report = output<number>();

  /** local only in the mock; a real app would call the API (and need login) */
  readonly voted = signal(false);

  readonly initials = computed(() =>
    this.review().author.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
  );
  readonly when = computed(() => timeAgo(this.review().daysAgo));
  readonly helpfulCount = computed(() => this.review().helpful + (this.voted() ? 1 : 0));

  readonly menuItems = computed<MenuItem[]>(() => [
    { label: 'Report review', icon: 'pi pi-flag', command: () => this.report.emit(this.review().id) }
  ]);
}
