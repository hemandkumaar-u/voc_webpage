import type { SectionType } from '../types/auth.types';

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  return /^[0-9+\-\s]{7,18}$/.test(phone.trim());
}

export function inferSectionFromDob(dob: string): SectionType {
  if (!dob) {
    return 'scout_guide';
  }
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) {
    return 'scout_guide';
  }
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  if (age <= 10) {
    return 'cub_bulbul';
  }
  if (age <= 17) {
    return 'scout_guide';
  }
  return 'rover_ranger';
}
