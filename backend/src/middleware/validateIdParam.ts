import { z } from "zod";
import { Request, Response, NextFunction } from "express";

/**
 * Middleware to validate route params (e.g., :id) as a UUID or Mongo ObjectId string.
 * Adjust the regex as needed for your ID format.
 */
export function validateIdParam(paramName: string) {
  // Accepts UUID v4 or 24-char hex (Mongo ObjectId)
  const idSchema = z.string().regex(/^([a-f\d]{24}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i, "Invalid ID format");
  return (req: Request, res: Response, next: NextFunction) => {
    const id = req.params[paramName];
    const result = idSchema.safeParse(id);
    if (!result.success) {
      res.status(400).json({
        status: "error",
        message: `Invalid ${paramName}`,
        errors: result.error.errors,
      });
      return;
    }
    next();
    return;
  };
}
