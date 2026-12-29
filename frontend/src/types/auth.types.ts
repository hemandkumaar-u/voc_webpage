export type UserRole =
  | 'cub_bulbul'
  | 'scout_guide'
  | 'rover_ranger'
  | 'scouter_leader'
  | 'admin';

export type SectionType = 'cub_bulbul' | 'scout_guide' | 'rover_ranger';

export interface UserProfile {
  id: string;
  _id?: string;
  scoutId: string;
  name: string;
  email: string;
  role: UserRole;
  unit?: string;
  section?: SectionType;
  phone?: string;
  dob?: string;
  gender?: 'male' | 'female' | 'other';
  avatarUrl?: string;
  patrol?: { _id: string; name: string; section: SectionType; motto?: string; points?: number } | string;
  rank?: string;
  attendancePercent: number;
  isRailwayWard: boolean;
  employeeId?: string;
  department?: string;
  guardianName?: string;
  guardianPhone?: string;
  address?: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface AuthSessionItem {
  sessionId: string;
  provider: 'local' | 'google';
  userAgent?: string;
  ipAddress?: string;
  lastActiveAt: string;
  expiresAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface AuthPayload {
  token: string;
  session?: { id: string; expiresAt: string };
  user: UserProfile;
}

export interface LoginRequest {
  email?: string;
  scoutId?: string;
  identifier?: string;
  password: string;
  role?: string;
  turnstileToken?: string;
  website?: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: string;
  phone?: string;
  isRailwayWard?: boolean;
  employeeId?: string;
  department?: string;
  turnstileToken?: string;
  website?: string;
}
