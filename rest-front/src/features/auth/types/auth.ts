export interface LoginRequest {
  login: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
}

export interface AuthState {
  token: string | null;
  tokenType: string;
  expiresIn: number | null;
  isAuthenticated: boolean;
}
