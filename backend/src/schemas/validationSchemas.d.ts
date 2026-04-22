/**
 * Input Validation Schemas using Zod
 * Validates all API request payloads
 */
import { z } from "zod";
export declare const createOrderSchema: z.ZodObject<{
    customerId: z.ZodString;
    pickupAddress: z.ZodString;
    pickupTime: z.ZodString;
    pickupType: z.ZodString;
    items: z.ZodArray<z.ZodObject<{
        serviceType: z.ZodEnum<["WASH_FOLD", "IRONING", "DRY_CLEANING"]>;
        quantity: z.ZodNumber;
        price: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        price: number;
        serviceType: "WASH_FOLD" | "IRONING" | "DRY_CLEANING";
        quantity: number;
    }, {
        price: number;
        serviceType: "WASH_FOLD" | "IRONING" | "DRY_CLEANING";
        quantity: number;
    }>, "many">;
    notes: z.ZodOptional<z.ZodString>;
    bulkPickupId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    customerId: string;
    pickupAddress: string;
    pickupTime: string;
    pickupType: string;
    items: {
        price: number;
        serviceType: "WASH_FOLD" | "IRONING" | "DRY_CLEANING";
        quantity: number;
    }[];
    notes?: string | undefined;
    bulkPickupId?: string | undefined;
}, {
    customerId: string;
    pickupAddress: string;
    pickupTime: string;
    pickupType: string;
    items: {
        price: number;
        serviceType: "WASH_FOLD" | "IRONING" | "DRY_CLEANING";
        quantity: number;
    }[];
    notes?: string | undefined;
    bulkPickupId?: string | undefined;
}>;
export declare const updateOrderStatusSchema: z.ZodObject<{
    status: z.ZodEnum<["PENDING", "PICKUP_SCHEDULED", "PICKED_UP", "WASHING", "READY", "OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"]>;
    notes: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    status: "PENDING" | "PICKUP_SCHEDULED" | "PICKED_UP" | "WASHING" | "READY" | "OUT_FOR_DELIVERY" | "COMPLETED" | "CANCELLED";
    notes?: string | undefined;
}, {
    status: "PENDING" | "PICKUP_SCHEDULED" | "PICKED_UP" | "WASHING" | "READY" | "OUT_FOR_DELIVERY" | "COMPLETED" | "CANCELLED";
    notes?: string | undefined;
}>;
export declare const assignDriverSchema: z.ZodObject<{
    driverId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    driverId: string;
}, {
    driverId: string;
}>;
export declare const createCustomerSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    phone: z.ZodString;
    password: z.ZodString;
    address: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    phone: string;
    email: string;
    password: string;
    address: string;
}, {
    name: string;
    phone: string;
    email: string;
    password: string;
    address: string;
}>;
export declare const updateCustomerSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    email: z.ZodOptional<z.ZodString>;
    phone: z.ZodOptional<z.ZodString>;
    address: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    phone?: string | undefined;
    email?: string | undefined;
    address?: string | undefined;
}, {
    name?: string | undefined;
    phone?: string | undefined;
    email?: string | undefined;
    address?: string | undefined;
}>;
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const createDriverSchema: z.ZodObject<{
    userId: z.ZodString;
    vehicleType: z.ZodString;
    licensePlate: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    userId: string;
    vehicleType: string;
    licensePlate?: string | undefined;
}, {
    userId: string;
    vehicleType: string;
    licensePlate?: string | undefined;
}>;
export declare const updateDriverAvailabilitySchema: z.ZodObject<{
    isAvailable: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    isAvailable: boolean;
}, {
    isAvailable: boolean;
}>;
export declare const initiatePaymentSchema: z.ZodObject<{
    orderId: z.ZodString;
    amount: z.ZodNumber;
    paymentMethod: z.ZodEnum<["PAYFAST", "BANK_TRANSFER", "CARD"]>;
}, "strip", z.ZodTypeAny, {
    orderId: string;
    amount: number;
    paymentMethod: "BANK_TRANSFER" | "PAYFAST" | "CARD";
}, {
    orderId: string;
    amount: number;
    paymentMethod: "BANK_TRANSFER" | "PAYFAST" | "CARD";
}>;
export declare const confirmPaymentSchema: z.ZodObject<{
    orderId: z.ZodString;
    transactionId: z.ZodOptional<z.ZodString>;
    status: z.ZodEnum<["SUCCESS", "FAILED", "PENDING"]>;
}, "strip", z.ZodTypeAny, {
    status: "PENDING" | "SUCCESS" | "FAILED";
    orderId: string;
    transactionId?: string | undefined;
}, {
    status: "PENDING" | "SUCCESS" | "FAILED";
    orderId: string;
    transactionId?: string | undefined;
}>;
export declare const redeemLoyaltySchema: z.ZodObject<{
    customerId: z.ZodString;
    points: z.ZodNumber;
    rewardId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    customerId: string;
    points: number;
    rewardId?: string | undefined;
}, {
    customerId: string;
    points: number;
    rewardId?: string | undefined;
}>;
export declare const validate: (schema: z.ZodObject<any>) => (req: any, res: any, next: any) => void;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
//# sourceMappingURL=validationSchemas.d.ts.map