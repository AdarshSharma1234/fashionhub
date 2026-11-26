import { Component, OnInit, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { CartService, ProductService } from '../../../core/services/product.service';
import { Category } from '../../../core/models/product.model';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, FormsModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit {
  auth = inject(AuthService);
  private productService = inject(ProductService);
  private cartService = inject(CartService);

  categories: Category[] = [];
  searchQuery = '';
  cartCount = 0;
  menuOpen = false;

  constructor() {
    effect(() => {
      if (this.auth.isLoggedIn()) {
        this.loadCartCount();
      } else {
        this.cartCount = 0;
      }
    });
  }

  ngOnInit(): void {
    this.productService.getCategories().subscribe({
      next: (res: any) => this.categories = (res.data || []).slice(0, 12)
    });
  }

  private loadCartCount(): void {
    this.cartService.getCount().subscribe({
      next: (res: any) => {
        this.cartCount = res?.data?.count ?? res?.data ?? 0;
      },
      error: () => {
        this.cartCount = 0;
      }
    });
  }

  search(): void {
    if (this.searchQuery.trim()) {
      window.location.href = `/products?search=${encodeURIComponent(this.searchQuery)}`;
    }
  }

  logout(): void {
    this.auth.logout();
  }
}
