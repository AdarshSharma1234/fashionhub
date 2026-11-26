import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/services/product.service';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="admin-products">
      <div class="header-row">
        <h2>Product Management</h2>
        <a routerLink="/admin/products/add" class="add-btn">+ Add Product</a>
      </div>

      @if (errorMessage) {
        <div class="banner error">{{ errorMessage }}</div>
      }
      @if (successMessage) {
        <div class="banner success">{{ successMessage }}</div>
      }

      @if (loading) {
        <div class="loading">Loading...</div>
      } @else if (!products.length) {
        <div class="empty">No products found.</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>SKU</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (p of products; track p.id) {
              <tr>
                <td>{{ p.id }}</td>
                <td>{{ p.product_name }}</td>
                <td>{{ p.sku }}</td>
                <td>₹{{ p.sale_price || p.price }}</td>
                <td>{{ p.stock }}</td>
                <td>
                  <span class="status" [class.active]="p.status === 'active'">
                    {{ p.status }}
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    class="action-btn"
                    [disabled]="updatingId === p.id"
                    (click)="toggleStatus(p)"
                  >
                    {{ updatingId === p.id
                      ? 'Updating...'
                      : (p.status === 'active' ? 'Deactivate' : 'Activate') }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: [`
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1.5rem;
      flex-wrap: wrap;
    }
    h2 { color: var(--primary); margin: 0; }
    .add-btn {
      background: var(--primary, #6b2d5c);
      color: #fff;
      text-decoration: none;
      padding: 0.55rem 1rem;
      border-radius: 8px;
      font-size: 0.9rem;
    }
    table { width: 100%; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.06); border-collapse: collapse; }
    th { text-align: left; padding: 1rem; background: #f8f5f8; color: var(--text-muted); font-size: 0.85rem; }
    td { padding: 0.75rem 1rem; border-bottom: 1px solid #f0f0f0; font-size: 0.9rem; }
    .status { text-transform: capitalize; padding: 0.2rem 0.6rem; border-radius: 10px; font-size: 0.8rem; background: #fde8e8; color: #c53030; }
    .status.active { background: #e8f5e9; color: #2e7d32; }
    .loading, .empty { text-align: center; padding: 3rem; color: var(--text-muted); }
    .action-btn {
      border: 1px solid #ddd;
      background: #fff;
      padding: 0.35rem 0.75rem;
      border-radius: 8px;
      cursor: pointer;
      font-size: 0.8rem;
    }
    .action-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .banner { margin-bottom: 1rem; padding: 0.75rem 1rem; border-radius: 8px; font-size: 0.9rem; }
    .banner.error { background: #fde8e8; color: #c53030; }
    .banner.success { background: #e8f5e9; color: #2e7d32; }
  `]
})
export class AdminProductsComponent implements OnInit {
  private adminService = inject(AdminService);
  products: any[] = [];
  loading = true;
  updatingId: number | null = null;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading = true;
    this.errorMessage = '';

    this.adminService.getProducts().subscribe({
      next: (r: any) => {
        this.products = r.data || [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Unable to load products.';
      }
    });
  }

  toggleStatus(product: any): void {
    const activate = product.status !== 'active';
    this.updatingId = product.id;
    this.errorMessage = '';
    this.successMessage = '';

    const request = activate
      ? this.adminService.activateProduct(product.id)
      : this.adminService.deactivateProduct(product.id);

    request.subscribe({
      next: () => {
        this.updatingId = null;
        product.status = activate ? 'active' : 'inactive';
        this.successMessage = `${product.product_name} ${activate ? 'activated' : 'deactivated'}.`;
      },
      error: (err) => {
        this.updatingId = null;
        this.errorMessage =
          err?.error?.message || 'Failed to update product status.';
      }
    });
  }
}
