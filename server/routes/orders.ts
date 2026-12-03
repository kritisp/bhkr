import type { Request, Response } from "express";
import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";

import type { ServerConfig } from "../config/env.ts";
import { asyncHandler } from "../lib/asyncHandler.ts";
import { serializeOrder } from "../lib/serialize.ts";
import { createAuthMiddleware } from "../middleware/auth.ts";
import { CustomerModel } from "../models/Customer.ts";
import { DrinkModel } from "../models/Drink.ts";
import { OrderModel } from "../models/Order.ts";

const MOBILE_REGEX = /^\d{10}$/u;

const NEXT_STATUS_BY_CURRENT = new Map<string, "Being Prepared" | "Delivered">([
  ["Received", "Being Prepared"],
  ["Being Prepared", "Delivered"],
]);

const placeOrderSchema = z.object({
  customerName: z.string().trim().min(1, "Please fill in all fields"),
  mobile: z.string().regex(MOBILE_REGEX, "Enter a valid 10-digit mobile number"),
  drinkId: z.string().trim().min(1, "Please fill in all fields"),
  size: z.enum(["Small", "Medium", "Large"]),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  deliveryAddress: z.string().trim().min(1, "Please fill in all fields"),
});

const cancelOrderSchema = z.object({
  mobile: z.string().regex(MOBILE_REGEX, "Enter a valid 10-digit mobile number").optional(),
});

const statusValueSchema = z.enum(["Received", "Being Prepared", "Delivered"]);

const advanceStatusSchema = z
  .object({
    nextStatus: statusValueSchema.optional(),
    status: statusValueSchema.optional(),
  })
  .refine((data) => data.nextStatus !== undefined || data.status !== undefined, {
    message: "Invalid target order status",
  });

function singleParam(value: string | Array<string> | undefined): string {
  if (value === undefined) {
    return "";
  }
  return Array.isArray(value) ? (value[0] ?? "") : value;
}

export function createOrdersRouter(config: ServerConfig): Router {
  const router = Router();
  const { requireAuth, requireStaff } = createAuthMiddleware(config.jwtSecret);

  // Public: place an order with atomic conditional stock decrement.
  router.post(
    "/",
    asyncHandler(async (req: Request, res: Response): Promise<void> => {
      const parsed = placeOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        res
          .status(400)
          .json({ error: parsed.error.issues[0]?.message ?? "Please fill in all fields" });
        return;
      }

      const { customerName, mobile, drinkId, size, quantity, deliveryAddress } = parsed.data;
      if (!mongoose.isValidObjectId(drinkId)) {
        res.status(404).json({ error: "Drink not found" });
        return;
      }

      const updatedDrink = await DrinkModel.findOneAndUpdate(
        { ["_id"]: drinkId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { returnDocument: "after" },
      );

      if (updatedDrink === null) {
        const existingDrink = await DrinkModel.findById(drinkId);
        if (existingDrink === null) {
          res.status(404).json({ error: "Drink not found" });
          return;
        }
        if (existingDrink.stock === 0) {
          res.status(400).json({ error: "Out of stock" });
          return;
        }
        res.status(400).json({ error: `Out of stock (only ${existingDrink.stock} left)` });
        return;
      }

      try {
        const customer = await CustomerModel.findOneAndUpdate(
          { mobile },
          { name: customerName, mobile, address: deliveryAddress },
          { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
        );

        const order = await OrderModel.create({
          customer_id: customer.id,
          customer_name: customerName,
          mobile,
          drink_id: updatedDrink.id,
          drink_name: updatedDrink.name,
          size,
          quantity,
          unit_price: updatedDrink.price,
          total_amount: updatedDrink.price * quantity,
          delivery_address: deliveryAddress,
          status: "Received",
        });

        res.status(201).json(serializeOrder(order));
      } catch (error_) {
        // Compensating stock restore if customer/order persistence fails after stock deduction.
        await DrinkModel.updateOne({ ["_id"]: updatedDrink.id }, { $inc: { stock: quantity } });
        throw error_;
      }
    }),
  );

  // Public: look up orders by 10-digit mobile number (/customer/:mobile and /mobile/:mobile alias).
  const lookupOrdersByMobile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const mobile = singleParam(req.params["mobile"]);
    if (!MOBILE_REGEX.test(mobile)) {
      res.status(400).json({ error: "Enter a valid 10-digit mobile number" });
      return;
    }
    const orders = await OrderModel.find({ mobile }).sort({ created_at: -1 });
    res.json(orders.map((order) => serializeOrder(order)));
  });

  router.get("/customer/:mobile", lookupOrdersByMobile);
  router.get("/mobile/:mobile", lookupOrdersByMobile);

  // Staff-only: view all orders newest first.
  router.get(
    "/",
    requireAuth,
    requireStaff,
    asyncHandler(async (_req: Request, res: Response): Promise<void> => {
      const orders = await OrderModel.find().sort({ created_at: -1 });
      res.json(orders.map((order) => serializeOrder(order)));
    }),
  );

  // Public: look up a single order by ID.
  router.get(
    "/:id",
    asyncHandler(async (req: Request, res: Response): Promise<void> => {
      const orderId = singleParam(req.params["id"]);
      if (!mongoose.isValidObjectId(orderId)) {
        res.json(null);
        return;
      }
      const order = await OrderModel.findById(orderId);
      res.json(order === null ? null : serializeOrder(order));
    }),
  );

  // Public: cancel an order still in "Received" and restore drink stock.
  router.delete(
    "/:id",
    asyncHandler(async (req: Request, res: Response): Promise<void> => {
      const orderId = singleParam(req.params["id"]);
      const bodyPayload: unknown = req.body;
      const queryMobile = req.query["mobile"];
      const rawInput: unknown =
        bodyPayload ?? (queryMobile === undefined ? {} : { mobile: queryMobile });
      const parsed = cancelOrderSchema.safeParse(rawInput);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message ?? "Enter a valid 10-digit mobile number",
        });
        return;
      }

      if (!mongoose.isValidObjectId(orderId)) {
        res.status(404).json({ error: "Order not found" });
        return;
      }

      const { mobile } = parsed.data;
      const orderFilter = mobile === undefined ? { ["_id"]: orderId } : { ["_id"]: orderId, mobile };
      const deletedOrder = await OrderModel.findOneAndDelete({
        ...orderFilter,
        status: "Received",
      });

      if (deletedOrder === null) {
        const existing = await OrderModel.findOne(orderFilter);
        if (existing !== null) {
          res.status(400).json({ error: 'Only orders still in "Received" can be cancelled' });
          return;
        }
        res.status(404).json({ error: "Order not found" });
        return;
      }

      await DrinkModel.updateOne(
        { ["_id"]: deletedOrder.drink_id },
        { $inc: { stock: deletedOrder.quantity } },
      );
      res.status(204).send();
    }),
  );

  // Staff-only: move an order forward by exactly one step.
  router.patch(
    "/:id/status",
    requireAuth,
    requireStaff,
    asyncHandler(async (req: Request, res: Response): Promise<void> => {
      const orderId = singleParam(req.params["id"]);
      if (!mongoose.isValidObjectId(orderId)) {
        res.status(404).json({ error: "Order not found" });
        return;
      }

      const parsed = advanceStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "Invalid target order status" });
        return;
      }
      const requestedStatus = parsed.data.nextStatus ?? parsed.data.status;

      const currentOrder = await OrderModel.findById(orderId);
      if (currentOrder === null) {
        res.status(404).json({ error: "Order not found" });
        return;
      }

      const expectedNext = NEXT_STATUS_BY_CURRENT.get(currentOrder.status);
      if (expectedNext === undefined) {
        res.status(400).json({ error: "This order is already delivered" });
        return;
      }
      if (requestedStatus !== expectedNext) {
        res.status(400).json({ error: `This order can only move to "${expectedNext}"` });
        return;
      }

      const updatedOrder = await OrderModel.findOneAndUpdate(
        { ["_id"]: orderId, status: currentOrder.status },
        { status: expectedNext },
        { returnDocument: "after" },
      );

      if (updatedOrder === null) {
        res.status(409).json({ error: "Order status changed concurrently; please refresh." });
        return;
      }

      res.json(serializeOrder(updatedOrder));
    }),
  );

  return router;
}
