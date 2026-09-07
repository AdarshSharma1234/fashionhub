import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/services/product.service';
import { CartItem } from '../../core/models/order.model';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss'
})
export class CartComponent implements OnInit {
  private cartService = inject(CartService);

  items: CartItem[] = [];
  subtotal = 0;
  shipping = 0;
  total = 0;
  loading = true;

  ngOnInit(): void {
    this.loadCart();
  }

  loadCart(): void {
    this.cartService.getSummary().subscribe({
      next: (r: any) => {
        const data = r.data;
        this.items = data?.items || [];
        this.subtotal = data?.subtotal || 0;
        this.shipping = data?.shipping || 0;
        this.total = data?.total || 0;
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  updateQty(item: CartItem, qty: number): void {
    if (qty < 1) return;
    this.cartService.updateCart(item.id, qty).subscribe({ next: () => this.loadCart() });
  }

  remove(item: CartItem): void {
    this.cartService.removeFromCart(item.id).subscribe({ next: () => this.loadCart() });
  }

  getPrice(item: CartItem): number {
    return item.sale_price || item.price;
  }
}
