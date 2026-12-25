import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAnnouncement extends Document {
  title: string;
  message: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  section: 'all' | 'cub_bulbul' | 'scout_guide' | 'rover_ranger';
  linkUrl?: string;
  isActive: boolean;
  startsAt?: Date;
  expiresAt?: Date;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new Schema<IAnnouncement>(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high', 'urgent'],
      default: 'normal',
    },
    section: {
      type: String,
      enum: ['all', 'cub_bulbul', 'scout_guide', 'rover_ranger'],
      default: 'all',
    },
    linkUrl: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    startsAt: { type: Date },
    expiresAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

announcementSchema.index({ isActive: 1, priority: -1, createdAt: -1 });

export const Announcement = mongoose.model<IAnnouncement>('Announcement', announcementSchema);
