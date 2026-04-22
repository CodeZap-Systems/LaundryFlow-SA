import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Prisma } from "@prisma/client";
// @ts-ignore
import prisma from "../client";
import { getEnv } from "../config/env";

async function getPrimaryBusinessForUser(
  businesses: Array<{ id: string }> | undefined,
) {
  if (businesses?.[0]) {
    return businesses[0];
  }

  return prisma.business.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
}

interface SageConfigRecord {
  businessId?: string | null;
  merchantId?: string | null;
  companyId?: string | null;
  apiKey?: string | null;
  username?: string | null;
  password?: string | null;
  mode?: string | null;
  invoiceSyncEnabled?: boolean | null;
}

interface BusinessSettingsRecord {
  businessId: string;
  posPricesJson: unknown;
  priceListText: string | null;
  cashDrawerCommand: string | null;
  cardTerminalCommand: string | null;
  autoOpenDrawer: boolean | null;
}

let businessSettingsTableReady = false;

async function ensureBusinessSettingsTable() {
  if (businessSettingsTableReady) {
    return;
  }

  await prisma.$executeRaw(Prisma.sql`
    CREATE TABLE IF NOT EXISTS "business_settings" (
      "businessId" TEXT PRIMARY KEY REFERENCES "Business"("id") ON DELETE CASCADE,
      "posPricesJson" JSONB,
      "priceListText" TEXT,
      "cashDrawerCommand" TEXT,
      "cardTerminalCommand" TEXT,
      "autoOpenDrawer" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  businessSettingsTableReady = true;
}

async function getBusinessSettings(businessId: string) {
  await ensureBusinessSettingsTable();

  const rows = await prisma.$queryRaw<BusinessSettingsRecord[]>(Prisma.sql`
    SELECT
      "businessId",
      "posPricesJson",
      "priceListText",
      "cashDrawerCommand",
      "cardTerminalCommand",
      "autoOpenDrawer"
    FROM "business_settings"
    WHERE "businessId" = ${businessId}
    LIMIT 1
  `);

  const row = rows[0];
  return {
    posPrices:
      row && row.posPricesJson && typeof row.posPricesJson === "object"
        ? row.posPricesJson
        : null,
    priceListText: row?.priceListText || "",
    cashDrawerCommand: row?.cashDrawerCommand || "",
    cardTerminalCommand: row?.cardTerminalCommand || "",
    autoOpenDrawer: row?.autoOpenDrawer ?? true,
  };
}

async function saveBusinessSettings(
  businessId: string,
  settings: {
    posPrices?: unknown;
    priceListText?: string;
    cashDrawerCommand?: string;
    cardTerminalCommand?: string;
    autoOpenDrawer?: boolean;
  },
) {
  await ensureBusinessSettingsTable();

  await prisma.$executeRaw(Prisma.sql`
    INSERT INTO "business_settings" (
      "businessId",
      "posPricesJson",
      "priceListText",
      "cashDrawerCommand",
      "cardTerminalCommand",
      "autoOpenDrawer",
      "updatedAt"
    )
    VALUES (
      ${businessId},
      ${settings.posPrices ? JSON.stringify(settings.posPrices) : null}::jsonb,
      ${settings.priceListText?.trim() || null},
      ${settings.cashDrawerCommand?.trim() || null},
      ${settings.cardTerminalCommand?.trim() || null},
      ${settings.autoOpenDrawer ?? true},
      CURRENT_TIMESTAMP
    )
    ON CONFLICT ("businessId")
    DO UPDATE SET
      "posPricesJson" = EXCLUDED."posPricesJson",
      "priceListText" = EXCLUDED."priceListText",
      "cashDrawerCommand" = EXCLUDED."cashDrawerCommand",
      "cardTerminalCommand" = EXCLUDED."cardTerminalCommand",
      "autoOpenDrawer" = EXCLUDED."autoOpenDrawer",
      "updatedAt" = CURRENT_TIMESTAMP
  `);

  return getBusinessSettings(businessId);
}

async function getPersistedSageConfig(businessId: string) {
  const rows = await prisma.$queryRaw<SageConfigRecord[]>(Prisma.sql`
    SELECT
      "sageBusinessId" AS "businessId",
      "sageMerchantId" AS "merchantId",
      "sageCompanyId" AS "companyId",
      "sageApiKey" AS "apiKey",
      "sageUsername" AS "username",
      "sagePassword" AS "password",
      "sageMode" AS "mode",
      "sageInvoiceSyncEnabled" AS "invoiceSyncEnabled"
    FROM "Business"
    WHERE id = ${businessId}
    LIMIT 1
  `);

  const row = rows[0] || {};
  return {
    businessId: row.businessId || "",
    merchantId: row.merchantId || "",
    companyId: row.companyId || "",
    apiKey: row.apiKey || "",
    username: row.username || "",
    password: row.password || "",
    mode: row.mode === "live" ? "live" : "test",
    invoiceSyncEnabled: row.invoiceSyncEnabled ?? true,
  };
}

async function savePersistedSageConfig(
  businessId: string,
  config: {
    businessId?: string;
    merchantId?: string;
    companyId?: string;
    apiKey?: string;
    username?: string;
    password?: string;
    mode?: "test" | "live";
    invoiceSyncEnabled?: boolean;
  },
) {
  await prisma.$executeRaw(Prisma.sql`
    UPDATE "Business"
    SET
      "sageBusinessId" = ${config.businessId?.trim() || null},
      "sageMerchantId" = ${config.merchantId?.trim() || null},
      "sageCompanyId" = ${config.companyId?.trim() || null},
      "sageApiKey" = ${config.apiKey?.trim() || null},
      "sageUsername" = ${config.username?.trim() || null},
      "sagePassword" = ${config.password?.trim() || null},
      "sageMode" = ${config.mode === "live" ? "live" : "test"},
      "sageInvoiceSyncEnabled" = ${config.invoiceSyncEnabled ?? true}
    WHERE id = ${businessId}
  `);

  return getPersistedSageConfig(businessId);
}

/**
 * POST /api/operators/signup
 * Register new business operator
 */
export const operatorSignup = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      businessName,
      ownerName,
      phone,
      email,
      location,
      city,
      whatsappPhone,
      password,
      confirmPassword,
    } = req.body;

    // Validation
    if (!businessName || !ownerName || !phone || !password) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    // Check if phone already exists
    const existingUser = await prisma.user.findUnique({
      where: { phone },
    });

    if (existingUser) {
      return res
        .status(409)
        .json({ message: "Phone number already registered" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create business
    const business = await prisma.business.create({
      data: {
        name: businessName,
        ownerName,
        phone,
        email,
        location,
        city,
        whatsappPhone: whatsappPhone || phone,
        vertical: "LAUNDRY",
      },
    });

    // Create operator user
    const user = await prisma.user.create({
      data: {
        name: ownerName,
        phone,
        email,
        password: hashedPassword,
        role: "OPERATOR",
        businesses: {
          connect: { id: business.id },
        },
      },
    });

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        phone: user.phone,
        role: user.role,
        businessId: business.id,
      },
      getEnv("JWT_SECRET"),
      { expiresIn: "7d" },
    );

    // Return token and user (without password)
    const { password: _, ...userWithoutPassword } = user;

    res.status(201).json({
      token,
      user: {
        ...userWithoutPassword,
        business: {
          id: business.id,
          name: business.name,
          location: business.location,
        },
      },
    });
  } catch (error) {
    next(error);
    return;
  }
  return;
};

/**
 * POST /api/operators/verify-phone
 * Check if phone number is available
 */
export const verifyPhone = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    const existingUser = await prisma.user.findUnique({
      where: { phone },
    });

    res.status(200).json({
      available: !existingUser,
      message: existingUser
        ? "Phone number already registered"
        : "Phone number is available",
    });
  } catch (error) {
    next(error);
    return;
  }
  return;
};

/**
 * GET /api/operators/:id
 * Get operator details
 */
export const getOperator = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const operator = await prisma.user.findUnique({
      where: { id },
      include: {
        businesses: {
          take: 1,
        },
      },
    });

    if (!operator) {
      return res.status(404).json({ message: "Operator not found" });
    }

    if (operator.role !== "OPERATOR" && operator.role !== "ADMIN") {
      return res.status(403).json({ message: "User is not an operator/admin" });
    }

    const { password: _, businesses, ...userWithoutPassword } = operator;
    const primaryBusiness =
      businesses[0] ||
      (await prisma.business.findFirst({ orderBy: { createdAt: "asc" } }));

    res.status(200).json({
      ...userWithoutPassword,
      business: primaryBusiness || null,
    });
  } catch (error) {
    next(error);
    return;
  }
  return;
};

/**
 * PATCH /api/operators/:id
 * Update operator info
 */
export const updateOperator = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const {
      name,
      email,
      businessName,
      location,
      city,
      whatsappPhone,
      posPrices,
      priceListText,
      cashDrawerCommand,
      cardTerminalCommand,
      autoOpenDrawer,
    } = req.body;

    // Verify operator exists
    const operator = await prisma.user.findUnique({
      where: { id },
      include: {
        businesses: {
          select: { id: true },
          take: 1,
        },
      },
    });

    if (
      !operator ||
      (operator.role !== "OPERATOR" && operator.role !== "ADMIN")
    ) {
      return res.status(404).json({ message: "Operator/admin not found" });
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
      },
    });

    // Update business
    const primaryBusiness = await getPrimaryBusinessForUser(
      operator.businesses,
    );
    const businessId = primaryBusiness?.id;
    if (businessId) {
      await prisma.business.update({
        where: { id: businessId },
        data: {
          ...(businessName && { name: businessName }),
          ...(location && { location }),
          ...(city && { city }),
          ...(whatsappPhone && { whatsappPhone }),
        },
      });

      const hasSettingsPayload =
        typeof posPrices !== "undefined" ||
        typeof priceListText !== "undefined" ||
        typeof cashDrawerCommand !== "undefined" ||
        typeof cardTerminalCommand !== "undefined" ||
        typeof autoOpenDrawer !== "undefined";

      if (hasSettingsPayload) {
        await saveBusinessSettings(businessId, {
          posPrices,
          priceListText,
          cashDrawerCommand,
          cardTerminalCommand,
          autoOpenDrawer,
        });
      }
    }

    const { password: _, ...userWithoutPassword } = updatedUser;
    res.status(200).json(userWithoutPassword);
  } catch (error) {
    next(error);
    return;
  }
  return;
};

/**
 * GET /api/operators/:id/business
 * Get operator's business details
 */
export const getBusiness = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        businesses: {
          take: 1,
        },
      },
    });

    const business =
      user?.businesses?.[0] ||
      (await prisma.business.findFirst({ orderBy: { createdAt: "asc" } }));

    if (!user || !business) {
      return res.status(404).json({ message: "Business not found" });
    }

    const settings = await getBusinessSettings(business.id);

    res.status(200).json({
      ...business,
      settings,
    });
  } catch (error) {
    next(error);
    return;
  }
  return;
};

/**
 * GET /api/operators/:id/sage-config
 * Get persisted Sage configuration for the operator's business
 */
export const getSageConfig = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const operator = await prisma.user.findUnique({
      where: { id },
      include: {
        businesses: {
          select: { id: true },
          take: 1,
        },
      },
    });

    if (
      !operator ||
      (operator.role !== "OPERATOR" && operator.role !== "ADMIN")
    ) {
      return res.status(404).json({ message: "Operator/admin not found" });
    }

    const primaryBusiness = await getPrimaryBusinessForUser(
      operator.businesses,
    );
    const businessId = primaryBusiness?.id;
    if (!businessId) {
      return res
        .status(400)
        .json({ message: "Operator has no business linked" });
    }

    const config = await getPersistedSageConfig(businessId);

    return res.status(200).json({
      ...config,
      businessProfileLinked: Boolean(businessId),
    });
  } catch (error) {
    next(error);
    return;
  }
};

/**
 * PATCH /api/operators/:id/sage-config
 * Save persisted Sage configuration for the operator's business
 */
export const updateSageConfig = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;
    const {
      businessId,
      merchantId,
      companyId,
      apiKey,
      username,
      password,
      mode,
      invoiceSyncEnabled,
    } = req.body as {
      businessId?: string;
      merchantId?: string;
      companyId?: string;
      apiKey?: string;
      username?: string;
      password?: string;
      mode?: "test" | "live";
      invoiceSyncEnabled?: boolean;
    };

    const operator = await prisma.user.findUnique({
      where: { id },
      include: {
        businesses: {
          select: { id: true },
          take: 1,
        },
      },
    });

    if (
      !operator ||
      (operator.role !== "OPERATOR" && operator.role !== "ADMIN")
    ) {
      return res.status(404).json({ message: "Operator/admin not found" });
    }

    const primaryBusiness = await getPrimaryBusinessForUser(
      operator.businesses,
    );
    const operatorBusinessId = primaryBusiness?.id;
    if (!operatorBusinessId) {
      return res
        .status(400)
        .json({ message: "Operator has no business linked" });
    }

    const config = await savePersistedSageConfig(operatorBusinessId, {
      businessId,
      merchantId,
      companyId,
      apiKey,
      username,
      password,
      mode,
      invoiceSyncEnabled,
    });

    return res.status(200).json({
      ...config,
      businessProfileLinked: Boolean(operatorBusinessId),
    });
  } catch (error) {
    next(error);
    return;
  }
};
