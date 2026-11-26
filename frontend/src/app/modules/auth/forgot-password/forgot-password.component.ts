import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: '../login/login.component.scss'
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  step: 'email' | 'reset' | 'done' = 'email';
  loading = false;
  error = '';
  info = '';

  emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  resetForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    otp: ['', [Validators.required, Validators.minLength(6)]],
    new_password: ['', [Validators.required, Validators.minLength(6)]]
  });

  sendOtp(): void {
    if (this.emailForm.invalid) return;
    this.loading = true;
    this.error = '';
    const email = this.emailForm.value.email!;
    this.auth.forgotPassword(email).subscribe({
      next: (r: any) => {
        this.loading = false;
        this.step = 'reset';
        this.resetForm.patchValue({ email });
        this.info = r.data?.otp
          ? `Development OTP: ${r.data.otp}`
          : 'If that email exists, an OTP has been sent.';
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Unable to send OTP';
      }
    });
  }

  resetPassword(): void {
    if (this.resetForm.invalid) return;
    this.loading = true;
    this.error = '';
    this.auth.resetPassword(this.resetForm.getRawValue() as { email: string; otp: string; new_password: string }).subscribe({
      next: () => {
        this.loading = false;
        this.step = 'done';
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Reset failed';
      }
    });
  }
}
