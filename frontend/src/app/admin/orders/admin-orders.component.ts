import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService, OrderService } from '../../core/services/product.service';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="admin-orders">
      <h2>Order Management</h2>

      @if (errorMessage) {
        <div class="banner error">{{ errorMessage }}</div>
      }
      @if (successMessage) {
        <div class="banner success">{{ successMessage }}</div>
      }

      @if (loading) {
        <div class="loading">Loading...</div>
      } @else if (!orders.length) {
        <div class="empty">No orders found.</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (o of orders; track o.id) {
              <tr>
                <td>{{ o.order_number }}</td>
                <td>{{ o.first_name }} {{ o.last_name }}</td>
                <td>₹{{ o.total_amount }}</td>
                <td>{{ o.payment_method }}</td>
                <td><span class="status">{{ o.order_status }}</span></td>
                <td>{{ o.created_at | date:'short' }}</td>
                <td>
                  @if (nextAction(o.order_status); as action) {
                    <button
                      type="button"
                      class="action-btn"
                      [disabled]="updatingId === o.id"
                      (click)="advanceStatus(o, action)"
                    >
                      {{ updatingId === o.id ? 'Updating...' : action.label }}
                    </button>
                  } @else {
                    <span class="muted">—</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: [`
    h2 { color: var(--primary); margin-bottom: 1.5rem; }
    table { width: 100%; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.06); border-collapse: collapse; }
    th { text-align: left; padding: 1rem; background: #f8f5f8; color: var(--text-muted); font-size: 0.85rem; }
    td { padding: 0.75rem 1rem; border-bottom: 1px solid #f0f0f0; font-size: 0.9rem; }
    .status { text-transform: capitalize; background: #f0e6f0; padding: 0.2rem 0.6rem; border-radius: 10px; font-size: 0.8rem; }
    .loading, .empty { text-align: center; padding: 3rem; color: var(--text-muted); }
    .action-btn {
      border: none;
      background: var(--primary, #6b2d5c);
      color: #fff;
      padding: 0.35rem 0.75rem;
      border-radius: 8px;
      cursor: pointer;
      font-size: 0.8rem;
    }
    .action-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .muted { color: #999; }
    .banner { margin-bottom: 1rem; padding: 0.75rem 1rem; border-radius: 8px; font-size: 0.9rem; }
    .banner.error { background: #fde8e8; color: #c53030; }
    .banner.success { background: #e8f5e9; color: #2e7d32; }
  `]
})
export class AdminOrdersComponent implements OnInit {
  private adminService = inject(AdminService);
  private orderService = inject(OrderService);

  orders: any[] = [];
  loading = true;
  updatingId: number | null = null;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = true;
    this.errorMessage = '';

    this.adminService.getOrders().subscribe({
      next: (r: any) => {
        this.orders = r.data || [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Unable to load orders.';
      }
    });
  }

  nextAction(status: string): { key: string; label: string } | null {
    switch (status) {
      case 'pending':
        return { key: 'confirm', label: 'Confirm' };
      case 'confirmed':
        return { key: 'process', label: 'Process' };
      case 'processing':
        return { key: 'ship', label: 'Ship' };
      case 'shipped':
        return { key: 'deliver', label: 'Deliver' };
      default:
        return null;
    }
  }

  advanceStatus(order: any, action: { key: string; label: string }): void {
    const calls: Record<string, (id: number) => ReturnType<OrderService['confirmOrder']>> = {
      confirm: (id) => this.orderService.confirmOrder(id),
      process: (id) => this.orderService.processOrder(id),
      ship: (id) => this.orderService.shipOrder(id),
      deliver: (id) => this.orderService.deliverOrder(id)
    };

    const request = calls[action.key];
    if (!request) return;

    this.updatingId = order.id;
    this.errorMessage = '';
    this.successMessage = '';

    request(order.id).subscribe({
      next: () => {
        this.updatingId = null;
        this.successMessage = `Order ${order.order_number} updated to next status.`;
        this.loadOrders();
      },
      error: (err) => {
        this.updatingId = null;
        this.errorMessage =
          err?.error?.message || `Failed to ${action.label.toLowerCase()} order.`;
      }
    });
  }
}
