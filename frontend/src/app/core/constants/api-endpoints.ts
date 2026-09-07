import { environment } from '../../../environments/environment';

export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: `${environment.apiUrl}/auth/register`,
    LOGIN: `${environment.apiUrl}/auth/login`,
    LOGOUT: `${environment.apiUrl}/auth/logout`,
    PROFILE: `${environment.apiUrl}/auth/profile`,
    REFRESH: `${environment.apiUrl}/auth/refresh-token`,
    FORGOT_PASSWORD: `${environment.apiUrl}/auth/forgot-password`,
    RESET_PASSWORD: `${environment.apiUrl}/auth/reset-password`,
    VERIFY_OTP: `${environment.apiUrl}/auth/verify-otp`,
  },
  PRODUCTS: `${environment.apiUrl}/products`,
  CATEGORIES: `${environment.apiUrl}/categories`,
  BRANDS: `${environment.apiUrl}/brands`,
  CART: `${environment.apiUrl}/cart`,
  WISHLIST: `${environment.apiUrl}/wishlist`,
  ORDERS: `${environment.apiUrl}/orders`,
  ADDRESSES: `${environment.apiUrl}/addresses`,
  BANNERS: `${environment.apiUrl}/banners`,
  COUPONS: `${environment.apiUrl}/coupons`,
  PAYMENTS: `${environment.apiUrl}/payments`,
  REVIEWS: `${environment.apiUrl}/reviews`,
  ADMIN: `${environment.apiUrl}/admin`,
};
