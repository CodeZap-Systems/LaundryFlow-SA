import { Request, Response, NextFunction } from "express";
import { CreateOrderInput, UpdateOrderStatusInput } from "../schemas/validationSchemas";
/**
 * Create a new order
 */
export declare const createOrder: (req: Request<{}, {}, CreateOrderInput>, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get all orders with optional filtering
 */
export declare const getOrders: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get order by ID
 */
export declare const getOrderById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Update order status
 */
export declare const updateOrderStatus: (req: Request<{
    id: string;
}, {}, UpdateOrderStatusInput>, res: Response, next: NextFunction) => Promise<void>;
/**
 * Assign driver to order for pickup/delivery
 */
export declare const assignDriver: (req: Request<{
    id: string;
}, {}, {
    driverId: string;
}>, res: Response, next: NextFunction) => Promise<void>;
/**
 * Delete order (only PENDING orders)
 */
export declare const deleteOrder: (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=orders.d.ts.map