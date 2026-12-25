import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGalleryItem extends Document {
  title: string;
  caption?: string;
  mediaUrl: string;
  publicId?: string;
  mediaType: 'image' | 'video';
  section: 'all' | 'cub_bulbul' | 'scout_guide' | 'rover_ranger';
  category:
    | 'camp'
    | 'rally'
    | 'railway_service'
    | 'training'
    | 'awards'
    | 'heritage'
    | 'general';
  event?: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  approved: boolean;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  takenAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const gallerySchema = new Schema<IGalleryItem>(
  {
    title: { type: String, required: true, trim: true },
    caption: { type: String, trim: true },
    mediaUrl: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true },
    mediaType: { type: String, enum: ['image', 'video'], default: 'image' },
    section: {
      type: String,
      enum: ['all', 'cub_bulbul', 'scout_guide', 'rover_ranger'],
      default: 'all',
    },
    category: {
      type: String,
      enum: ['camp', 'rally', 'railway_service', 'training', 'awards', 'heritage', 'general'],
      default: 'general',
    },
    event: { type: Schema.Types.ObjectId, ref: 'Event' },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    approved: { type: Boolean, default: false },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    takenAt: { type: Date },
  },
  { timestamps: true },
);

gallerySchema.index({ approved: 1, section: 1, category: 1, createdAt: -1 });

export const Gallery = mongoose.model<IGalleryItem>('Gallery', gallerySchema);
