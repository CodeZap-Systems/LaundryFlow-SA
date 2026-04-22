import { Request, Response, NextFunction } from "express";
import { prisma } from "../client/prisma";
import logger from "../utils/logger";
import { AppError } from "../middleware/errorHandler";
import { CreateCustomerInput } from "../schemas/validationSchemas";
import bcrypt from "bcryptjs";

/**
 * Create a new customer
 */
export const createCustomer = async (
  req: Request<{}, {}, CreateCustomerInput>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { name, email, phone, password, address } = req.body;

    // Check if customer with email or phone already exists
    const existing = await prisma.user.findFirst({
      where: {
        role: "CUSTOMER",
        OR: [{ email }, { phone }],
      },
    });

    if (existing) {
      return next(
        new AppError(
          existing.email === email
            ? "Email already registered"
            : "Phone number already registered",
          400,
        ),
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(
      password,
      parseInt(process.env.BCRYPT_ROUNDS || "10"),
    );

    // Create customer
    const customer = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        address,
        password: passwordHash,
        role: "CUSTOMER",
      },
    });

    logger.info(`Customer created: ${customer.id}`);

    // Return customer without password
    const { password: _, ...customerWithoutPassword } = customer;

    res.status(201).json({
      status: "success",
      data: customerWithoutPassword,
    });
  } catch (error) {
    logger.error("Error creating customer:", error);
    next(new AppError("Failed to create customer", 500));
  }
};

/**
 * Get all customers with optional filtering
 */
export const getCustomers = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { limit = "10", offset = "0", search } = req.query;

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search as string } },
      ];
    }

    where.role = "CUSTOMER";
    const customers = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        loyaltyPoints: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    const total = await prisma.user.count({ where });

    res.json({
      status: "success",
      data: customers,
      pagination: {
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      },
    });
  } catch (error) {
    logger.error("Error fetching customers:", error);
    next(new AppError("Failed to fetch customers", 500));
  }
};

/**
 * Get customer by ID
 */
export const getCustomerById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const customer = await prisma.user.findUnique({
      where: { id, role: "CUSTOMER" },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        loyaltyTransactions: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
      },
    });

    if (!customer) {
      return next(new AppError("Customer not found", 404));
    }

    // Don't return password hash
    const { password: _, ...customerWithoutPassword } = customer;

    res.json({
      status: "success",
      data: customerWithoutPassword,
    });
  } catch (error) {
    logger.error("Error fetching customer:", error);
    next(new AppError("Failed to fetch customer", 500));
  }
};

/**
 * Update customer details
 */
export const updateCustomer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address } = req.body;

    // Verify customer exists
    const customer = await prisma.user.findUnique({
      where: { id, role: "CUSTOMER" },
    });

    if (!customer) {
      return next(new AppError("Customer not found", 404));
    }

    // Check for duplicate email or phone
    if (email && email !== customer.email) {
      const existing = await prisma.user.findFirst({
        where: { email, role: "CUSTOMER" },
      });
      if (existing) {
        return next(new AppError("Email already in use", 400));
      }
    }

    if (phone && phone !== customer.phone) {
      const existing = await prisma.user.findFirst({
        where: { phone, role: "CUSTOMER" },
      });
      if (existing) {
        return next(new AppError("Phone number already in use", 400));
      }
    }

    // Update customer
    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: name || customer.name,
        email: email || customer.email,
        phone: phone || customer.phone,
        address: address || customer.address,
      },
    });

    logger.info(`Customer ${id} updated`);

    // Return without password
    const { password: _, ...customerWithoutPassword } = updated;

    res.json({
      status: "success",
      data: customerWithoutPassword,
    });
  } catch (error) {
    logger.error("Error updating customer:", error);
    next(new AppError("Failed to update customer", 500));
  }
};

/**
 * Delete a customer
 */
export const deleteCustomer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    // Verify customer exists
    const customer = await prisma.user.findUnique({
      where: { id, role: "CUSTOMER" },
    });

    if (!customer) {
      return next(new AppError("Customer not found", 404));
    }

    // Delete customer (cascades to orders, transactions, etc.)
    await prisma.user.delete({
      where: { id },
    });

    logger.info(`Customer ${id} deleted`);

    res.json({
      status: "success",
      message: "Customer deleted successfully",
    });
  } catch (error) {
    logger.error("Error deleting customer:", error);
    next(new AppError("Failed to delete customer", 500));
  }
};
