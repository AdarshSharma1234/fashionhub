import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/services/product.service';

interface PaymentRow {
  id: number;
  customer: string;
  email: string;
  amount: number;
  method: string;
  status: string;
  date: string | Date;
  order_number?: string;
}

@Component({
  selector: 'app-admin-payments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-payments.component.html',
  styleUrl: './admin-payments.component.css'
})
export class AdminPaymentsComponent implements OnInit {
  private adminService = inject(AdminService);

  searchText = '';
  selectedStatus = 'All';
  payments: PaymentRow[] = [];
  loading = true;
  errorMessage = '';

  private readonly statusLabels: Record<string, string> = {
    success: 'Completed',
    pending: 'Pending',
    failed: 'Failed',
    refunded: 'Refunded'
  };

  ngOnInit(): void {
    this.loadPayments();
  }

  loadPayments(): void {
    this.loading = true;
    this.errorMessage = '';

    this.adminService.getPayments().subscribe({
      next: (res: any) => {
        const rows = Array.isArray(res?.data) ? res.data : [];
        this.payments = rows.map((p: any) => this.mapPayment(p));
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage =
          err?.error?.message || 'Unable to load payments from the server.';
      }
    });
  }

  private mapPayment(p: any): PaymentRow {
    const rawStatus = String(p.payment_status || 'pending').toLowerCase();
    return {
      id: p.id,
      customer: `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Customer',
      email: p.email || '',
      amount: Number(p.amount) || 0,
      method: p.payment_method || 'N/A',
      status: this.statusLabels[rawStatus] || rawStatus,
      date: p.created_at,
      order_number: p.order_number
    };
  }

  get filteredPayments(): PaymentRow[] {
    return this.payments.filter((payment) => {
      const search = this.searchText.toLowerCase().trim();
      const matchesSearch =
        !search ||
        payment.customer.toLowerCase().includes(search) ||
        payment.email.toLowerCase().includes(search) ||
        payment.id.toString().includes(search) ||
        (payment.order_number || '').toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'All' ||
        payment.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  get totalRevenue(): number {
    return this.payments
      .filter((payment) => payment.status === 'Completed')
      .reduce((total, payment) => total + payment.amount, 0);
  }

  get completedCount(): number {
    return this.payments.filter((payment) => payment.status === 'Completed').length;
  }

  get pendingCount(): number {
    return this.payments.filter((payment) => payment.status === 'Pending').length;
  }

  get failedCount(): number {
    return this.payments.filter((payment) => payment.status === 'Failed').length;
  }
}
