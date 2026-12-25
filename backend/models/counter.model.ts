import mongoose, { Document, Schema } from 'mongoose';

export interface ICounter extends Document {
  key: string;
  seq: number;
}

const counterSchema = new Schema<ICounter>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    seq: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

export const Counter = mongoose.model<ICounter>('Counter', counterSchema);
