import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IEquipmentItem extends Document {
  name: string;
  code: string;
  category:
    | 'tent'
    | 'rope'
    | 'stave'
    | 'cooking_kit'
    | 'first_aid'
    | 'uniform'
    | 'navigation'
    | 'other';
  description?: string;
  totalQuantity: number;
  availableQuantity: number;
  condition: 'excellent' | 'good' | 'fair' | 'needs_repair';
  location?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IEquipmentLoan extends Document {
  loanId: string;
  item: Types.ObjectId;
  borrower: Types.ObjectId;
  quantity: number;
  purpose: string;
  event?: Types.ObjectId;
  dueDate: Date;
  status: 'requested' | 'issued' | 'returned';
  issuedAt?: Date;
  returnedAt?: Date;
  remarks?: string;
  handledBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const equipmentItemSchema = new Schema<IEquipmentItem>(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    category: {
      type: String,
      enum: [
        'tent',
        'rope',
        'stave',
        'cooking_kit',
        'first_aid',
        'uniform',
        'navigation',
        'other',
      ],
      required: true,
    },
    description: { type: String, trim: true },
    totalQuantity: { type: Number, required: true, min: 0 },
    availableQuantity: { type: Number, required: true, min: 0 },
    condition: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'needs_repair'],
      default: 'good',
    },
    location: { type: String, trim: true, default: 'ICF Scouting Den Store' },
  },
  { timestamps: true },
);

const equipmentLoanSchema = new Schema<IEquipmentLoan>(
  {
    loanId: { type: String, required: true, unique: true, trim: true },
    item: { type: Schema.Types.ObjectId, ref: 'EquipmentItem', required: true },
    borrower: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    quantity: { type: Number, required: true, min: 1 },
    purpose: { type: String, required: true, trim: true },
    event: { type: Schema.Types.ObjectId, ref: 'Event' },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['requested', 'issued', 'returned'],
      default: 'requested',
    },
    issuedAt: { type: Date },
    returnedAt: { type: Date },
    remarks: { type: String, trim: true },
    handledBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

equipmentLoanSchema.index({ borrower: 1, createdAt: -1 });
equipmentLoanSchema.index({ status: 1, dueDate: 1 });

export const EquipmentItem = mongoose.model<IEquipmentItem>('EquipmentItem', equipmentItemSchema);
export const EquipmentLoan = mongoose.model<IEquipmentLoan>('EquipmentLoan', equipmentLoanSchema);
