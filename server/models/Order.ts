import type { Model, Types } from "mongoose";
import mongoose, { Schema } from "mongoose";

export interface OrderDocument {
  id: string;
  customer_id: Types.ObjectId;
  customer_name: string;
  mobile: string;
  drink_id: Types.ObjectId;
  drink_name: string;
  size: "Small" | "Medium" | "Large";
  quantity: number;
  unit_price: number;
  total_amount: number;
  delivery_address: string;
  status: "Received" | "Being Prepared" | "Delivered";
  created_at: Date;
  updated_at: Date;
}

const orderSchema = new Schema<OrderDocument>(
  {
    customer_id: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    customer_name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, match: /^\d{10}$/u },
    drink_id: { type: Schema.Types.ObjectId, ref: "Drink", required: true },
    drink_name: { type: String, required: true, trim: true },
    size: { type: String, required: true, enum: ["Small", "Medium", "Large"] },
    quantity: { type: Number, required: true, min: 1 },
    unit_price: { type: Number, required: true, min: 0 },
    total_amount: { type: Number, required: true, min: 0 },
    delivery_address: { type: String, required: true, trim: true },
    status: {
      type: String,
      required: true,
      enum: ["Received", "Being Prepared", "Delivered"],
      default: "Received",
    },
  },
  {
    collection: "orders",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  },
);

orderSchema.index({ mobile: 1, created_at: -1 });
orderSchema.index({ customer_id: 1 });
orderSchema.index({ drink_id: 1 });
orderSchema.index({ created_at: -1 });

export const OrderModel: Model<OrderDocument> =
  mongoose.models["Order"] === undefined
    ? mongoose.model<OrderDocument>("Order", orderSchema)
    : mongoose.model<OrderDocument>("Order");
