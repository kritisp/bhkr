import type { Request, Response } from "express";
import { Router } from "express";

import { asyncHandler } from "../lib/asyncHandler.ts";
import { serializeDrink } from "../lib/serialize.ts";
import { DrinkModel } from "../models/Drink.ts";

export function createDrinksRouter(): Router {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (_req: Request, res: Response): Promise<void> => {
      const drinks = await DrinkModel.find().sort({ sort_order: 1 });
      res.json(drinks.map((drink) => serializeDrink(drink)));
    }),
  );

  return router;
}
