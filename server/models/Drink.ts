import type { Model } from "mongoose";
import mongoose, { Schema } from "mongoose";

export interface DrinkDocument {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  sort_order: number;
}

const drinkSchema = new Schema<DrinkDocument>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true, default: "Coffee", trim: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, default: 0, min: 0 },
    sort_order: { type: Number, required: true, default: 0 },
  },
  {
    collection: "drinks",
  },
);

export const DrinkModel: Model<DrinkDocument> =
  mongoose.models["Drink"] === undefined
    ? mongoose.model<DrinkDocument>("Drink", drinkSchema)
    : mongoose.model<DrinkDocument>("Drink");
