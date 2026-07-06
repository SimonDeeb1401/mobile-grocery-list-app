import mongoose, { Schema, type Model, type Types } from 'mongoose';
import { ItemCategory, ItemUnit } from '../types';

export interface IItem {
  _id: Types.ObjectId;
  name: string;
  quantity: number;
  unit: ItemUnit;
  category: ItemCategory;
  notes?: string;
  checked: boolean;
  addedBy: Types.ObjectId;
  checkedBy: Types.ObjectId | null;
  /** Optimistic concurrency counter — clients send the version they edited; a mismatch means a concurrent edit. */
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IList {
  _id: Types.ObjectId;
  name: string;
  ownerId: Types.ObjectId;
  archived: boolean;
  isTemplate: boolean;
  budget?: number;
  items: Types.DocumentArray<IItem>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Item is an embedded subdocument only — it lives inside List.items[] and has
 * no collection of its own. `timestamps: true` gives each item its own
 * createdAt/updatedAt independent of the parent list's.
 */
const itemSchema = new Schema<IItem>(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0, default: 1 },
    unit: {
      type: String,
      enum: Object.values(ItemUnit),
      required: true,
      default: ItemUnit.Piece,
    },
    category: {
      type: String,
      enum: Object.values(ItemCategory),
      required: true,
      default: ItemCategory.Other,
    },
    notes: { type: String, trim: true },
    checked: { type: Boolean, required: true, default: false },
    addedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    checkedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    version: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

const listSchema = new Schema<IList>(
  {
    name: { type: String, required: true, trim: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    archived: { type: Boolean, required: true, default: false },
    isTemplate: { type: Boolean, required: true, default: false },
    budget: { type: Number, min: 0 },
    items: { type: [itemSchema], default: [] },
  },
  { timestamps: true }
);

listSchema.index({ ownerId: 1, archived: 1 });
listSchema.index({ 'items.name': 'text' });

export const List: Model<IList> =
  (mongoose.models.List as Model<IList>) ?? mongoose.model<IList>('List', listSchema);
