import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../core/services/product.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss'
})
export class AdminDashboardComponent implements OnInit {
  private adminService = inject(AdminService);
  dashboard: any = null;
  loading = true;

  ngOnInit(): void {
    this.adminService.getDashboard().subscribe({
      next: (r: any) => { this.dashboard = r.data; this.loading = false; },
      error: () => this.loading = false
    });
  }
}
