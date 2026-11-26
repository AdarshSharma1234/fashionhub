import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { Product, Category, Banner, Brand } from '../models/product.model';
import { CartItem } from '../models/order.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  constructor(private api: ApiService) {}

  getProducts(page = 1, limit = 12): Observable<unknown> {
    return this.api.get<Product[]>(API_ENDPOINTS.PRODUCTS, { page, limit });
  }

  getBrands(): Observable<unknown> {
    return this.api.get<Brand[]>(API_ENDPOINTS.BRANDS);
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
    return this.api.get<Category[]>(API_ENDPOINTS.CATEGORIES, { page: 1, limit: 50 });
  }

  getBanners(type = 'home'): Observable<unknown> {
    return this.api.get<Banner[]>(API_ENDPOINTS.BANNERS, { type });
  }

  getRelated(id: number): Observable<unknown> {
    return this.api.get<Product[]>(`${API_ENDPOINTS.PRODUCTS}/${id}/related`);
  }

  recordView(id: number): Observable<unknown> {
    return this.api.post(`${API_ENDPOINTS.PRODUCTS}/${id}/view`, {});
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

  applyCoupon(coupon_code: string): Observable<unknown> {
    return this.api.post(`${API_ENDPOINTS.CART}/apply-coupon`, { coupon_code });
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

  confirmOrder(id: number): Observable<unknown> {
    return this.api.put(`${API_ENDPOINTS.ORDERS}/${id}/confirm`, {});
  }

  processOrder(id: number): Observable<unknown> {
    return this.api.put(`${API_ENDPOINTS.ORDERS}/${id}/process`, {});
  }

  shipOrder(id: number): Observable<unknown> {
    return this.api.put(`${API_ENDPOINTS.ORDERS}/${id}/ship`, {});
  }

  deliverOrder(id: number): Observable<unknown> {
    return this.api.put(`${API_ENDPOINTS.ORDERS}/${id}/deliver`, {});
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

  getDashboard(from?: string, to?: string): Observable<unknown> {
    const params: Record<string, string> = {};
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return this.api.get(`${API_ENDPOINTS.ADMIN}/dashboard`, params);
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

  getPayments(): Observable<unknown> {
    return this.api.get(`${API_ENDPOINTS.ADMIN}/payments`);
  }

  updateUserStatus(id: number, status: string): Observable<unknown> {
    return this.api.put(`${API_ENDPOINTS.ADMIN}/users/${id}/status`, { status });
  }

  activateProduct(id: number): Observable<unknown> {
    return this.api.put(`${API_ENDPOINTS.PRODUCTS}/${id}/activate`, {});
  }

  deactivateProduct(id: number): Observable<unknown> {
    return this.api.put(`${API_ENDPOINTS.PRODUCTS}/${id}/deactivate`, {});
  }

  exportSalesCsv(from?: string, to?: string): Observable<unknown> {
    const params: Record<string, string> = {};
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return this.api.get(`${API_ENDPOINTS.ADMIN}/reports/sales.csv`, params);
  }
}

@Injectable({ providedIn: 'root' })
export class PaymentService {
  constructor(private api: ApiService) {}

  verify(payload: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }): Observable<unknown> {
    return this.api.post(`${API_ENDPOINTS.PAYMENTS}/verify`, payload);
  }

  cancel(order_id: number): Observable<unknown> {
    return this.api.post(`${API_ENDPOINTS.PAYMENTS}/cancel`, { order_id });
  }
}
