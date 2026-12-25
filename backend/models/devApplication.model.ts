import mongoose, { Document, Schema, Types } from 'mongoose';
import { TEAM_CATEGORIES, TeamCategory } from './teamMember.model';

export type DevScoutStatus = 'current_member' | 'alumni' | 'volunteer';
export type DevApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface IDevApplication extends Document {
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
  status: DevApplicationStatus;
  reviewRemarks?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  provisionedTeamMember?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const devApplicationSchema = new Schema<IDevApplication>(
  {
    applicationId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    scoutStatus: {
      type: String,
      enum: ['current_member', 'alumni', 'volunteer'],
      default: 'current_member',
    },
    scoutIdOrBatch: { type: String, trim: true },
    categories: {
      type: [String],
      enum: TEAM_CATEGORIES,
      required: true,
    },
    skills: { type: [String], default: [] },
    githubUrl: { type: String, trim: true },
    linkedinUrl: { type: String, trim: true },
    portfolioUrl: { type: String, trim: true },
    availability: { type: String, trim: true },
    motivation: { type: String, required: true, trim: true },
    experience: { type: String, trim: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reviewRemarks: { type: String, trim: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    provisionedTeamMember: { type: Schema.Types.ObjectId, ref: 'TeamMember' },
  },
  { timestamps: true },
);

devApplicationSchema.index({ status: 1, createdAt: -1 });
devApplicationSchema.index({ email: 1 });

export const DevApplication = mongoose.model<IDevApplication>('DevApplication', devApplicationSchema);
