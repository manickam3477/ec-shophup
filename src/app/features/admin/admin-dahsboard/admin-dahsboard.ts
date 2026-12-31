import { AfterViewInit, Component, computed, effect, ElementRef, inject, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { Order, OrderStatus } from '../../../core/models/order.models';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { OrderService } from '../../../core/service/order.service';
import { ShopService } from '../../../core/service/shop.service';
import { PAGE_SIZE, Product } from '../../../shared/models/shop.models';
import { ButtonModule } from 'primeng/button';

import { Router, RouterLink } from '@angular/router';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { MoneyPipe } from '../../../shared/pipes/money-pipe';
import { CommonModule } from '@angular/common';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  Tooltip,
} from 'chart.js'
type DateRangeKey = 'today' | '7d' | '30d' | 'custom';
type ChartMode = 'revenue' | 'orders';

interface StatusRow {
  key: OrderStatus;
  label: string;
  count: number;
  pct: number;
  color: string;
}
@Component({
  selector: 'app-admin-dahsboard',
imports: [CommonModule, RouterLink, ButtonModule, TableModule, TagModule, MoneyPipe],
  templateUrl: './admin-dahsboard.html',
  styleUrl: './admin-dahsboard.scss',
})
export class AdminDahsboard  implements OnInit, AfterViewInit, OnDestroy {
  private readonly orderService = inject(OrderService);
  private readonly shopService = inject(ShopService);
  private readonly router = inject(Router);

  @ViewChild('salesCanvas') salesCanvas?: ElementRef<HTMLCanvasElement>;
  private chart: Chart<'bar'> | null = null;
  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  // Filters & UI state
  readonly range = signal<DateRangeKey>('7d');
  readonly chartMode = signal<ChartMode>('revenue');
  readonly lastUpdated = signal<Date>(new Date());
// Live data sources
  readonly allOrders = this.orderService.allOrders;
  readonly allProducts = toSignal(
    this.shopService
      .getProducts({ sort: 'relevance', page: 1 })
      .pipe(map(res => res.items)),
    { initialValue: [] as Product[] }
  );
    // Filtered orders by selected range
    readonly rangeOrders = computed(() => {
      const r = this.range();
      const now = new Date();
      const cutoff = new Date(now);
      if (r === 'today') cutoff.setHours(0, 0, 0, 0);
      else if (r === '7d') cutoff.setDate(now.getDate() - 6);
      else if (r === '30d') cutoff.setDate(now.getDate() - 29);
      else cutoff.setDate(now.getDate() - 6);
  
      return this.allOrders().filter(o => new Date(o.createdAt) >= cutoff);
    });
  
    // KPI metrics
    readonly totalOrdersCount = computed(() => this.rangeOrders().length);
    readonly totalRevenue = computed(() =>
      this.rangeOrders()
        .filter(o => o.status !== 'CANCELLED')
        .reduce((sum, o) => sum + o.total, 0)
    );
    readonly newCustomersCount = computed(() => {
      const emails = new Set(
        this.rangeOrders().map(o => o.customerEmail || o.shippingAddress.mobile)
      );
      return emails.size;
    });
    readonly pendingOrdersCount = computed(
      () => this.allOrders().filter(o => o.status === 'CONFIRMED').length
    );
  readonly pendingOver24hCount = computed(() => {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return this.allOrders().filter(
      o => o.status === 'CONFIRMED' && new Date(o.createdAt).getTime() < dayAgo
    ).length;
  });
  // Orders by status breakdown
  readonly statusBreakdown = computed<StatusRow[]>(() => {
    const orders = this.allOrders();
    const max = Math.max(1, orders.length);
    const defs: { key: OrderStatus; label: string; color: string }[] = [
      { key: 'CONFIRMED', label: 'Pending', color: '#b45309' },
      { key: 'PROCESSING', label: 'Processing', color: '#2563eb' },
      { key: 'SHIPPED', label: 'Shipped', color: '#3b82f6' },
      { key: 'DELIVERED', label: 'Delivered', color: '#15803d' },
      { key: 'CANCELLED', label: 'Cancelled', color: '#9ca3af' },
    ];
    return defs.map(d => {
      const count = orders.filter(o => o.status === d.key).length;
      return {
        ...d,
        count,
        pct: count === 0 ? 0 : Math.max(8, Math.round((count / max) * 100)),
      };
    });
  });

  // Recent orders (top 5)
  readonly recentOrders = computed(() => this.allOrders().slice(0, 5));

  // Needs attention items
  readonly codUnpaidDeliveredCount = computed(
    () =>
      this.allOrders().filter(
        o =>
          o.status === 'DELIVERED' &&
          o.payment.method === 'cod' &&
          o.payment.status === 'PENDING'
      ).length
  );
  readonly outOfStockCount = computed(
    () => this.allProducts().filter(p => !p.inStock || p.stock === 0).length
  );

  // Low stock (5 or fewer)
  readonly lowStockProducts = computed(() =>
    this.allProducts()
      .filter(p => (p.stock ?? (p.inStock ? 20 : 0)) <= 5)
      .slice(0, 3)
  );

  // Top products
  readonly topProducts = computed(() => {
    const mapById = new Map<
      number,
      { id: number; name: string; image: string; units: number; revenue: number }
    >();

    for (const o of this.rangeOrders()) {
      if (o.status === 'CANCELLED') continue;
      for (const item of o.items) {
        const cur = mapById.get(item.productId) ?? {
          id: item.productId,
          name: item.name,
          image: item.image,
          units: 0,
          revenue: 0,
        };
        cur.units += item.qty;
        cur.revenue += item.unitPrice * item.qty;
        mapById.set(item.productId, cur);
      }
    }

    const stockById = new Map(this.allProducts().map(p => [p.id, p.stock ?? 0]));

    return Array.from(mapById.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .map(row => ({ ...row, stockLeft: stockById.get(row.id) ?? 0 }));
  });

  // Sales chart series (last 7 days)
  readonly salesSeries = computed(() => {
    const days: { label: string; key: string; revenue: number; orders: number }[] = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      days.push({ label, key, revenue: 0, orders: 0 });
    }

    for (const o of this.allOrders()) {
      if (o.status === 'CANCELLED') continue;
      const key = o.createdAt.slice(0, 10);
      const slot = days.find(d => d.key === key);
      if (slot) {
        slot.revenue += o.total;
        slot.orders += 1;
      }
    }
    return days;
  });

  constructor() {
    effect(() => {
      const series = this.salesSeries();
      const mode = this.chartMode();
      if (this.chart) {
        this.updateChart(series, mode);
      }
    });
  }

  ngOnInit(): void {
    this.refreshTimer = setInterval(() => this.lastUpdated.set(new Date()), 60_000);
  }

  ngAfterViewInit(): void {
    this.initChart();
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    this.chart?.destroy();
  }

  setRange(r: DateRangeKey): void {
    this.range.set(r);
  }

  setChartMode(mode: ChartMode): void {
    this.chartMode.set(mode);
  }

  refresh(): void {
    this.lastUpdated.set(new Date());
  }

  openOrder(order: Order): void {
    this.router.navigate(['/admin/orders'], { queryParams: { open: order.id } });
  }

  statusLabel(status: OrderStatus): string {
    return status === 'CONFIRMED'
      ? 'Pending'
      : status.charAt(0) + status.slice(1).toLowerCase();
  }

  private initChart(): void {
    const canvas = this.salesCanvas?.nativeElement;
    if (!canvas) return;

    const series = this.salesSeries();
    const mode = this.chartMode();

    this.chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: series.map(d => d.label),
        datasets: [
          {
            label: mode === 'revenue' ? 'Revenue' : 'Orders',
            data: series.map(d => (mode === 'revenue' ? d.revenue : d.orders)),
            backgroundColor: series.map((_, i) =>
              i === series.length - 1 ? '#2563eb' : '#bfdbfe'
            ),
            borderRadius: 6,
            borderSkipped: false,
            barPercentage: 0.72,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => {
                const v = Number(ctx.raw ?? 0);
                return mode === 'revenue'
                  ? `₹${v.toLocaleString('en-IN')}`
                  : `${v} order(s)`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: '#f1f5f9' },
            ticks: {
              callback: val => {
                const n = Number(val);
                if (this.chartMode() === 'orders') return `${n}`;
                if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
                if (n >= 1000) return `${Math.round(n / 1000)}k`;
                return `₹${n}`;
              },
            },
          },
        },
      },
    });
  }

  private updateChart(
    series: { label: string; revenue: number; orders: number }[],
    mode: ChartMode
  ): void {
    if (!this.chart) return;
    this.chart.data.labels = series.map(d => d.label);
    const ds = this.chart.data.datasets[0];
    ds.label = mode === 'revenue' ? 'Revenue' : 'Orders';
    ds.data = series.map(d => (mode === 'revenue' ? d.revenue : d.orders));
    ds.backgroundColor = series.map((_, i) =>
      i === series.length - 1 ? '#2563eb' : '#bfdbfe'
    );
    this.chart.update();
  }
}

