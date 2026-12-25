import type { SectionType } from '../types/auth.types';

export function getSectionLabel(section?: string): string {
  switch (section) {
    case 'cub_bulbul':
      return 'Cubs & Bulbuls';
    case 'scout_guide':
      return 'Scouts & Guides';
    case 'rover_ranger':
      return 'Rovers & Rangers';
    case 'all':
      return 'All Sections';
    default:
      return section || 'General';
  }
}

export function getSectionBadgeClass(section?: string): string {
  switch (section) {
    case 'cub_bulbul':
      return 'badge-blue';
    case 'scout_guide':
      return 'badge-green';
    case 'rover_ranger':
      return 'badge-maroon';
    default:
      return 'badge-navy';
  }
}

export function getSectionAccentColor(section?: SectionType | 'all'): string {
  switch (section) {
    case 'cub_bulbul':
      return 'var(--color-cub-blue)';
    case 'scout_guide':
      return 'var(--color-scout-green)';
    case 'rover_ranger':
      return 'var(--color-rover-maroon)';
    default:
      return 'var(--color-navy)';
  }
}

export function getStatusBadgeClass(status?: string): string {
  switch (status) {
    case 'approved':
    case 'returned':
    case 'completed':
      return 'badge-green';
    case 'pending':
    case 'requested':
    case 'upcoming':
      return 'badge-gold';
    case 'revision':
    case 'issued':
    case 'ongoing':
      return 'badge-blue';
    case 'rejected':
    case 'cancelled':
      return 'badge-danger';
    default:
      return 'badge-neutral';
  }
}
