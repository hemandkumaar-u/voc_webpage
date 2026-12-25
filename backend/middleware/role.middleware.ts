import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/apiError.util';

export const CANONICAL_ROLES = [
  'cub_bulbul',
  'scout_guide',
  'rover_ranger',
  'scouter_leader',
  'admin',
] as const;

export type UserRole = (typeof CANONICAL_ROLES)[number];

export const UNIT_TYPES = [
  'cub',
  'bulbul',
  'scout',
  'guide',
  'rover',
  'ranger',
  'leader',
  'admin',
] as const;

export type UnitType = (typeof UNIT_TYPES)[number];

export const SECTION_TYPES = ['cub_bulbul', 'scout_guide', 'rover_ranger'] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

const ROLE_ALIAS_MAP: Record<string, UserRole> = {
  cub: 'cub_bulbul',
  bulbul: 'cub_bulbul',
  bullbull: 'cub_bulbul',
  cub_bulbul: 'cub_bulbul',
  scout: 'scout_guide',
  guide: 'scout_guide',
  scout_guide: 'scout_guide',
  rover: 'rover_ranger',
  ranger: 'rover_ranger',
  rover_ranger: 'rover_ranger',
  leader: 'scouter_leader',
  scouter: 'scouter_leader',
  scouter_leader: 'scouter_leader',
  admin: 'admin',
};

export function normalizeRole(value: string): UserRole | null {
  return ROLE_ALIAS_MAP[value.trim().toLowerCase()] ?? null;
}

export function normalizeUnit(value?: string): UnitType | undefined {
  if (!value) {
    return undefined;
  }
  const normalized = value.trim().toLowerCase();
  if (normalized === 'bullbull') {
    return 'bulbul';
  }
  if ((UNIT_TYPES as readonly string[]).includes(normalized)) {
    return normalized as UnitType;
  }
  return undefined;
}

export function roleMiddleware(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(ApiError.unauthorized('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(ApiError.forbidden('You do not have permission to access this resource'));
      return;
    }

    next();
  };
}
