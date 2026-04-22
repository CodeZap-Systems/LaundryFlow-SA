// Validation Middleware: Zod schema validation
import { NextFunction, Request, Response } from "express";
import { ZodTypeAny, ZodError } from "zod";

type ValidatedRequest = Request & { validatedBody?: unknown };

export function validateRequest(schema: ZodTypeAny) {
  return (req: ValidatedRequest, res: Response, next: NextFunction) => {
    try {
      req.validatedBody = schema.parse(req.body);
      next();
    } catch (error) {
      const errors = error instanceof ZodError ? error.errors : undefined;
      res
        .status(400)
        .json({
          success: false,
          message: "Validation failed",
          errors,
        });
    }
  };
}
