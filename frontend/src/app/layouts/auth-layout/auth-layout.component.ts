import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <div class="auth-layout">
      <div class="auth-brand">
        <h1>✦ FashionHub</h1>
        <p>Elegant Ladies' Fashion</p>
      </div>
      <div class="auth-form-container">
        <router-outlet />
      </div>
    </div>
  `,
  styles: [`
    .auth-layout {
      min-height: 100vh;
      display: flex;
      background: linear-gradient(135deg, #faf7f5 0%, #f5e6f0 50%, #faf7f5 100%);
    }
    .auth-brand {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 2rem;
      background: var(--primary);
      color: #fff;

      h1 {
        font-family: 'Playfair Display', serif;
        font-size: 2.5rem;
        margin-bottom: 0.5rem;
      }
      p { opacity: 0.85; font-size: 1.1rem; }
    }
    .auth-form-container {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
    }
    @media (max-width: 768px) {
      .auth-layout { flex-direction: column; }
      .auth-brand { padding: 2rem 1rem; h1 { font-size: 1.8rem; } }
    }
  `]
})
export class AuthLayoutComponent {}
