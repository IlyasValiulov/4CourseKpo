import { apiClient } from '@/api/apiClient';

import type {
  ChangePasswordRequest,
  UpdateProfileRequest,
  UserProfile,
} from '@/features/users/types/user';

export async function getCurrentUserProfile(): Promise<UserProfile> {
  const response = await apiClient.get<UserProfile>('/api/users/me');

  return response.data;
}

export async function updateCurrentUserProfile(
  request: UpdateProfileRequest,
): Promise<UserProfile> {
  const response = await apiClient.put<UserProfile>('/api/users/me', request);

  return response.data;
}

export async function changeCurrentUserPassword(request: ChangePasswordRequest): Promise<void> {
  await apiClient.patch('/api/users/me/password', request);
}

export async function getPublicUserProfile(userId: number): Promise<UserProfile> {
  const response = await apiClient.get<UserProfile>(`/api/users/public/${userId}`);

  return response.data;
}
