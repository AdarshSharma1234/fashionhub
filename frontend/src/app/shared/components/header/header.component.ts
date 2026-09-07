import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ProductService } from '../../../core/services/product.service';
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

  categories: Category[] = [];
  searchQuery = '';
  cartCount = 0;
  menuOpen = false;

  ngOnInit(): void {
    this.productService.getCategories().subscribe({
      next: (res: any) => this.categories = res.data || []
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
