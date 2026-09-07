import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container profile-page">
      <h1>My Profile</h1>

      @if (auth.currentUser(); as user) {
        <div class="profile-card">
          <div class="avatar">
            {{ getInitials(user) }}
          </div>

          <div class="profile-info">
            <h2>{{ user.first_name }} {{ user.last_name || '' }}</h2>

            <p>
              <strong>Email:</strong>
              {{ user.email }}
            </p>

            <p>
              <strong>Mobile:</strong>
              {{ user.mobile }}
            </p>

            <span class="role-badge">
              {{ user.role }}
            </span>
          </div>
        </div>
      } @else {
        <div class="profile-card">
          <p>User information not available.</p>
        </div>
      }
    </div>
  `,
  styles: [`
    .profile-page {
      padding: 2rem 0;
    }

    h1 {
      font-family: 'Playfair Display', serif;
      color: var(--primary);
      margin-bottom: 2rem;
    }

    .profile-card {
      background: #fff;
      padding: 2rem;
      border-radius: 12px;
      display: flex;
      gap: 2rem;
      align-items: center;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    }

    .avatar {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: var(--primary);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.8rem;
      font-weight: 700;
      text-transform: uppercase;
      flex-shrink: 0;
    }

    .profile-info {
      flex: 1;
    }

    .profile-info h2 {
      margin: 0 0 0.5rem;
      color: #333;
    }

    .profile-info p {
      margin: 0.4rem 0;
      color: var(--text-muted);
    }

    .role-badge {
      display: inline-block;
      margin-top: 0.8rem;
      background: var(--primary-light);
      color: var(--primary);
      padding: 0.3rem 0.8rem;
      border-radius: 12px;
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: capitalize;
    }
  `]
})
export class ProfileComponent {
  auth = inject(AuthService);

  getInitials(user: any): string {
    const first = user?.first_name?.charAt(0) || '';
    const last = user?.last_name?.charAt(0) || '';
    return `${first}${last}`;
  }
}