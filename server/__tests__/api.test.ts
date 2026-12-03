// @vitest-environment node
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

import { summarizeOrders } from "../../src/lib/coffee.ts";
import { createApp } from "../app.ts";
import { connectDatabase, disconnectDatabase } from "../config/db.ts";
import type { ServerConfig } from "../config/env.ts";
import { CustomerModel } from "../models/Customer.ts";
import { DrinkModel } from "../models/Drink.ts";
import { OrderModel } from "../models/Order.ts";
import { UserModel } from "../models/User.ts";
import { seedDatabase } from "../seed.ts";

const drinkListSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    category: z.string(),
    description: z.string(),
    price: z.number(),
    image: z.string(),
    stock: z.number(),
    sort_order: z.number(),
  }),
);

const orderSchema = z.object({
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

const orderListSchema = z.array(orderSchema);

const authResponseSchema = z.object({
  token: z.string().min(1),
  user: z.object({
    id: z.string(),
    email: z.string(),
    role: z.literal("staff"),
  }),
});

const forgotDevSchema = z.object({
  message: z.string(),
  devResetToken: z.string().optional(),
  devResetPath: z.string().optional(),
});

function buildTestConfig(mongoUri: string, isProduction = false): ServerConfig {
  return {
    port: 0,
    nodeEnv: isProduction ? "production" : "test",
    isProduction,
    mongoUri,
    jwtSecret: "test-jwt-secret-key",
    corsOrigins: ["http://localhost:5173"],
    initialStaffEmail: "barista@javashipped.local",
    initialStaffPassword: "JavaShipped#2026",
  };
}

let mongoServer: MongoMemoryServer | undefined;
let mongoUri = "";

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  mongoUri = mongoServer.getUri();
  await connectDatabase(mongoUri);
}, 300_000);

afterAll(async () => {
  await disconnectDatabase();
  if (mongoServer !== undefined) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    DrinkModel.deleteMany({}),
    CustomerModel.deleteMany({}),
    OrderModel.deleteMany({}),
    UserModel.deleteMany({}),
  ]);
  await seedDatabase(buildTestConfig(mongoUri));
});

describe("JavaShipped MERN API", () => {
  it("reports health and idempotently seeds 6 drinks and initial staff", async () => {
    const config = buildTestConfig(mongoUri);
    const app = createApp(config);
    await seedDatabase(config);

    const health = await request(app).get("/api/health");
    expect(health.status).toBe(200);
    expect(health.body).toMatchObject({ status: "ok", database: "connected" });

    const drinksRes = await request(app).get("/api/drinks");
    expect(drinksRes.status).toBe(200);
    const drinks = drinkListSchema.parse(drinksRes.body);
    expect(drinks.map((d) => [d.name, d.stock])).toEqual([
      ["Espresso", 30],
      ["Americano", 25],
      ["Cappuccino", 25],
      ["Latte", 40],
      ["Mocha", 0],
      ["Cold Coffee", 20],
    ]);
  });

  it("places orders atomically, prevents overselling, looks up, and cancels with stock restore", async () => {
    const app = createApp(buildTestConfig(mongoUri));
    const drinks = drinkListSchema.parse((await request(app).get("/api/drinks")).body);
    const latte = drinks.find((d) => d.name === "Latte");
    const mocha = drinks.find((d) => d.name === "Mocha");
    const espresso = drinks.find((d) => d.name === "Espresso");
    expect(latte).toBeDefined();
    expect(mocha).toBeDefined();
    expect(espresso).toBeDefined();
    if (latte === undefined || mocha === undefined || espresso === undefined) {
      return;
    }

    // Out of stock drink cannot be ordered
    const outOfStockRes = await request(app).post("/api/orders").send({
      customerName: "Aarav",
      mobile: "9876543210",
      drinkId: mocha.id,
      size: "Medium",
      quantity: 1,
      deliveryAddress: "221B Baker Street",
    });
    expect(outOfStockRes.status).toBe(400);
    expect(outOfStockRes.body).toMatchObject({ error: "Out of stock" });

    // Place valid order for Latte (qty 2)
    const placeRes = await request(app).post("/api/orders").send({
      customerName: "Maya",
      mobile: "9876543210",
      drinkId: latte.id,
      size: "Large",
      quantity: 2,
      deliveryAddress: "18 Garden Street",
    });
    expect(placeRes.status).toBe(201);
    const createdOrder = orderSchema.parse(placeRes.body);
    expect(createdOrder.status).toBe("Received");
    expect(createdOrder.total_amount).toBe(380);

    // Stock decremented from 40 to 38
    const updatedDrinks = drinkListSchema.parse((await request(app).get("/api/drinks")).body);
    expect(updatedDrinks.find((d) => d.id === latte.id)?.stock).toBe(38);

    // Concurrent race on last remaining cups of Espresso (30 available -> two requests for 20)
    const [raceA, raceB] = await Promise.all([
      request(app).post("/api/orders").send({
        customerName: "Buyer A",
        mobile: "9000000001",
        drinkId: espresso.id,
        size: "Small",
        quantity: 20,
        deliveryAddress: "100 First Ave",
      }),
      request(app).post("/api/orders").send({
        customerName: "Buyer B",
        mobile: "9000000002",
        drinkId: espresso.id,
        size: "Small",
        quantity: 20,
        deliveryAddress: "200 Second Ave",
      }),
    ]);
    const raceStatuses = [raceA.status, raceB.status].toSorted((a, b) => a - b);
    expect(raceStatuses).toEqual([201, 400]);

    // Lookup by mobile (/customer/:mobile and /mobile/:mobile alias) & ID
    const byCustomerRes = await request(app).get("/api/orders/customer/9876543210");
    expect(byCustomerRes.status).toBe(200);
    const mobileOrders = orderListSchema.parse(byCustomerRes.body);
    expect(mobileOrders).toHaveLength(1);
    expect(mobileOrders[0]?.id).toBe(createdOrder.id);

    const byAliasRes = await request(app).get("/api/orders/mobile/9876543210");
    expect(byAliasRes.status).toBe(200);
    expect(orderListSchema.parse(byAliasRes.body)).toHaveLength(1);

    const byIdRes = await request(app).get(`/api/orders/${createdOrder.id}`);
    expect(byIdRes.status).toBe(200);
    expect(orderSchema.parse(byIdRes.body).id).toBe(createdOrder.id);

    // Cancel order restores stock (with mobile verification, and directly by ID when mobile is omitted)
    const wrongMobileCancel = await request(app)
      .delete(`/api/orders/${createdOrder.id}`)
      .send({ mobile: "9999999999" });
    expect(wrongMobileCancel.status).toBe(404);

    const cancelRes = await request(app)
      .delete(`/api/orders/${createdOrder.id}`)
      .send({ mobile: "9876543210" });
    expect(cancelRes.status).toBe(204);

    const drinksAfterCancel = drinkListSchema.parse((await request(app).get("/api/drinks")).body);
    expect(drinksAfterCancel.find((d) => d.id === latte.id)?.stock).toBe(40);

    // Direct DELETE /api/orders/:id without mobile body also cancels Received order & restores stock
    const directOrderRes = await request(app).post("/api/orders").send({
      customerName: "Kiran",
      mobile: "9876543211",
      drinkId: latte.id,
      size: "Small",
      quantity: 1,
      deliveryAddress: "12 Park Road",
    });
    expect(directOrderRes.status).toBe(201);
    const directOrder = orderSchema.parse(directOrderRes.body);
    const directCancelRes = await request(app).delete(`/api/orders/${directOrder.id}`);
    expect(directCancelRes.status).toBe(204);
    const drinksAfterDirectCancel = drinkListSchema.parse(
      (await request(app).get("/api/drinks")).body,
    );
    expect(drinksAfterDirectCancel.find((d) => d.id === latte.id)?.stock).toBe(40);
  });

  it("supports staff registration, bcrypt hashing, JWT auth, and dev/prod reset separation", async () => {
    const devApp = createApp(buildTestConfig(mongoUri, false));

    // Any valid email can register as kitchen staff and password is stored hashed with bcrypt
    const registerRes = await request(devApp).post("/api/auth/register").send({
      email: "staff@javashipped.local",
      password: "StrongPassword123",
    });
    expect(registerRes.status).toBe(201);

    const duplicateRes = await request(devApp).post("/api/auth/register").send({
      email: "staff@javashipped.local",
      password: "StrongPassword123",
    });
    expect(duplicateRes.status).toBe(409);

    const savedUser = await UserModel.findOne({ email: "staff@javashipped.local" });
    expect(savedUser).not.toBeNull();
    expect(savedUser?.password_hash).not.toBe("StrongPassword123");
    expect(savedUser?.password_hash.startsWith("$2")).toBe(true);

    // Login fails with wrong password, succeeds with right password
    const badLogin = await request(devApp).post("/api/auth/login").send({
      email: "staff@javashipped.local",
      password: "WrongPassword",
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await request(devApp).post("/api/auth/login").send({
      email: "staff@javashipped.local",
      password: "StrongPassword123",
    });
    expect(goodLogin.status).toBe(200);
    const authData = authResponseSchema.parse(goodLogin.body);

    const meRes = await request(devApp)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${authData.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body).toMatchObject({
      user: { email: "staff@javashipped.local", role: "staff" },
    });

    // Dev password reset exposes devResetToken; Production hides it
    const prodApp = createApp(buildTestConfig(mongoUri, true));
    const prodForgot = await request(prodApp)
      .post("/api/auth/forgot-password")
      .send({ email: "staff@javashipped.local" });
    expect(prodForgot.status).toBe(200);
    const prodBody = forgotDevSchema.parse(prodForgot.body);
    expect(prodBody.devResetToken).toBeUndefined();

    const devForgot = await request(devApp)
      .post("/api/auth/forgot-password")
      .send({ email: "staff@javashipped.local" });
    expect(devForgot.status).toBe(200);
    const devBody = forgotDevSchema.parse(devForgot.body);
    expect(devBody.devResetToken).toBeDefined();

    const resetRes = await request(devApp).post("/api/auth/reset-password").send({
      token: devBody.devResetToken,
      password: "NewPassword999",
    });
    expect(resetRes.status).toBe(200);
    authResponseSchema.parse(resetRes.body);

    const reloginOld = await request(devApp).post("/api/auth/login").send({
      email: "staff@javashipped.local",
      password: "StrongPassword123",
    });
    expect(reloginOld.status).toBe(401);

    const reloginNew = await request(devApp).post("/api/auth/login").send({
      email: "staff@javashipped.local",
      password: "NewPassword999",
    });
    expect(reloginNew.status).toBe(200);
  });

  it("protects kitchen & analytics routes and advances order status one step at a time", async () => {
    const app = createApp(buildTestConfig(mongoUri));
    const drinks = drinkListSchema.parse((await request(app).get("/api/drinks")).body);
    const cappuccino = drinks.find((d) => d.name === "Cappuccino");
    expect(cappuccino).toBeDefined();
    if (cappuccino === undefined) {
      return;
    }

    const orderRes = await request(app).post("/api/orders").send({
      customerName: "Rohan",
      mobile: "9123456789",
      drinkId: cappuccino.id,
      size: "Medium",
      quantity: 3,
      deliveryAddress: "42 MG Road",
    });
    const order = orderSchema.parse(orderRes.body);

    // Unauthenticated kitchen & analytics calls fail
    expect((await request(app).get("/api/orders")).status).toBe(401);
    expect((await request(app).get("/api/analytics")).status).toBe(401);
    expect(
      (
        await request(app)
          .patch(`/api/orders/${order.id}/status`)
          .send({ nextStatus: "Being Prepared" })
      ).status,
    ).toBe(401);

    // Login as seeded initial staff user
    const loginRes = await request(app).post("/api/auth/login").send({
      email: "barista@javashipped.local",
      password: "JavaShipped#2026",
    });
    const { token } = authResponseSchema.parse(loginRes.body);

    // Cannot skip from Received straight to Delivered
    const skipRes = await request(app)
      .patch(`/api/orders/${order.id}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ nextStatus: "Delivered" });
    expect(skipRes.status).toBe(400);

    // Advance Received -> Being Prepared (accepts `nextStatus` or `status`)
    const prepRes = await request(app)
      .patch(`/api/orders/${order.id}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "Being Prepared" });
    expect(prepRes.status).toBe(200);
    expect(orderSchema.parse(prepRes.body).status).toBe("Being Prepared");

    // Once Being Prepared, customer cannot cancel
    const lateCancel = await request(app)
      .delete(`/api/orders/${order.id}`)
      .send({ mobile: "9123456789" });
    expect(lateCancel.status).toBe(400);

    // Advance Being Prepared -> Delivered
    const deliveredRes = await request(app)
      .patch(`/api/orders/${order.id}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ nextStatus: "Delivered" });
    expect(deliveredRes.status).toBe(200);
    expect(orderSchema.parse(deliveredRes.body).status).toBe("Delivered");

    // Kitchen & MongoDB Aggregation Analytics fetch
    const allOrdersRes = await request(app)
      .get("/api/orders")
      .set("Authorization", `Bearer ${token}`);
    expect(allOrdersRes.status).toBe(200);
    const allOrders = orderListSchema.parse(allOrdersRes.body);
    const summary = summarizeOrders(allOrders);
    expect(summary.totalOrders).toBe(1);
    expect(summary.totalSales).toBe(540);
    expect(summary.totalDrinksSold).toBe(3);
    expect(summary.totalCompletedOrders).toBe(1);

    const analyticsRes = await request(app)
      .get("/api/analytics")
      .set("Authorization", `Bearer ${token}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body).toEqual({
      totalOrders: 1,
      totalSales: 540,
      totalDrinksSold: 3,
      totalCompletedOrders: 1,
      perDrink: [
        {
          name: "Cappuccino",
          orders: 1,
          quantity: 3,
          sales: 540,
          percent: 100,
        },
      ],
    });
  });
});
