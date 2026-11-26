import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../../core/services/product.service';
import { Product, Category, Brand } from '../../../core/models/product.model';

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
  private router = inject(Router);

  products: Product[] = [];
  categories: Category[] = [];
  brands: Brand[] = [];

  loading = true;
  filtersLoading = true;
  errorMessage = '';

  search = '';
  selectedCategory = '';
  selectedBrand = '';
  department = '';
  sortBy = '';
  page = 1;
  totalPages = 1;
  totalProducts = 0;

  readonly departments = [
    { value: '', label: 'All Products' },
    { value: 'garment', label: 'Garments' },
    { value: 'cosmetic', label: 'Cosmetics' }
  ];

  ngOnInit(): void {
    this.loadFilterOptions();

    this.route.queryParams.subscribe((params) => {
      this.search = params['search'] || params['q'] || '';
      this.selectedCategory = params['category'] ? String(params['category']) : '';
      this.selectedBrand = params['brand'] ? String(params['brand']) : '';
      this.department = params['department'] || '';
      this.sortBy = params['sort'] || '';
      this.page = Math.max(1, Number(params['page']) || 1);
      this.loadProducts();
    });
  }

  private loadFilterOptions(): void {
    this.filtersLoading = true;

    this.productService.getCategories().subscribe({
      next: (r: any) => {
        const rows = Array.isArray(r?.data) ? r.data : r?.data?.categories || [];
        this.categories = rows;
        this.filtersLoading = false;
      },
      error: () => {
        this.filtersLoading = false;
      }
    });

    this.productService.getBrands().subscribe({
      next: (r: any) => {
        this.brands = Array.isArray(r?.data) ? r.data : [];
      }
    });
  }

  get pageTitle(): string {
    if (this.search) return `Search results`;
    if (this.department === 'cosmetic') return 'Cosmetics';
    if (this.department === 'garment') return 'Garments';
    if (this.selectedCategory) {
      const cat = this.categories.find((c) => String(c.id) === this.selectedCategory);
      return cat?.category_name || 'Shop Collection';
    }
    return 'All Products';
  }

  get filteredCategories(): Category[] {
    if (!this.department) return this.categories;
    return this.categories.filter(
      (c) => !c.department || c.department === this.department
    );
  }

  loadProducts(): void {
    this.loading = true;
    this.errorMessage = '';

    const filters: Record<string, string | number> = {
      page: this.page,
      limit: 12
    };

    if (this.selectedCategory) filters['category_id'] = this.selectedCategory;
    if (this.selectedBrand) filters['brand_id'] = this.selectedBrand;
    if (this.department) filters['department'] = this.department;
    if (this.sortBy) filters['sort'] = this.sortBy;
    if (this.search.trim()) filters['q'] = this.search.trim();

    this.productService.filterProducts(filters).subscribe({
      next: (r: any) => {
        this.products = Array.isArray(r?.data) ? r.data : [];
        this.totalPages = r?.pagination?.totalPages || 1;
        this.totalProducts = r?.pagination?.total || this.products.length;
        this.loading = false;
      },
      error: (err) => {
        this.products = [];
        this.loading = false;
        this.errorMessage =
          err?.error?.message || 'Unable to load products. Please try again.';
      }
    });
  }

  setDepartment(value: string): void {
    this.department = value;
    this.selectedCategory = '';
    this.page = 1;
    this.syncQueryParams();
  }

  onFilterChange(): void {
    this.page = 1;
    this.syncQueryParams();
  }

  clearFilters(): void {
    this.search = '';
    this.selectedCategory = '';
    this.selectedBrand = '';
    this.department = '';
    this.sortBy = '';
    this.page = 1;
    this.syncQueryParams();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.page) return;
    this.page = page;
    this.syncQueryParams();
  }

  private syncQueryParams(): void {
    const queryParams: Record<string, string | number | null> = {
      search: this.search.trim() || null,
      category: this.selectedCategory || null,
      brand: this.selectedBrand || null,
      department: this.department || null,
      sort: this.sortBy || null,
      page: this.page > 1 ? this.page : null
    };

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: ''
    });
  }

  getPrice(p: Product): number {
    return Number(p.sale_price || p.price) || 0;
  }

  getDiscount(p: Product): number | null {
    if (p.sale_price && Number(p.sale_price) < Number(p.price)) {
      return Math.round((1 - Number(p.sale_price) / Number(p.price)) * 100);
    }
    return null;
  }

  getRating(p: Product): string {
    const rating = Number(p.avg_rating);
    return Number.isFinite(rating) && rating > 0 ? rating.toFixed(1) : '';
  }
}
