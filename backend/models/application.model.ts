import mongoose, { Document, Schema, Types } from 'mongoose';
import { SECTION_TYPES, SectionType, UNIT_TYPES, UnitType } from '../middleware/role.middleware';

export interface IApplication extends Document {
  applicationId: string;
  applicantType: 'scout_member' | 'adult_volunteer';
  fullName: string;
  email: string;
  phone: string;
  dob: Date;
  gender: 'male' | 'female' | 'other';
  section: SectionType;
  unit?: UnitType;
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
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  provisionedUser?: Types.ObjectId;
  provisionedScoutId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const applicationSchema = new Schema<IApplication>(
  {
    applicationId: { type: String, required: true, unique: true, trim: true },
    applicantType: {
      type: String,
      enum: ['scout_member', 'adult_volunteer'],
      default: 'scout_member',
    },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    section: { type: String, enum: SECTION_TYPES, required: true },
    unit: { type: String, enum: UNIT_TYPES },
    isRailwayWard: { type: Boolean, default: false },
    employeeId: { type: String, trim: true },
    department: { type: String, trim: true },
    schoolOrCollege: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    guardianName: { type: String, required: true, trim: true },
    guardianPhone: { type: String, required: true, trim: true },
    guardianRelation: { type: String, trim: true },
    photoUrl: { type: String, trim: true },
    dobProofUrl: { type: String, trim: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    reviewRemarks: { type: String, trim: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    provisionedUser: { type: Schema.Types.ObjectId, ref: 'User' },
    provisionedScoutId: { type: String, trim: true },
  },
  { timestamps: true },
);

applicationSchema.index({ status: 1, createdAt: -1 });
applicationSchema.index({ email: 1 });

export const Application = mongoose.model<IApplication>('Application', applicationSchema);
