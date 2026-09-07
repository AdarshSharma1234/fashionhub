import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../core/services/product.service';
import { Product, Category, Banner } from '../../core/models/product.model';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
  private productService = inject(ProductService);

  banners: Banner[] = [];
  categories: Category[] = [];
  featured: Product[] = [];
  latest: Product[] = [];
  bestSellers: Product[] = [];
  discounts: Product[] = [];
  loading = true;

  ngOnInit(): void {
    this.productService.getBanners().subscribe({ next: (r: any) => this.banners = r.data || [] });
    this.productService.getCategories().subscribe({ next: (r: any) => this.categories = (r.data || []).slice(0, 7) });
    this.productService.getFeatured().subscribe({ next: (r: any) => this.featured = r.data || [] });
    this.productService.getLatest().subscribe({ next: (r: any) => { this.latest = r.data || []; this.loading = false; } });
    this.productService.getBestSellers().subscribe({ next: (r: any) => this.bestSellers = r.data || [] });
    this.productService.getDiscounts().subscribe({ next: (r: any) => this.discounts = r.data || [] });
  }

  getPrice(product: Product): number {
    return product.sale_price || product.price;
  }

  getDiscount(product: Product): number | null {
    if (product.sale_price && product.sale_price < product.price) {
      return Math.round((1 - product.sale_price / product.price) * 100);
    }
    return null;
  }
}
