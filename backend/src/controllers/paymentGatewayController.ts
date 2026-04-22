import { Request, Response, NextFunction } from "express";
import {
  paymentGatewayConfigService,
  SupportedGateway,
} from "../services/paymentGatewayConfigService";
import { qrCodeService } from "../services/qrCodeService";
import { paymentNotificationService } from "../services/paymentNotificationService";

function normalizeGateway(value: string): SupportedGateway {
  const gateway = String(value || "").toUpperCase();
  if (
    gateway !== "PAYFAST" &&
    gateway !== "VODAPAY" &&
    gateway !== "PAYSTACK"
  ) {
    throw new Error("Unsupported gateway");
  }
  return gateway;
}

function requireRouteParam(value: string | undefined, name: string): string {
  const normalized = String(value || "").trim();
  if (!normalized) {
    throw new Error(`Missing route parameter: ${name}`);
  }

  return normalized;
}

export const getPaymentGatewayConfig = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const operatorId = requireRouteParam(req.params.operatorId, "operatorId");
    const config =
      await paymentGatewayConfigService.getGatewayConfig(operatorId);
    res.status(200).json({ status: "success", data: config });
  } catch (error) {
    return next(error);
  }
};

export const updatePaymentGatewayConfig = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const gateway = normalizeGateway(
      requireRouteParam(req.params.gateway, "gateway"),
    );
    const operatorId = requireRouteParam(req.params.operatorId, "operatorId");
    const config = await paymentGatewayConfigService.updateGatewayConfig(
      operatorId,
      gateway,
      req.body || {},
    );
    res.status(200).json({ status: "success", data: config });
  } catch (error) {
    return next(error);
  }
};

export const testPaymentGatewayConfig = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const gateway = normalizeGateway(
      requireRouteParam(req.params.gateway, "gateway"),
    );
    const operatorId = requireRouteParam(req.params.operatorId, "operatorId");
    const result = await paymentGatewayConfigService.testGatewayConfig(
      operatorId,
      gateway,
    );

    res.status(200).json({ status: "success", data: result });
  } catch (error) {
    return next(error);
  }
};

export const updatePaymentNotificationSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const operatorId = requireRouteParam(req.params.operatorId, "operatorId");
    const config = await paymentGatewayConfigService.updateNotificationSettings(
      operatorId,
      req.body || {},
    );
    res.status(200).json({ status: "success", data: config });
  } catch (error) {
    return next(error);
  }
};

export const getPaymentNotificationHistory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const operatorId = requireRouteParam(req.params.operatorId, "operatorId");
    const operator =
      await paymentGatewayConfigService.getOperatorWithBusiness(operatorId);
    const limit = Number(req.query.limit || 30);
    const notifications =
      await paymentNotificationService.listBusinessNotifications(
        operator.businessId as string,
        limit,
      );

    res.status(200).json({ status: "success", data: notifications });
  } catch (error) {
    return next(error);
  }
};

export const createPaymentGatewayQRCode = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const gateway = normalizeGateway(
      requireRouteParam(req.params.gateway, "gateway"),
    );
    const operatorId = requireRouteParam(req.params.operatorId, "operatorId");
    const operator =
      await paymentGatewayConfigService.getOperatorWithBusiness(operatorId);

    const amount = req.query.amount ? Number(req.query.amount) : undefined;
    const orderId = req.query.orderId ? String(req.query.orderId) : undefined;
    const format = String(req.query.format || "png").toLowerCase();

    const payload = {
      gateway,
      operatorId: operator.id,
      businessId: operator.businessId as string,
      amount,
      orderId,
    };

    if (format === "svg") {
      const svg = await qrCodeService.generateSvg(payload);
      res.setHeader("Content-Type", "image/svg+xml");
      return res.status(200).send(svg);
    }

    const dataUrl = await qrCodeService.generateDataUrl(payload);
    return res.status(200).json({
      status: "success",
      data: {
        dataUrl,
      },
    });
  } catch (error) {
    return next(error);
  }
};
