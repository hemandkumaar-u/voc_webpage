import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IEventRegistration {
  user: Types.ObjectId;
  registeredAt: Date;
  status: 'registered' | 'attended' | 'cancelled';
}

export interface IEvent extends Document {
  title: string;
  description: string;
  section: 'all' | 'cub_bulbul' | 'scout_guide' | 'rover_ranger';
  category:
    | 'camp'
    | 'rally'
    | 'railway_service'
    | 'training'
    | 'meeting'
    | 'community_service'
    | 'celebration';
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  startDate: Date;
  endDate?: Date;
  venue: string;
  bannerUrl?: string;
  maxParticipants?: number;
  registrationDeadline?: Date;
  requiresRailwayConcession: boolean;
  registrations: IEventRegistration[];
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const eventRegistrationSchema = new Schema<IEventRegistration>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    registeredAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['registered', 'attended', 'cancelled'],
      default: 'registered',
    },
  },
  { _id: false },
);

const eventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    section: {
      type: String,
      enum: ['all', 'cub_bulbul', 'scout_guide', 'rover_ranger'],
      default: 'all',
    },
    category: {
      type: String,
      enum: [
        'camp',
        'rally',
        'railway_service',
        'training',
        'meeting',
        'community_service',
        'celebration',
      ],
      required: true,
    },
    status: {
      type: String,
      enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
      default: 'upcoming',
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    venue: { type: String, required: true, trim: true },
    bannerUrl: { type: String, trim: true },
    maxParticipants: { type: Number, min: 1 },
    registrationDeadline: { type: Date },
    requiresRailwayConcession: { type: Boolean, default: false },
    registrations: { type: [eventRegistrationSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

eventSchema.index({ section: 1, category: 1, status: 1, startDate: 1 });
eventSchema.index({ title: 'text', description: 'text', venue: 'text' });

export const Event = mongoose.model<IEvent>('Event', eventSchema);
