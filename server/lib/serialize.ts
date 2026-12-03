import type { DrinkDocument } from "../models/Drink.ts";
import type { OrderDocument } from "../models/Order.ts";
import type { UserDocument } from "../models/User.ts";

export interface DrinkDto {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  sort_order: number;
}

export interface OrderDto {
  id: string;
  customer_id: string;
  customer_name: string;
  mobile: string;
  drink_id: string;
  drink_name: string;
  size: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  delivery_address: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface UserDto {
  id: string;
  email: string;
  role: "staff";
}

export function serializeDrink(doc: DrinkDocument): DrinkDto {
  return {
    id: doc.id,
    name: doc.name,
    category: doc.category,
    description: doc.description,
    price: doc.price,
    image: doc.image,
    stock: doc.stock,
    sort_order: doc.sort_order,
  };
}

export function serializeOrder(doc: OrderDocument): OrderDto {
  return {
    id: doc.id,
    customer_id: doc.customer_id.toString(),
    customer_name: doc.customer_name,
    mobile: doc.mobile,
    drink_id: doc.drink_id.toString(),
    drink_name: doc.drink_name,
    size: doc.size,
    quantity: doc.quantity,
    unit_price: doc.unit_price,
    total_amount: doc.total_amount,
    delivery_address: doc.delivery_address,
    status: doc.status,
    created_at: doc.created_at.toISOString(),
    updated_at: doc.updated_at.toISOString(),
  };
}

export function serializeUser(doc: UserDocument): UserDto {
  return {
    id: doc.id,
    email: doc.email,
    role: doc.role,
  };
}
