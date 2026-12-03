import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearStoredToken, getStoredToken, setStoredToken } from "@/lib/api";
import {
  advanceOrderStatus,
  allOrdersQuery,
  analyticsQuery,
  cancelOrder,
  drinksQuery,
  orderQuery,
  ordersByMobileQuery,
  placeOrder,
} from "@/lib/coffee";

const SAMPLE_DRINK = {
  id: "507f1f77bcf86cd799439011",
  name: "Latte",
  category: "Milk Coffee",
  description: "Smooth espresso and silky steamed milk, made for slow sips.",
  price: 190,
  image: "/images/latte.svg",
  stock: 40,
  sort_order: 4,
};

const SAMPLE_ORDER = {
  id: "507f1f77bcf86cd799439022",
  customer_id: "507f1f77bcf86cd799439033",
  customer_name: "Maya",
  mobile: "9876543210",
  drink_id: "507f1f77bcf86cd799439011",
  drink_name: "Latte",
  size: "Medium",
  quantity: 2,
  unit_price: 190,
  total_amount: 380,
  delivery_address: "18 Garden Street",
  status: "Received",
  created_at: "2026-12-03T12:00:00.000Z",
  updated_at: "2026-12-03T12:00:00.000Z",
};

function isStringInput(value: RequestInfo | URL): value is string {
  return typeof value === "string";
}

function readUrl(input: RequestInfo | URL): string {
  if (isStringInput(input)) {
    return input;
  }
  return "href" in input ? input.href : input.url;
}

describe("frontend API client wiring", () => {
  afterEach(() => {
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it("executes React Query loaders, mutations, and JWT-authenticated staff requests", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(
      (input: RequestInfo | URL, init?: RequestInit) => {
        const url = readUrl(input);
        const method = init?.method ?? "GET";

        if (url === "/api/drinks" && method === "GET") {
          return Promise.resolve(new Response(JSON.stringify([SAMPLE_DRINK]), { status: 200 }));
        }
        if (url === "/api/orders" && method === "POST") {
          return Promise.resolve(new Response(JSON.stringify(SAMPLE_ORDER), { status: 201 }));
        }
        if (url === `/api/orders/${SAMPLE_ORDER.id}` && method === "GET") {
          return Promise.resolve(new Response(JSON.stringify(SAMPLE_ORDER), { status: 200 }));
        }
        if (url === "/api/orders/customer/9876543210" && method === "GET") {
          return Promise.resolve(new Response(JSON.stringify([SAMPLE_ORDER]), { status: 200 }));
        }
        if (url === `/api/orders/${SAMPLE_ORDER.id}` && method === "DELETE") {
          return Promise.resolve(new Response(null, { status: 204 }));
        }
        if (url === "/api/analytics" && method === "GET") {
          const authHeader =
            init?.headers === undefined ? null : new Headers(init.headers).get("Authorization");
          if (authHeader !== "Bearer test-jwt-token") {
            return Promise.resolve(
              new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
            );
          }
          return Promise.resolve(
            new Response(
              JSON.stringify({
                totalOrders: 1,
                totalSales: 380,
                totalDrinksSold: 2,
                totalCompletedOrders: 0,
                perDrink: [{ name: "Latte", orders: 1, quantity: 2, sales: 380, percent: 100 }],
              }),
              { status: 200 },
            ),
          );
        }
        if (url === "/api/orders" && method === "GET") {
          const authHeader =
            init?.headers === undefined ? null : new Headers(init.headers).get("Authorization");
          if (authHeader !== "Bearer test-jwt-token") {
            return Promise.resolve(
              new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
            );
          }
          return Promise.resolve(new Response(JSON.stringify([SAMPLE_ORDER]), { status: 200 }));
        }
        if (url === `/api/orders/${SAMPLE_ORDER.id}/status` && method === "PATCH") {
          return Promise.resolve(
            new Response(JSON.stringify({ ...SAMPLE_ORDER, status: "Being Prepared" }), {
              status: 200,
            }),
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ error: "Not found" }), { status: 404 }));
      },
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const drinks = await queryClient.query({ ...drinksQuery, staleTime: "static" });
    expect(drinks).toHaveLength(1);
    expect(drinks[0]?.name).toBe("Latte");

    const placed = await placeOrder({
      customerName: "Maya",
      mobile: "9876543210",
      drinkId: SAMPLE_DRINK.id,
      size: "Medium",
      quantity: 2,
      deliveryAddress: "18 Garden Street",
    });
    expect(placed.id).toBe(SAMPLE_ORDER.id);

    const tracked = await queryClient.query({
      ...orderQuery(SAMPLE_ORDER.id),
      staleTime: "static",
    });
    expect(tracked?.drink_name).toBe("Latte");

    const byMobile = await queryClient.query({
      ...ordersByMobileQuery("9876543210"),
      staleTime: "static",
    });
    expect(byMobile).toHaveLength(1);

    await cancelOrder(SAMPLE_ORDER.id, "9876543210");

    await expect(
      queryClient.query({ ...allOrdersQuery, staleTime: "static" }),
    ).rejects.toThrow("Unauthorized");

    setStoredToken("test-jwt-token");
    expect(getStoredToken()).toBe("test-jwt-token");

    const staffOrders = await queryClient.query({ ...allOrdersQuery, staleTime: "static" });
    expect(staffOrders).toHaveLength(1);

    const analytics = await queryClient.query({ ...analyticsQuery, staleTime: "static" });
    expect(analytics.totalOrders).toBe(1);
    expect(analytics.totalSales).toBe(380);
    expect(analytics.perDrink[0]?.name).toBe("Latte");

    const advanced = await advanceOrderStatus(SAMPLE_ORDER.id, "Being Prepared");
    expect(advanced.status).toBe("Being Prepared");
  });
});
