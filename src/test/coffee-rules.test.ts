import { describe, expect, it } from "vitest";

import { nextStatus, summarizeOrders } from "@/lib/coffee";
import type { Order } from "@/lib/coffee";

function order(drinkName: string, quantity: number, total: number, status: string): Order {
  return {
    id: crypto.randomUUID(),
    customer_id: "c",
    customer_name: "Maya",
    mobile: "9000001001",
    drink_id: "d",
    drink_name: drinkName,
    size: "Medium",
    quantity,
    unit_price: total / quantity,
    total_amount: total,
    delivery_address: "18 Garden Street",
    status,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };
}

describe("order status flow", () => {
  it("moves forward one step at a time and stops at Delivered", () => {
    expect(nextStatus("Received")).toBe("Being Prepared");
    expect(nextStatus("Being Prepared")).toBe("Delivered");
    expect(nextStatus("Delivered")).toBeNull();
  });
});

describe("analytics", () => {
  it("totals orders and sales and gives each drink its share of orders", () => {
    const summary = summarizeOrders([
      order("Latte", 1, 190, "Delivered"),
      order("Latte", 2, 380, "Received"),
      order("Mocha", 1, 200, "Being Prepared"),
    ]);
    expect(summary.totalOrders).toBe(3);
    expect(summary.totalSales).toBe(770);
    expect(summary.totalDrinksSold).toBe(4);
    expect(summary.totalCompletedOrders).toBe(1);
    expect(summary.perDrink.map((d) => [d.name, d.orders, d.percent])).toEqual([
      ["Latte", 2, 66.7],
      ["Mocha", 1, 33.3],
    ]);
  });
});
