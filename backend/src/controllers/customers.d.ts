import { Request, Response, NextFunction } from "express";
import { CreateCustomerInput } from "../schemas/validationSchemas";
/**
 * Create a new customer
 */
export declare const createCustomer: (req: Request<{}, {}, CreateCustomerInput>, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get all customers with optional filtering
 */
export declare const getCustomers: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Get customer by ID
 */
export declare const getCustomerById: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Update customer details
 */
export declare const updateCustomer: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Delete a customer
 */
export declare const deleteCustomer: (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=customers.d.ts.map