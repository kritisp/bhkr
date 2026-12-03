import type { Model } from "mongoose";
import mongoose, { Schema } from "mongoose";

export interface CustomerDocument {
  id: string;
  name: string;
  mobile: string;
  address: string | null;
  created_at: Date;
  updated_at: Date;
}

const customerSchema = new Schema<CustomerDocument>(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, unique: true, match: /^\d{10}$/u },
    address: { type: String, default: null },
  },
  {
    collection: "customers",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  },
);

export const CustomerModel: Model<CustomerDocument> =
  mongoose.models["Customer"] === undefined
    ? mongoose.model<CustomerDocument>("Customer", customerSchema)
    : mongoose.model<CustomerDocument>("Customer");
