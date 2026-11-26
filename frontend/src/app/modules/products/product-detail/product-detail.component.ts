import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ProductService, CartService, WishlistService } from '../../../core/services/product.service';
import { AuthService } from '../../../core/services/auth.service';
import { Product, ProductVariant } from '../../../core/models/product.model';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss'
})
export class ProductDetailComponent implements OnInit {
  private productService = inject(ProductService);
  private cartService = inject(CartService);
  private wishlistService = inject(WishlistService);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  product: Product | null = null;
  related: Product[] = [];
  selectedSize = '';
  selectedColor = '';
  quantity = 1;
  loading = true;
  message = '';
  Math = Math;

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.productService.getProduct(+params['id']).subscribe({
        next: (r: any) => {
          this.product = r.data;
          this.loading = false;
          if (this.product?.variants?.length) {
            this.selectedSize = this.product.variants[0].size;
            this.selectedColor = this.product.variants[0].color;
          }
          this.productService.recordView(+params['id']).subscribe();
          this.productService.getRelated(+params['id']).subscribe({
            next: (rel: any) => this.related = rel.data || []
          });
        },
        error: () => this.loading = false
      });
    });
  }

  get sizes(): string[] {
    return [...new Set(this.product?.variants?.map(v => v.size) || [])];
  }

  get colors(): string[] {
    return [...new Set(this.product?.variants?.map(v => v.color) || [])];
  }

  get selectedVariant(): ProductVariant | undefined {
    return this.product?.variants?.find(v => v.size === this.selectedSize && v.color === this.selectedColor);
  }

  get price(): number {
    return this.product?.sale_price || this.product?.price || 0;
  }

  incrementQty(): void {
    this.quantity++;
  }

  addToCart(): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    this.cartService.addToCart(this.product!.id, this.quantity, this.selectedVariant?.id).subscribe({
      next: () => this.message = 'Added to cart!',
      error: (err) => this.message = err.error?.message || 'Failed to add'
    });
  }

  addToWishlist(): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    this.wishlistService.add(this.product!.id).subscribe({
      next: () => this.message = 'Added to wishlist!',
      error: (err) => this.message = err.error?.message || 'Failed'
    });
  }
}
