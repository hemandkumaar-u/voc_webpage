import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISiteContent extends Document {
  pageKey: string;
  texts: Map<string, string>;
  images: Map<string, string>;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const siteContentSchema = new Schema<ISiteContent>(
  {
    pageKey: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    texts: {
      type: Map,
      of: String,
      default: () => new Map<string, string>(),
    },
    images: {
      type: Map,
      of: String,
      default: () => new Map<string, string>(),
    },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const SiteContent = mongoose.model<ISiteContent>('SiteContent', siteContentSchema);
