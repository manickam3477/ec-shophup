import { Component, computed, input, output } from '@angular/core';
import { Category, CategoryId } from '../../../shared/models/shop.models';
import { SelectButtonModule } from 'primeng/selectbutton';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-category-tab',
  imports: [FormsModule, SelectButtonModule],
  templateUrl: './category-tab.html',
  styleUrl: './category-tab.scss',
})
export class CategoryTab {
  readonly categories = input.required<Category[]>();
  readonly selected = input<CategoryId | null>(null);
  readonly selectedChange = output<CategoryId | null>();

  readonly options = computed(() => [
    { id: 'all', label: 'All', icon: 'pi pi-th-large' },
    ...this.categories().map(c => ({ id: c.id as string, label: c.label, icon: c.icon ?? 'pi pi-tag' }))
  ]);
  readonly current = computed(() => this.selected() ?? 'all');

  change(id: string): void {
    this.selectedChange.emit(id === 'all' ? null : (id as CategoryId));
  }
}
