export interface UserProfile {
  id: number;
  username: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: string;
}

export interface UpdateProfileRequest {
  username: string;
  firstName: string;
  lastName: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
