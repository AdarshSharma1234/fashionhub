import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/user.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="container profile-page">
      <h1>My Profile</h1>

      @if (loading) {
        <div class="profile-card">Loading profile...</div>
      } @else if (loadError) {
        <div class="profile-card">
          <p class="error">{{ loadError }}</p>
          <button type="button" class="retry-btn" (click)="loadProfile()">Retry</button>
        </div>
      } @else if (user) {
        <div class="profile-card">
          <div class="avatar">
            {{ getInitials(user) }}
          </div>

          <div class="profile-info">
            @if (!editing) {
              <h2>{{ user.first_name }} {{ user.last_name || '' }}</h2>
              <p><strong>Email:</strong> {{ user.email }}</p>
              <p><strong>Mobile:</strong> {{ user.mobile }}</p>
              <span class="role-badge">{{ user.role }}</span>
              <div class="actions">
                <button type="button" class="edit-btn" (click)="startEdit()">Edit Profile</button>
              </div>
            } @else {
              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()">
                <div class="form-row">
                  <label for="first_name">First name</label>
                  <input id="first_name" formControlName="first_name" />
                </div>
                <div class="form-row">
                  <label for="last_name">Last name</label>
                  <input id="last_name" formControlName="last_name" />
                </div>
                <div class="form-row">
                  <label for="mobile">Mobile</label>
                  <input id="mobile" formControlName="mobile" />
                </div>
                <p class="email-note">Email: {{ user.email }}</p>

                @if (saveError) {
                  <p class="error">{{ saveError }}</p>
                }
                @if (saveSuccess) {
                  <p class="success">{{ saveSuccess }}</p>
                }

                <div class="actions">
                  <button type="submit" class="edit-btn" [disabled]="saving || profileForm.invalid">
                    {{ saving ? 'Saving...' : 'Save Changes' }}
                  </button>
                  <button type="button" class="cancel-btn" [disabled]="saving" (click)="cancelEdit()">
                    Cancel
                  </button>
                </div>
              </form>
            }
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
    .profile-page { padding: 2rem 0; }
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
      align-items: flex-start;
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
    .profile-info { flex: 1; width: 100%; }
    .profile-info h2 { margin: 0 0 0.5rem; color: #333; }
    .profile-info p { margin: 0.4rem 0; color: var(--text-muted); }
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
    .actions { display: flex; gap: 0.75rem; margin-top: 1.25rem; flex-wrap: wrap; }
    .edit-btn, .retry-btn {
      border: none;
      background: var(--primary, #6b2d5c);
      color: #fff;
      padding: 0.55rem 1rem;
      border-radius: 8px;
      cursor: pointer;
    }
    .cancel-btn {
      border: 1px solid #ddd;
      background: #fff;
      padding: 0.55rem 1rem;
      border-radius: 8px;
      cursor: pointer;
    }
    .form-row { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.9rem; }
    .form-row label { font-size: 0.85rem; color: var(--text-muted); }
    .form-row input {
      padding: 0.65rem 0.75rem;
      border: 1px solid #ddd;
      border-radius: 8px;
      font-size: 0.95rem;
    }
    .email-note { font-size: 0.9rem; }
    .error { color: #c53030; }
    .success { color: #2e7d32; }
    @media (max-width: 640px) {
      .profile-card { flex-direction: column; align-items: center; text-align: center; }
      .form-row { text-align: left; }
      .actions { justify-content: center; }
    }
  `]
})
export class ProfileComponent implements OnInit {
  auth = inject(AuthService);
  private fb = inject(FormBuilder);

  user: User | null = null;
  loading = true;
  loadError = '';
  editing = false;
  saving = false;
  saveError = '';
  saveSuccess = '';

  profileForm = this.fb.group({
    first_name: ['', [Validators.required, Validators.minLength(2)]],
    last_name: [''],
    mobile: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]]
  });

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    this.loadError = '';

    this.auth.getProfile().subscribe({
      next: (profile) => {
        this.user = profile;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.user = this.auth.currentUser();
        this.loadError = err?.error?.message || 'Unable to load profile.';
      }
    });
  }

  startEdit(): void {
    if (!this.user) return;

    this.profileForm.reset({
      first_name: this.user.first_name || '',
      last_name: this.user.last_name || '',
      mobile: this.user.mobile || ''
    });
    this.editing = true;
    this.saveError = '';
    this.saveSuccess = '';
  }

  cancelEdit(): void {
    this.editing = false;
    this.saveError = '';
    this.saveSuccess = '';
  }

  saveProfile(): void {
    if (this.profileForm.invalid || this.saving) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const value = this.profileForm.getRawValue();
    this.saving = true;
    this.saveError = '';
    this.saveSuccess = '';

    this.auth.updateProfile({
      first_name: String(value.first_name || '').trim(),
      last_name: String(value.last_name || '').trim(),
      mobile: String(value.mobile || '').trim()
    }).subscribe({
      next: (profile) => {
        this.user = profile;
        this.saving = false;
        this.saveSuccess = 'Profile updated successfully.';
        this.editing = false;
      },
      error: (err) => {
        this.saving = false;
        this.saveError = err?.error?.message || 'Failed to update profile.';
      }
    });
  }

  getInitials(profile: User): string {
    const first = profile?.first_name?.charAt(0) || '';
    const last = profile?.last_name?.charAt(0) || '';
    return `${first}${last}`;
  }
}
