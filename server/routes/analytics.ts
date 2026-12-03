import type { Request, Response } from "express";
import { Router } from "express";
import { z } from "zod";

import type { ServerConfig } from "../config/env.ts";
import { asyncHandler } from "../lib/asyncHandler.ts";
import { createAuthMiddleware } from "../middleware/auth.ts";
import { OrderModel } from "../models/Order.ts";

const totalsEntrySchema = z.object({
  totalOrders: z.number(),
  totalSales: z.number(),
  totalDrinksSold: z.number(),
  totalCompletedOrders: z.number(),
});

const perDrinkEntrySchema = z.object({
  name: z.string(),
  orders: z.number(),
  quantity: z.number(),
  sales: z.number(),
});

const facetResultSchema = z.array(
  z.object({
    totals: z.array(totalsEntrySchema),
    perDrink: z.array(perDrinkEntrySchema),
  }),
);

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

export function createAnalyticsRouter(config: ServerConfig): Router {
  const router = Router();
  const { requireAuth, requireStaff } = createAuthMiddleware(config.jwtSecret);

  // Staff-only: compute order totals and per-drink counts using MongoDB aggregation.
  router.get(
    "/",
    requireAuth,
    requireStaff,
    asyncHandler(async (_req: Request, res: Response): Promise<void> => {
      const rawAggregation: unknown = await OrderModel.aggregate([
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: null,
                  totalOrders: { $sum: 1 },
                  totalSales: { $sum: "$total_amount" },
                  totalDrinksSold: { $sum: "$quantity" },
                  totalCompletedOrders: {
                    $sum: {
                      $cond: [{ $eq: ["$status", "Delivered"] }, 1, 0],
                    },
                  },
                },
              },
            ],
            perDrink: [
              {
                $group: {
                  _id: "$drink_name",
                  orders: { $sum: 1 },
                  quantity: { $sum: "$quantity" },
                  sales: { $sum: "$total_amount" },
                },
              },
              { $sort: { orders: -1, sales: -1, _id: 1 } },
              {
                $project: {
                  _id: 0,
                  name: "$_id",
                  orders: 1,
                  quantity: 1,
                  sales: 1,
                },
              },
            ],
          },
        },
      ]);

      const parsed = facetResultSchema.parse(rawAggregation);
      const bucket = parsed[0];
      const summary = bucket?.totals[0] ?? {
        totalOrders: 0,
        totalSales: 0,
        totalDrinksSold: 0,
        totalCompletedOrders: 0,
      };
      const perDrink = (bucket?.perDrink ?? []).map((entry) => ({
        name: entry.name,
        orders: entry.orders,
        quantity: entry.quantity,
        sales: entry.sales,
        percent:
          summary.totalOrders > 0 ? roundToTenth((entry.orders / summary.totalOrders) * 100) : 0,
      }));

      res.json({
        totalOrders: summary.totalOrders,
        totalSales: summary.totalSales,
        totalDrinksSold: summary.totalDrinksSold,
        totalCompletedOrders: summary.totalCompletedOrders,
        perDrink,
      });
    }),
  );

  return router;
}
