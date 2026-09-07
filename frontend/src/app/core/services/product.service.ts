import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { Product, Category, Banner } from '../models/product.model';
import { CartItem } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  constructor(private api: ApiService) {}

  getProducts(page = 1, limit = 12): Observable<unknown> {
    return this.api.get<Product[]>(API_ENDPOINTS.PRODUCTS, { page, limit });
  }

  getProduct(id: number): Observable<unknown> {
    return this.api.get<Product>(`${API_ENDPOINTS.PRODUCTS}/${id}`);
  }

  searchProducts(q: string): Observable<unknown> {
    return this.api.get<Product[]>(`${API_ENDPOINTS.PRODUCTS}/search`, { q });
  }

  filterProducts(filters: Record<string, string | number>): Observable<unknown> {
    return this.api.get<Product[]>(`${API_ENDPOINTS.PRODUCTS}/filter`, filters);
  }

  getFeatured(): Observable<unknown> {
    return this.api.get<Product[]>(`${API_ENDPOINTS.PRODUCTS}/featured`);
  }

  getLatest(): Observable<unknown> {
    return this.api.get<Product[]>(`${API_ENDPOINTS.PRODUCTS}/latest`);
  }

  getBestSellers(): Observable<unknown> {
    return this.api.get<Product[]>(`${API_ENDPOINTS.PRODUCTS}/bestsellers`);
  }

  getTrending(): Observable<unknown> {
    return this.api.get<Product[]>(`${API_ENDPOINTS.PRODUCTS}/trending`);
  }

  getDiscounts(): Observable<unknown> {
    return this.api.get<Product[]>(`${API_ENDPOINTS.PRODUCTS}/discounts`);
  }

  getCategories(): Observable<unknown> {
    return this.api.get<Category[]>(API_ENDPOINTS.CATEGORIES);
  }

  getBanners(type = 'home'): Observable<unknown> {
    return this.api.get<Banner[]>(API_ENDPOINTS.BANNERS, { type });
  }
}

@Injectable({ providedIn: 'root' })
export class CartService {
  constructor(private api: ApiService) {}

  getCart(): Observable<unknown> {
    return this.api.get<CartItem[]>(API_ENDPOINTS.CART);
  }

  addToCart(product_id: number, quantity = 1, variant_id?: number): Observable<unknown> {
    return this.api.post(`${API_ENDPOINTS.CART}/add`, { product_id, quantity, variant_id });
  }

  updateCart(cart_id: number, quantity: number): Observable<unknown> {
    return this.api.put(`${API_ENDPOINTS.CART}/update`, { cart_id, quantity });
  }

  removeFromCart(id: number): Observable<unknown> {
    return this.api.delete(`${API_ENDPOINTS.CART}/remove/${id}`);
  }

  getSummary(): Observable<unknown> {
    return this.api.get(`${API_ENDPOINTS.CART}/summary`);
  }

  getCount(): Observable<unknown> {
    return this.api.get<{ count: number }>(`${API_ENDPOINTS.CART}/count`);
  }
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  constructor(private api: ApiService) {}

  createOrder(data: { address_id: number; payment_method: string; coupon_code?: string }): Observable<unknown> {
    return this.api.post(API_ENDPOINTS.ORDERS, data);
  }

  getOrders(page = 1): Observable<unknown> {
    return this.api.get(`${API_ENDPOINTS.ORDERS}`, { page });
  }

  getOrder(id: number): Observable<unknown> {
    return this.api.get(`${API_ENDPOINTS.ORDERS}/${id}`);
  }

  getTracking(id: number): Observable<unknown> {
    return this.api.get(`${API_ENDPOINTS.ORDERS}/tracking/${id}`);
  }

  cancelOrder(id: number): Observable<unknown> {
    return this.api.put(`${API_ENDPOINTS.ORDERS}/${id}/cancel`, {});
  }
}

@Injectable({ providedIn: 'root' })
export class WishlistService {
  constructor(private api: ApiService) {}

  getWishlist(): Observable<unknown> {
    return this.api.get(API_ENDPOINTS.WISHLIST);
  }

  add(product_id: number): Observable<unknown> {
    return this.api.post(`${API_ENDPOINTS.WISHLIST}/add`, { product_id });
  }

  remove(id: number): Observable<unknown> {
    return this.api.delete(`${API_ENDPOINTS.WISHLIST}/remove/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private api: ApiService) {}

  getDashboard(): Observable<unknown> {
    return this.api.get(`${API_ENDPOINTS.ADMIN}/dashboard`);
  }

  getProducts(): Observable<unknown> {
    return this.api.get(`${API_ENDPOINTS.ADMIN}/products`);
  }

  getOrders(): Observable<unknown> {
    return this.api.get(`${API_ENDPOINTS.ADMIN}/orders`);
  }

  getUsers(): Observable<unknown> {
    return this.api.get(`${API_ENDPOINTS.ADMIN}/users`);
  }
}
