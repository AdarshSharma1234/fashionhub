import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { OrderService } from '../../../core/services/product.service';
import { Order } from '../../../core/models/order.model';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-detail.component.html',
  styleUrl: './order-detail.component.scss'
})
export class OrderDetailComponent implements OnInit {
  private orderService = inject(OrderService);
  private route = inject(ActivatedRoute);

  order: Order | null = null;
  tracking: any[] = [];
  loading = true;

  ngOnInit(): void {
    const id = +this.route.snapshot.params['id'];
    this.orderService.getOrder(id).subscribe({
      next: (r: any) => { this.order = r.data; this.loading = false; }
    });
    this.orderService.getTracking(id).subscribe({
      next: (r: any) => this.tracking = r.data?.tracking || []
    });
  }
}
