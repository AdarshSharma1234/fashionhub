import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../core/services/product.service';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="admin-orders">
      <h2>Order Management</h2>
      @if (loading) { <div class="loading">Loading...</div> }
      @else {
        <table>
          <thead>
            <tr><th>Order #</th><th>Customer</th><th>Amount</th><th>Payment</th><th>Status</th><th>Date</th></tr>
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
    .loading { text-align: center; padding: 3rem; }
  `]
})
export class AdminOrdersComponent implements OnInit {
  private adminService = inject(AdminService);
  orders: any[] = [];
  loading = true;

  ngOnInit(): void {
    this.adminService.getOrders().subscribe({
      next: (r: any) => { this.orders = r.data || []; this.loading = false; },
      error: () => this.loading = false
    });
  }
}
