import { Injectable, signal, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap, map } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { ApiService } from './api.service';
import { StorageService } from './storage.service';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { AuthResponse, User } from '../models/user.model';
import { ROLES } from '../constants/roles';

interface JwtPayload {
  id: number;
  email: string;
  role: string;
  exp: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private storage = inject(StorageService);
  private router = inject(Router);

  private readonly TOKEN_KEY = 'access_token';
  private readonly REFRESH_KEY = 'refresh_token';
  private readonly USER_KEY = 'user';

  currentUser = signal<User | null>(this.storage.getObject<User>(this.USER_KEY));
  isLoggedIn = computed(() => !!this.currentUser());
  isAdmin = computed(() => {
    const role = this.currentUser()?.role;
    return role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN;
  });

  register(data: { first_name: string; last_name?: string; email: string; mobile: string; password: string }): Observable<unknown> {
    return this.api.post(API_ENDPOINTS.AUTH.REGISTER, data);
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.api.post<AuthResponse>(API_ENDPOINTS.AUTH.LOGIN, { email, password }).pipe(
      tap(res => this.setSession(res.data)),
      map(res => res.data)
    );
  }

  logout(): void {
    const refreshToken = this.storage.getItem(this.REFRESH_KEY);
    if (refreshToken) {
      this.api.post(API_ENDPOINTS.AUTH.LOGOUT, { refreshToken }).subscribe();
    }
    this.clearSession();
    this.router.navigate(['/auth/login']);
  }

  getRefreshToken(): string | null {
    return this.storage.getItem(this.REFRESH_KEY);
  }

  refreshAccessToken(): Observable<string> {
    const refreshToken = this.getRefreshToken();
    return this.api.post<{ accessToken: string }>(API_ENDPOINTS.AUTH.REFRESH, { refreshToken }).pipe(
      tap((res) => this.storage.setItem(this.TOKEN_KEY, res.data.accessToken)),
      map((res) => res.data.accessToken)
    );
  }

  forgotPassword(email: string): Observable<unknown> {
    return this.api.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, { email });
  }

  resetPassword(payload: { email: string; otp: string; new_password: string }): Observable<unknown> {
    return this.api.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, payload);
  }

  getProfile(): Observable<User> {
    return this.api.get<User>(API_ENDPOINTS.AUTH.PROFILE).pipe(
      tap((res) => {
        this.storage.setObject(this.USER_KEY, res.data);
        this.currentUser.set(res.data);
      }),
      map((res) => res.data)
    );
  }

  updateProfile(data: { first_name: string; last_name?: string; mobile: string }): Observable<User> {
    return this.api.put<User>(API_ENDPOINTS.AUTH.PROFILE, data).pipe(
      tap((res) => {
        this.storage.setObject(this.USER_KEY, res.data);
        this.currentUser.set(res.data);
      }),
      map((res) => res.data)
    );
  }

  getToken(): string | null {
    return this.storage.getItem(this.TOKEN_KEY);
  }

  isTokenValid(): boolean {
    const token = this.getToken();
    if (!token) return false;
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      return decoded.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  private setSession(data: AuthResponse): void {
    this.storage.setItem(this.TOKEN_KEY, data.accessToken);
    this.storage.setItem(this.REFRESH_KEY, data.refreshToken);
    this.storage.setObject(this.USER_KEY, data.user);
    this.currentUser.set(data.user);
  }

  private clearSession(): void {
    this.storage.removeItem(this.TOKEN_KEY);
    this.storage.removeItem(this.REFRESH_KEY);
    this.storage.removeItem(this.USER_KEY);
    this.currentUser.set(null);
  }
}
