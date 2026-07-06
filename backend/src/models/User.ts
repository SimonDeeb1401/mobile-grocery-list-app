import mongoose, { Schema, type Model, type Types } from 'mongoose';

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  /** Excluded from queries by default (select: false); use .select('+passwordHash') when verifying credentials. */
  passwordHash?: string;
  pushToken?: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    pushToken: { type: String },
    avatarUrl: { type: String },
  },
  { timestamps: true }
);

// Guarded registration: Next.js compiles API routes separately from the custom
// server bundle, so this module can be evaluated more than once per process.
export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ?? mongoose.model<IUser>('User', userSchema);
