import { Request, Response, NextFunction } from "express";
/**
 * Get main dashboard metrics
 */
export declare const getDashboardMetrics: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get orders report with breakdown by status
 */
export declare const getOrdersReport: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get revenue report
 */
export declare const getRevenueReport: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get customer metrics
 */
export declare const getCustomerMetrics: (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=reports.d.ts.map