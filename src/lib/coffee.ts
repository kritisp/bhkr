import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import { apiDelete, apiRequest } from "@/lib/api";

export interface Drink {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  sort_order: number;
}

export interface Order {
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

const drinkSchema: z.ZodType<Drink> = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  description: z.string(),
  price: z.number(),
  image: z.string(),
  stock: z.number(),
  sort_order: z.number(),
});

const orderSchema: z.ZodType<Order> = z.object({
  id: z.string(),
  customer_id: z.string(),
  customer_name: z.string(),
  mobile: z.string(),
  drink_id: z.string(),
  drink_name: z.string(),
  size: z.string(),
  quantity: z.number(),
  unit_price: z.number(),
  total_amount: z.number(),
  delivery_address: z.string(),
  status: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

const drinkListSchema = z.array(drinkSchema);
const orderListSchema = z.array(orderSchema);
const nullableOrderSchema = orderSchema.nullable();

// The only order of steps the kitchen can move an order through.
export const ORDER_STATUSES: ReadonlyArray<string> = ["Received", "Being Prepared", "Delivered"];

export const MOBILE_PATTERN = /^\d{10}$/u;

// The status an order may move to next, or null once it is delivered.
export function nextStatus(status: string): string | null {
  const index = ORDER_STATUSES.indexOf(status);
  if (index < 0) {
    return null;
  }
  return ORDER_STATUSES[index + 1] ?? null;
}

// A short, readable reference for an order ID.
export function orderRef(id: string): string {
  return `JS-${id.slice(0, 8).toUpperCase()}`;
}

export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export const drinksQuery = queryOptions({
  queryKey: ["drinks"],
  queryFn: (): Promise<Array<Drink>> => apiRequest("/api/drinks", drinkListSchema),
});

function buildOrderQuery(orderId: string) {
  return queryOptions({
    queryKey: ["order", orderId],
    queryFn: (): Promise<Order | null> =>
      apiRequest(`/api/orders/${encodeURIComponent(orderId)}`, nullableOrderSchema),
  });
}

function buildOrdersByMobileQuery(mobile: string) {
  return queryOptions({
    queryKey: ["orders", "mobile", mobile],
    queryFn: (): Promise<Array<Order>> =>
      apiRequest(`/api/orders/customer/${encodeURIComponent(mobile)}`, orderListSchema),
  });
}

export function orderQuery(orderId: string): ReturnType<typeof buildOrderQuery> {
  return buildOrderQuery(orderId);
}

export function ordersByMobileQuery(mobile: string): ReturnType<typeof buildOrdersByMobileQuery> {
  return buildOrdersByMobileQuery(mobile);
}

// Every order, newest first. Only staff can read these rows.
export const allOrdersQuery = queryOptions({
  queryKey: ["orders", "all"],
  queryFn: (): Promise<Array<Order>> => apiRequest("/api/orders", orderListSchema, { auth: true }),
});

export interface PlaceOrderInput {
  customerName: string;
  mobile: string;
  drinkId: string;
  size: string;
  quantity: number;
  deliveryAddress: string;
}

export function placeOrder(input: PlaceOrderInput): Promise<Order> {
  return apiRequest("/api/orders", orderSchema, {
    method: "POST",
    body: input,
  });
}

export function cancelOrder(orderId: string, mobile: string): Promise<void> {
  return apiDelete(`/api/orders/${encodeURIComponent(orderId)}`, { mobile });
}

export function advanceOrderStatus(orderId: string, next: string): Promise<Order> {
  return apiRequest(`/api/orders/${encodeURIComponent(orderId)}/status`, orderSchema, {
    method: "PATCH",
    body: { nextStatus: next },
    auth: true,
  });
}

export interface DrinkStats {
  name: string;
  orders: number;
  quantity: number;
  sales: number;
  percent: number;
}

export interface AnalyticsSummary {
  totalOrders: number;
  totalSales: number;
  totalDrinksSold: number;
  totalCompletedOrders: number;
  perDrink: Array<DrinkStats>;
}

const drinkStatsSchema: z.ZodType<DrinkStats> = z.object({
  name: z.string(),
  orders: z.number(),
  quantity: z.number(),
  sales: z.number(),
  percent: z.number(),
});

const analyticsSummarySchema: z.ZodType<AnalyticsSummary> = z.object({
  totalOrders: z.number(),
  totalSales: z.number(),
  totalDrinksSold: z.number(),
  totalCompletedOrders: z.number(),
  perDrink: z.array(drinkStatsSchema),
});

export const analyticsQuery = queryOptions({
  queryKey: ["orders", "analytics"],
  queryFn: (): Promise<AnalyticsSummary> =>
    apiRequest("/api/analytics", analyticsSummarySchema, { auth: true }),
});

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

// Dashboard numbers: totals, plus orders and share of orders for each drink, most ordered first.
export function summarizeOrders(orders: ReadonlyArray<Order>): AnalyticsSummary {
  const byDrink = new Map<string, DrinkStats>();
  let totalSales = 0;
  let totalDrinksSold = 0;
  let totalCompletedOrders = 0;
  for (const order of orders) {
    totalSales += order.total_amount;
    totalDrinksSold += order.quantity;
    if (order.status === "Delivered") {
      totalCompletedOrders += 1;
    }
    const entry = byDrink.get(order.drink_name) ?? {
      name: order.drink_name,
      orders: 0,
      quantity: 0,
      sales: 0,
      percent: 0,
    };
    entry.orders += 1;
    entry.quantity += order.quantity;
    entry.sales += order.total_amount;
    byDrink.set(order.drink_name, entry);
  }
  const totalOrders = orders.length;
  for (const entry of byDrink.values()) {
    entry.percent = totalOrders > 0 ? roundToTenth((entry.orders / totalOrders) * 100) : 0;
  }
  const perDrink = [...byDrink.values()].toSorted((a, b) => b.orders - a.orders);
  return { totalOrders, totalSales, totalDrinksSold, totalCompletedOrders, perDrink };
}
