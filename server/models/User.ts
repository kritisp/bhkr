import type { Model } from "mongoose";
import mongoose, { Schema } from "mongoose";

export interface UserDocument {
  id: string;
  email: string;
  password_hash: string;
  role: "staff";
  reset_token_hash: string | null;
  reset_token_expires_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
    role: { type: String, required: true, enum: ["staff"], default: "staff" },
    reset_token_hash: { type: String, default: null },
    reset_token_expires_at: { type: Date, default: null },
  },
  {
    collection: "users",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  },
);

export const UserModel: Model<UserDocument> =
  mongoose.models["User"] === undefined
    ? mongoose.model<UserDocument>("User", userSchema)
    : mongoose.model<UserDocument>("User");
