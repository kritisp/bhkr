import type { NextFunction, Request, RequestHandler, Response } from "express";

async function invokeHandler(
  handler: (req: Request, res: Response) => Promise<void>,
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await handler(req, res);
  } catch (error_) {
    next(error_);
  }
}

export function asyncHandler(
  handler: (req: Request, res: Response) => Promise<void>,
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    void invokeHandler(handler, req, res, next);
  };
}
