import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { OrderService, CartService } from '../../core/services/product.service';
import { API_ENDPOINTS } from '../../core/constants/api-endpoints';
import { Address } from '../../core/models/order.model';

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
  private http = inject(HttpClient);
  private router = inject(Router);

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
    mobile: ['', Validators.required],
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
        this.placing = false;
        this.router.navigate(['/orders', r.data.orderId]);
      },
      error: (err: { error?: { message?: string } }) => {
        this.placing = false;
        this.error = err.error?.message || 'Order failed';
      }
    });
  }
}
