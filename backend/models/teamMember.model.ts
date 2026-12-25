import mongoose, { Document, Schema } from 'mongoose';

export const TEAM_CATEGORIES = ['ui_ux', 'frontend', 'backend_devops', 'mentor'] as const;
export type TeamCategory = (typeof TEAM_CATEGORIES)[number];

export interface ITeamMember extends Document {
  name: string;
  role: string;
  roles: string[];
  group: 'tech_team' | 'leadership' | 'alumni';
  category?: TeamCategory;
  categories: TeamCategory[];
  scoutRankOrBatch?: string;
  photoUrl?: string;
  contributions?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  behanceUrl?: string;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const teamMemberSchema = new Schema<ITeamMember>(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    roles: { type: [String], default: [] },
    group: {
      type: String,
      enum: ['tech_team', 'leadership', 'alumni'],
      required: true,
    },
    category: {
      type: String,
      enum: TEAM_CATEGORIES,
    },
    categories: {
      type: [String],
      enum: TEAM_CATEGORIES,
      default: [],
    },
    scoutRankOrBatch: { type: String, trim: true },
    photoUrl: { type: String, trim: true },
    contributions: { type: String, trim: true },
    githubUrl: { type: String, trim: true },
    linkedinUrl: { type: String, trim: true },
    behanceUrl: { type: String, trim: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

teamMemberSchema.index({ group: 1, categories: 1, order: 1 });
teamMemberSchema.index({ group: 1, category: 1, order: 1 });

export const TeamMember = mongoose.model<ITeamMember>('TeamMember', teamMemberSchema);
