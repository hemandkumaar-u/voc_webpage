import type { SectionType, UserRole } from './auth.types';

export interface EventItem {
  _id: string;
  title: string;
  description: string;
  section: 'all' | SectionType;
  category:
    | 'camp'
    | 'rally'
    | 'railway_service'
    | 'training'
    | 'meeting'
    | 'community_service'
    | 'celebration';
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  startDate: string;
  endDate?: string;
  venue: string;
  bannerUrl?: string;
  maxParticipants?: number;
  registrationDeadline?: string;
  requiresRailwayConcession: boolean;
  registrations: Array<{
    user: string | { _id: string; name: string; scoutId: string; role: UserRole };
    registeredAt: string;
    status: 'registered' | 'attended' | 'cancelled';
  }>;
  createdAt?: string;
}

export interface GalleryItem {
  _id: string;
  title: string;
  caption?: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  section: 'all' | SectionType;
  category: 'camp' | 'rally' | 'railway_service' | 'training' | 'awards' | 'heritage' | 'general';
  approved: boolean;
  uploadedBy?: { _id: string; name: string; scoutId: string };
  createdAt: string;
}

export interface BadgeRequestItem {
  _id: string;
  user: string | { _id: string; name: string; scoutId: string; section?: SectionType; avatarUrl?: string; rank?: string };
  badgeType: 'advancement' | 'proficiency' | 'honor';
  badgeName: string;
  stage: string;
  section: SectionType;
  description?: string;
  evidenceUrl?: string;
  status: 'pending' | 'approved' | 'revision';
  remarks?: string;
  awardedDate?: string;
  isHonor: boolean;
  batchYear?: number;
  createdAt: string;
}

export interface ApplicationItem {
  _id: string;
  applicationId: string;
  applicantType: 'scout_member' | 'adult_volunteer';
  fullName: string;
  email: string;
  phone: string;
  dob: string;
  gender: 'male' | 'female' | 'other';
  section: SectionType;
  unit?: string;
  isRailwayWard: boolean;
  employeeId?: string;
  department?: string;
  schoolOrCollege?: string;
  address: string;
  guardianName: string;
  guardianPhone: string;
  guardianRelation?: string;
  photoUrl?: string;
  dobProofUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewRemarks?: string;
  provisionedScoutId?: string;
  createdAt: string;
}

export interface PatrolMemberRef {
  _id: string;
  name: string;
  scoutId: string;
  rank?: string;
  section?: SectionType;
}

export interface TroopLeadershipInfo {
  troopLeaderId: string | null;
  troopLeaderName: string;
  troopLeaderScoutId: string;
  assistantTroopLeaderId: string | null;
  assistantTroopLeaderName: string;
  assistantTroopLeaderScoutId: string;
}

export interface PatrolItem {
  _id: string;
  rank?: number;
  name: string;
  section: SectionType;
  motto?: string;
  emblemUrl?: string;
  leaderName?: string;
  leader?: PatrolMemberRef | string | null;
  secondLeaderName?: string;
  secondLeader?: PatrolMemberRef | string | null;
  troopLeaderName?: string;
  troopLeader?: PatrolMemberRef | string | null;
  assistantTroopLeaderName?: string;
  assistantTroopLeader?: PatrolMemberRef | string | null;
  members?: Array<PatrolMemberRef | string>;
  points: number;
  weeklyDuties: string[];
  attendancePercent: number;
  badgeCount: number;
}

export interface PatrolMutationPayload {
  name: string;
  section?: SectionType;
  motto?: string;
  leader?: string | null;
  leaderName?: string;
  secondLeader?: string | null;
  secondLeaderName?: string;
  troopLeader?: string | null;
  troopLeaderName?: string;
  assistantTroopLeader?: string | null;
  assistantTroopLeaderName?: string;
  members?: string[];
  points?: number;
  weeklyDuties?: string[];
  attendancePercent?: number;
  badgeCount?: number;
}

export interface EquipmentItem {
  _id: string;
  name: string;
  code: string;
  category: string;
  description?: string;
  totalQuantity: number;
  availableQuantity: number;
  condition: string;
  location?: string;
}

export interface EquipmentLoanItem {
  _id: string;
  loanId: string;
  item: EquipmentItem | string;
  borrower: string | { _id: string; name: string; scoutId: string; phone?: string };
  quantity: number;
  purpose: string;
  dueDate: string;
  status: 'requested' | 'issued' | 'returned';
  remarks?: string;
  createdAt: string;
}

export interface AnnouncementItem {
  _id: string;
  title: string;
  message: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  section: 'all' | SectionType;
  linkUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export type TeamCategory = 'ui_ux' | 'frontend' | 'backend_devops' | 'mentor';

export interface TeamMemberItem {
  _id: string;
  name: string;
  role: string;
  roles?: string[];
  group: 'tech_team' | 'leadership' | 'alumni';
  category?: TeamCategory;
  categories?: TeamCategory[];
  scoutRankOrBatch?: string;
  photoUrl?: string;
  contributions?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  behanceUrl?: string;
  order: number;
  isActive: boolean;
}

export type DevScoutStatus = 'current_member' | 'alumni' | 'volunteer';

export interface DevApplicationItem {
  _id: string;
  applicationId: string;
  fullName: string;
  email: string;
  phone: string;
  scoutStatus: DevScoutStatus;
  scoutIdOrBatch?: string;
  categories: TeamCategory[];
  skills: string[];
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  availability?: string;
  motivation: string;
  experience?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewRemarks?: string;
  provisionedTeamMember?: string;
  createdAt: string;
}

export interface AdminStats {
  totalActiveScouts: number;
  scoutsBySection: Record<string, number>;
  upcomingEventsCount: number;
  pendingBadgeApprovals: number;
  pendingGalleryUploads: number;
  pendingApplications: number;
}
