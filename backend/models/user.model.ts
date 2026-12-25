import bcrypt from 'bcryptjs';
import mongoose, { Document, Schema, Types } from 'mongoose';
import {
  CANONICAL_ROLES,
  SECTION_TYPES,
  SectionType,
  UNIT_TYPES,
  UnitType,
  UserRole,
} from '../middleware/role.middleware';

export interface IUser extends Document {
  scoutId: string;
  name: string;
  email: string;
  password: string;
  googleId?: string;
  authProvider: 'local' | 'google';
  role: UserRole;
  unit?: UnitType;
  section?: SectionType;
  phone?: string;
  dob?: Date;
  gender?: 'male' | 'female' | 'other';
  avatarUrl?: string;
  patrol?: Types.ObjectId;
  rank?: string;
  attendancePercent: number;
  isRailwayWard: boolean;
  employeeId?: string;
  department?: string;
  guardianName?: string;
  guardianPhone?: string;
  address?: string;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    scoutId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    googleId: { type: String, unique: true, sparse: true, trim: true },
    authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
    role: { type: String, enum: CANONICAL_ROLES, required: true, default: 'scout_guide' },
    unit: { type: String, enum: UNIT_TYPES },
    section: { type: String, enum: SECTION_TYPES },
    phone: { type: String, trim: true },
    dob: { type: Date },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    avatarUrl: { type: String, trim: true },
    patrol: { type: Schema.Types.ObjectId, ref: 'Patrol' },
    rank: { type: String, trim: true, default: 'Pravesh' },
    attendancePercent: { type: Number, default: 0, min: 0, max: 100 },
    isRailwayWard: { type: Boolean, default: false },
    employeeId: { type: String, trim: true },
    department: { type: String, trim: true },
    guardianName: { type: String, trim: true },
    guardianPhone: { type: String, trim: true },
    address: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ section: 1, isActive: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export interface ISession extends Document {
  sessionId: string;
  user: Types.ObjectId;
  provider: 'local' | 'google';
  userAgent?: string;
  ipAddress?: string;
  isActive: boolean;
  lastActiveAt: Date;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<ISession>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: String, enum: ['local', 'google'], default: 'local' },
    userAgent: { type: String, trim: true },
    ipAddress: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
    lastActiveAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const User = mongoose.model<IUser>('User', userSchema);
export const Session = mongoose.model<ISession>('Session', sessionSchema);
