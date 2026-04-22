/**
 * Customer Portal API Routes
 * Handles customer authentication and order management
 */
import { Request, Response } from 'express';
/**
 * POST /api/customer/login
 * Authenticate customer with phone number
 */
export declare const customerLogin: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * Middleware: Verify customer token
 */
export declare const verifyCustomerToken: (req: Request, res: Response, next: any) => Response<any, Record<string, any>> | undefined;
/**
 * GET /api/customer/profile
 * Get customer profile data
 */
export declare const getCustomerProfile: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * GET /api/customer/orders
 * Get all orders for customer
 */
export declare const getCustomerOrders: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * GET /api/customer/orders/:orderId
 * Get specific order details
 */
export declare const getOrderDetails: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * POST /api/customer/orders/:orderId/rate
 * Rate a completed order
 */
export declare const rateOrder: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
/**
 * POST /api/customer/reorder
 * Create a new order based on previous order
 */
export declare const reorderService: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
declare const _default: {
    customerLogin: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    getCustomerProfile: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    getCustomerOrders: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    getOrderDetails: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    rateOrder: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    reorderService: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
    verifyCustomerToken: (req: Request, res: Response, next: any) => Response<any, Record<string, any>> | undefined;
};
export default _default;
//# sourceMappingURL=customerController.d.ts.map