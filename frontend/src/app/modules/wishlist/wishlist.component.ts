import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { WishlistService } from '../../core/services/product.service';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="container wishlist-page">
      <h1>My Wishlist</h1>
      @if (loading) { <div class="loading">Loading...</div> }
      @else if (!items.length) {
        <div class="empty"><p>Your wishlist is empty</p><a routerLink="/products" class="btn-primary">Browse Products</a></div>
      } @else {
        <div class="wishlist-grid">
          @for (item of items; track item.id) {
            <div class="wishlist-item">
              <a [routerLink]="['/products', item.product_id]">
                <h3>{{ item.product_name }}</h3>
                <p class="price">₹{{ item.sale_price || item.price }}</p>
              </a>
              <button class="remove-btn" (click)="remove(item.id)">Remove</button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .wishlist-page { padding: 2rem 0; }
    h1 { font-family: 'Playfair Display', serif; color: var(--primary); margin-bottom: 2rem; }
    .wishlist-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem; }
    .wishlist-item {
      background: #fff; padding: 1.5rem; border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.06);
      a { text-decoration: none; color: var(--text); h3 { margin: 0 0 0.5rem; font-size: 1rem; } }
      .price { color: var(--primary); font-weight: 600; }
      .remove-btn { background: none; border: none; color: #c53030; cursor: pointer; margin-top: 0.5rem; font-size: 0.85rem; }
    }
    .loading, .empty { text-align: center; padding: 4rem; color: var(--text-muted); }
  `]
})
export class WishlistComponent implements OnInit {
  private wishlistService = inject(WishlistService);
  items: any[] = [];
  loading = true;

  ngOnInit(): void {
    this.wishlistService.getWishlist().subscribe({
      next: (r: any) => { this.items = r.data || []; this.loading = false; },
      error: () => this.loading = false
    });
  }

  remove(id: number): void {
    this.wishlistService.remove(id).subscribe({ next: () => this.ngOnInit() });
  }
}
