import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../../core/services/product.service';
import { Product, Category } from '../../../core/models/product.model';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss'
})
export class ProductListComponent implements OnInit {
  private productService = inject(ProductService);
  private route = inject(ActivatedRoute);

  products: Product[] = [];
  categories: Category[] = [];
  loading = true;
  search = '';
  selectedCategory = '';
  sortBy = '';
  page = 1;
  totalPages = 1;

  ngOnInit(): void {
    this.productService.getCategories().subscribe({
      next: (r: any) => this.categories = r.data || []
    });

    this.route.queryParams.subscribe(params => {
      this.search = params['search'] || '';
      this.selectedCategory = params['category'] || '';
      this.loadProducts();
    });
  }

  loadProducts(): void {
    this.loading = true;
    const filters: Record<string, string | number> = { page: this.page, limit: 12 };
    if (this.selectedCategory) filters['category_id'] = this.selectedCategory;
    if (this.sortBy) filters['sort'] = this.sortBy;

    const request = this.search
      ? this.productService.searchProducts(this.search)
      : this.productService.filterProducts(filters);

    request.subscribe({
      next: (r: any) => {
        this.products = r.data || [];
        this.totalPages = r.pagination?.totalPages || 1;
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  onFilterChange(): void {
    this.page = 1;
    this.loadProducts();
  }

  getPrice(p: Product): number {
    return p.sale_price || p.price;
  }
}
