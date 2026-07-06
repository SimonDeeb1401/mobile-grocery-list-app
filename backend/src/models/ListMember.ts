import mongoose, { Schema, type Model, type Types } from 'mongoose';
import { ListRole } from '../types';

export interface IListMember {
  _id: Types.ObjectId;
  listId: Types.ObjectId;
  userId: Types.ObjectId;
  role: ListRole;
  joinedAt: Date;
}

const listMemberSchema = new Schema<IListMember>({
  listId: { type: Schema.Types.ObjectId, ref: 'List', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: {
    type: String,
    enum: Object.values(ListRole),
    required: true,
    default: ListRole.Editor,
  },
  joinedAt: { type: Date, required: true, default: Date.now },
});

// One membership row per (list, user).
listMemberSchema.index({ listId: 1, userId: 1 }, { unique: true });
// Supports "all lists shared with me" lookups.
listMemberSchema.index({ userId: 1 });

export const ListMember: Model<IListMember> =
  (mongoose.models.ListMember as Model<IListMember>) ??
  mongoose.model<IListMember>('ListMember', listMemberSchema);
