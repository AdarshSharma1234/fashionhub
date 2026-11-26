import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../core/services/product.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="admin-users">
      <h2>User Management</h2>

      @if (errorMessage) {
        <div class="banner error">{{ errorMessage }}</div>
      }
      @if (successMessage) {
        <div class="banner success">{{ successMessage }}</div>
      }

      @if (loading) {
        <div class="loading">Loading...</div>
      } @else if (!users.length) {
        <div class="empty">No users found.</div>
      } @else {
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Email</th>
              <th>Mobile</th>
              <th>Role</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            @for (u of users; track u.id) {
              <tr>
                <td>{{ u.id }}</td>
                <td>{{ u.first_name }} {{ u.last_name }}</td>
                <td>{{ u.email }}</td>
                <td>{{ u.mobile }}</td>
                <td><span class="role">{{ u.role }}</span></td>
                <td>
                  <span class="status" [class.active]="u.status === 'active'">
                    {{ u.status }}
                  </span>
                </td>
                <td>
                  <div class="actions">
                    @if (u.status !== 'active') {
                      <button
                        type="button"
                        class="action-btn"
                        [disabled]="updatingId === u.id"
                        (click)="setStatus(u, 'active')"
                      >
                        Activate
                      </button>
                    }
                    @if (u.status !== 'blocked') {
                      <button
                        type="button"
                        class="action-btn danger"
                        [disabled]="updatingId === u.id"
                        (click)="setStatus(u, 'blocked')"
                      >
                        Block
                      </button>
                    }
                    @if (u.status === 'active') {
                      <button
                        type="button"
                        class="action-btn"
                        [disabled]="updatingId === u.id"
                        (click)="setStatus(u, 'inactive')"
                      >
                        Deactivate
                      </button>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: [`
    h2 { color: var(--primary); margin-bottom: 1.5rem; }
    table { width: 100%; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.06); border-collapse: collapse; }
    th { text-align: left; padding: 1rem; background: #f8f5f8; color: var(--text-muted); font-size: 0.85rem; }
    td { padding: 0.75rem 1rem; border-bottom: 1px solid #f0f0f0; font-size: 0.9rem; vertical-align: middle; }
    .role { text-transform: capitalize; background: #e8eaf6; padding: 0.2rem 0.6rem; border-radius: 10px; font-size: 0.8rem; }
    .status { text-transform: capitalize; padding: 0.2rem 0.6rem; border-radius: 10px; font-size: 0.8rem; background: #fde8e8; color: #c53030; }
    .status.active { background: #e8f5e9; color: #2e7d32; }
    .loading, .empty { text-align: center; padding: 3rem; color: var(--text-muted); }
    .actions { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .action-btn {
      border: 1px solid #ddd;
      background: #fff;
      padding: 0.3rem 0.65rem;
      border-radius: 8px;
      cursor: pointer;
      font-size: 0.75rem;
    }
    .action-btn.danger { border-color: #f5c2c2; color: #c53030; }
    .action-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .banner { margin-bottom: 1rem; padding: 0.75rem 1rem; border-radius: 8px; font-size: 0.9rem; }
    .banner.error { background: #fde8e8; color: #c53030; }
    .banner.success { background: #e8f5e9; color: #2e7d32; }
  `]
})
export class AdminUsersComponent implements OnInit {
  private adminService = inject(AdminService);
  users: any[] = [];
  loading = true;
  updatingId: number | null = null;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.errorMessage = '';

    this.adminService.getUsers().subscribe({
      next: (r: any) => {
        this.users = r.data?.users || r.data || [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Unable to load users.';
      }
    });
  }

  setStatus(user: any, status: string): void {
    this.updatingId = user.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.adminService.updateUserStatus(user.id, status).subscribe({
      next: (res: any) => {
        this.updatingId = null;
        user.status = res?.data?.status || status;
        this.successMessage = `${user.first_name}'s status updated to ${user.status}.`;
      },
      error: (err) => {
        this.updatingId = null;
        this.errorMessage =
          err?.error?.message || 'Failed to update user status.';
      }
    });
  }
}
