export type UserRole = "customer" | "kitchen" | "rider" | "admin";

export interface UserProfile {
  id: string;
  phone: string;
  name: string;
  email?: string;
  role: UserRole;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  refreshToken?: string;
  expiresAt: number;
  user: UserProfile;
}
