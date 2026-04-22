/**
 * Global Error Handler Middleware
 * Catches all errors and returns consistent error responses
 */
import { Request, Response, NextFunction } from "express";
declare class AppError extends Error {
    message: string;
    statusCode: number;
    isOperational: boolean;
    constructor(message: string, statusCode?: number, isOperational?: boolean);
}
declare const errorHandler: (err: any, req: Request, res: Response, next: NextFunction) => void;
declare const catchAsync: (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) => (req: Request, res: Response, next: NextFunction) => void;
export { AppError, errorHandler, catchAsync };
//# sourceMappingURL=errorHandler.d.ts.map