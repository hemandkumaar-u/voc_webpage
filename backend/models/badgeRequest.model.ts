import mongoose, { Document, Schema, Types } from 'mongoose';
import { SECTION_TYPES, SectionType } from '../middleware/role.middleware';

export const BADGE_STAGES = [
  'pravesh',
  'pratham_sopan',
  'dwitiya_sopan',
  'tritiya_sopan',
  'charan',
  'nipun',
  'golden_arrow',
  'rajya_puraskar',
  'rashtrapati_award',
  'proficiency',
] as const;

export type BadgeStage = (typeof BADGE_STAGES)[number];

export const HONOR_STAGES: readonly BadgeStage[] = [
  'golden_arrow',
  'rajya_puraskar',
  'rashtrapati_award',
];

export interface IBadgeRequest extends Document {
  user: Types.ObjectId;
  badgeType: 'advancement' | 'proficiency' | 'honor';
  badgeName: string;
  stage: BadgeStage;
  section: SectionType;
  description?: string;
  evidenceUrl?: string;
  status: 'pending' | 'approved' | 'revision';
  remarks?: string;
  awardedDate?: Date;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  isHonor: boolean;
  batchYear?: number;
  createdAt: Date;
  updatedAt: Date;
}

const badgeRequestSchema = new Schema<IBadgeRequest>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    badgeType: {
      type: String,
      enum: ['advancement', 'proficiency', 'honor'],
      default: 'advancement',
    },
    badgeName: { type: String, required: true, trim: true },
    stage: { type: String, enum: BADGE_STAGES, required: true },
    section: { type: String, enum: SECTION_TYPES, required: true },
    description: { type: String, trim: true },
    evidenceUrl: { type: String, trim: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'revision'],
      default: 'pending',
    },
    remarks: { type: String, trim: true },
    awardedDate: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    isHonor: { type: Boolean, default: false },
    batchYear: { type: Number },
  },
  { timestamps: true },
);

badgeRequestSchema.index({ status: 1, createdAt: -1 });
badgeRequestSchema.index({ isHonor: 1, status: 1, awardedDate: -1 });
badgeRequestSchema.index({ user: 1, createdAt: -1 });

export const BadgeRequest = mongoose.model<IBadgeRequest>('BadgeRequest', badgeRequestSchema);
