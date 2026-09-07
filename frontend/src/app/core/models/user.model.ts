export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  mobile: string;
  role: string;
  status: string;
  profile_image?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
