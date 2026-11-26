import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { OrderService, CartService, PaymentService } from '../../core/services/product.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints';
import { Address } from '../../core/models/order.model';
import { AuthService } from '../../core/services/auth.service';

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss'
})
export class CheckoutComponent implements OnInit {
  private fb = inject(FormBuilder);
  private orderService = inject(OrderService);
  private cartService = inject(CartService);
  private paymentService = inject(PaymentService);
  private http = inject(HttpClient);
  private router = inject(Router);
  private auth = inject(AuthService);

  addresses: Address[] = [];
  selectedAddressId: number | null = null;
  paymentMethod = 'cod';
  couponCode = '';
  summary: any = null;
  loading = true;
  placing = false;
  error = '';

  addressForm: FormGroup = this.fb.group({
    full_name: ['', Validators.required],
    mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    address_line1: ['', Validators.required],
    address_line2: [''],
    city: ['', Validators.required],
    state: ['', Validators.required],
    pincode: ['', Validators.required],
    country: ['India']
  });

  showAddressForm = false;

  ngOnInit(): void {
    this.cartService.getSummary().subscribe({
      next: (r: any) => { this.summary = r.data; this.loading = false; }
    });
    this.loadAddresses();
  }

  loadAddresses(): void {
    this.http.get<any>(API_ENDPOINTS.ADDRESSES).subscribe({
      next: (r) => {
        this.addresses = r.data || [];
        const defaultAddr = this.addresses.find(a => a.is_default);
        this.selectedAddressId = defaultAddr?.id || this.addresses[0]?.id || null;
      }
    });
  }

  saveAddress(): void {
    if (this.addressForm.invalid) return;
    this.http.post<any>(API_ENDPOINTS.ADDRESSES, { ...this.addressForm.value, is_default: true }).subscribe({
      next: (r) => {
        this.showAddressForm = false;
        this.loadAddresses();
        this.selectedAddressId = r.data?.id;
      }
    });
  }

  applyCoupon(): void {
    if (!this.couponCode) return;
    this.cartService.applyCoupon(this.couponCode).subscribe({
      next: (r: any) => {
        if (this.summary) {
          this.summary.discount = r.data.discount;
          this.summary.total = r.data.total + (this.summary.shipping || 0);
        }
      },
      error: (err) => this.error = err.error?.message || 'Invalid coupon'
    });
  }

  placeOrder(): void {
    if (!this.selectedAddressId) {
      this.error = 'Please select or add a delivery address';
      return;
    }
    this.placing = true;
    this.error = '';

    this.orderService.createOrder({
      address_id: this.selectedAddressId,
      payment_method: this.paymentMethod,
      coupon_code: this.couponCode || undefined
    }).subscribe({
      next: (r: any) => {
        const data = r.data;
        if (this.paymentMethod === 'razorpay' && data.razorpay) {
          this.openRazorpay(data.orderId, data.razorpay);
          return;
        }
        this.placing = false;
        this.router.navigate(['/orders', data.orderId]);
      },
      error: (err: { error?: { message?: string } }) => {
        this.placing = false;
        this.error = err.error?.message || 'Order failed';
      }
    });
  }

  private openRazorpay(orderId: number, razorpay: { key: string; razorpay_order_id: string; amount: number; currency: string }): void {
    if (!window.Razorpay) {
      this.placing = false;
      this.error = 'Razorpay checkout script failed to load';
      return;
    }
    const user = this.auth.currentUser();
    const rzp = new window.Razorpay({
      key: razorpay.key,
      amount: razorpay.amount,
      currency: razorpay.currency,
      name: 'FashionHub',
      description: 'Order payment',
      order_id: razorpay.razorpay_order_id,
      prefill: {
        name: `${user?.first_name || ''} ${user?.last_name || ''}`.trim(),
        email: user?.email,
        contact: user?.mobile
      },
      theme: { color: '#8B2252' },
      handler: (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        this.paymentService.verify(response).subscribe({
          next: () => {
            this.placing = false;
            this.router.navigate(['/orders', orderId]);
          },
          error: (err) => {
            this.placing = false;
            this.error = err.error?.message || 'Payment verification failed';
          }
        });
      },
      modal: {
        ondismiss: () => {
          this.paymentService.cancel(orderId).subscribe({
            next: () => {
              this.placing = false;
              this.error = 'Payment was cancelled. Stock has been restored.';
            },
            error: () => {
              this.placing = false;
              this.error = 'Payment was cancelled.';
            }
          });
        }
      }
    });
    rzp.open();
  }
}
