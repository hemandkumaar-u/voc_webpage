import mongoose, { Document, Schema, Types } from 'mongoose';
import { SECTION_TYPES, SectionType } from '../middleware/role.middleware';

export interface IPatrol extends Document {
  name: string;
  section: SectionType;
  motto?: string;
  emblemUrl?: string;
  leaderName?: string;
  leader?: Types.ObjectId;
  secondLeaderName?: string;
  secondLeader?: Types.ObjectId;
  troopLeaderName?: string;
  troopLeader?: Types.ObjectId;
  assistantTroopLeaderName?: string;
  assistantTroopLeader?: Types.ObjectId;
  members: Types.ObjectId[];
  points: number;
  weeklyDuties: string[];
  attendancePercent: number;
  badgeCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const patrolSchema = new Schema<IPatrol>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    section: { type: String, enum: SECTION_TYPES, default: 'scout_guide' },
    motto: { type: String, trim: true },
    emblemUrl: { type: String, trim: true },
    leaderName: { type: String, trim: true },
    leader: { type: Schema.Types.ObjectId, ref: 'User' },
    secondLeaderName: { type: String, trim: true },
    secondLeader: { type: Schema.Types.ObjectId, ref: 'User' },
    troopLeaderName: { type: String, trim: true },
    troopLeader: { type: Schema.Types.ObjectId, ref: 'User' },
    assistantTroopLeaderName: { type: String, trim: true },
    assistantTroopLeader: { type: Schema.Types.ObjectId, ref: 'User' },
    members: { type: [{ type: Schema.Types.ObjectId, ref: 'User' }], default: [] },
    points: { type: Number, default: 0, min: 0 },
    weeklyDuties: { type: [String], default: [] },
    attendancePercent: { type: Number, default: 0, min: 0, max: 100 },
    badgeCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

patrolSchema.index({ points: -1, section: 1 });

export const Patrol = mongoose.model<IPatrol>('Patrol', patrolSchema);
