import { ACCESS_TOKEN_KEY, TOKEN_TYPE_KEY, apiClient } from '@/api/apiClient';

import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/auth';

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>('/api/auth/login', request);

  saveAuthSession(response.data);

  return response.data;
}

export async function register(request: RegisterRequest): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>('/api/auth/register', request);

  saveAuthSession(response.data);

  return response.data;
}

export function saveAuthSession(auth: AuthResponse): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, auth.token);
  localStorage.setItem(TOKEN_TYPE_KEY, auth.tokenType);
}

export function clearAuthSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(TOKEN_TYPE_KEY);
}
