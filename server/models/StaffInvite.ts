import type { Model } from "mongoose";
import mongoose, { Schema } from "mongoose";

export interface StaffInviteDocument {
  id: string;
  email: string;
  created_at: Date;
}

const staffInviteSchema = new Schema<StaffInviteDocument>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  },
  {
    collection: "staff_invites",
    timestamps: { createdAt: "created_at", updatedAt: false },
  },
);

export const StaffInviteModel: Model<StaffInviteDocument> =
  mongoose.models["StaffInvite"] === undefined
    ? mongoose.model<StaffInviteDocument>("StaffInvite", staffInviteSchema)
    : mongoose.model<StaffInviteDocument>("StaffInvite");
