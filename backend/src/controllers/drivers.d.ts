import { Request, Response, NextFunction } from "express";
/**
 * Get all drivers with optional filtering
 */
export declare const getDrivers: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get driver by ID
 */
export declare const getDriverById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Update driver availability
 */
export declare const updateDriverAvailability: (req: Request<{
    id: string;
}, {}, {
    isAvailable: boolean;
}>, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=drivers.d.ts.map