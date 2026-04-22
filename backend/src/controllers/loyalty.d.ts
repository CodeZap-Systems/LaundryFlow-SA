import { Request, Response, NextFunction } from "express";
/**
 * Get customer's loyalty points balance
 */
export declare const getLoyaltyBalance: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get customer's loyalty transaction history
 */
export declare const getLoyaltyTransactions: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get available rewards
 */
export declare const getAvailableRewards: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Redeem loyalty points
 */
export declare const redeemLoyaltyPoints: (req: Request<{}, {}, {
    customerId: string;
    points: number;
    rewardId?: string;
}>, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=loyalty.d.ts.map