import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../core/services/product.service';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="admin-products">
      <h2>Product Management</h2>
      @if (loading) { <div class="loading">Loading...</div> }
      @else {
        <table>
          <thead>
            <tr><th>ID</th><th>Name</th><th>SKU</th><th>Price</th><th>Stock</th><th>Status</th></tr>
          </thead>
          <tbody>
            @for (p of products; track p.id) {
              <tr>
                <td>{{ p.id }}</td>
                <td>{{ p.product_name }}</td>
                <td>{{ p.sku }}</td>
                <td>₹{{ p.sale_price || p.price }}</td>
                <td>{{ p.stock }}</td>
                <td><span class="status" [class.active]="p.status === 'active'">{{ p.status }}</span></td>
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
    .status { text-transform: capitalize; padding: 0.2rem 0.6rem; border-radius: 10px; font-size: 0.8rem; background: #fde8e8; color: #c53030; &.active { background: #e8f5e9; color: #2e7d32; } }
    .loading { text-align: center; padding: 3rem; }
  `]
})
export class AdminProductsComponent implements OnInit {
  private adminService = inject(AdminService);
  products: any[] = [];
  loading = true;

  ngOnInit(): void {
    this.adminService.getProducts().subscribe({
      next: (r: any) => { this.products = r.data || []; this.loading = false; },
      error: () => this.loading = false
    });
  }
}
