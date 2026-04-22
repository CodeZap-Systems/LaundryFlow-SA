import { Request, Response, NextFunction } from "express";
/**
 * Middleware to validate route params (e.g., :id) as a UUID or Mongo ObjectId string.
 * Adjust the regex as needed for your ID format.
 */
export declare function validateIdParam(paramName: string): (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=validateIdParam.d.ts.map