// Auth Middleware: JWT verification
import jwt from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";

function ensureJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET is missing or too weak. Use at least 32 characters.",
    );
  }
  return secret;
}

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const secret = ensureJwtSecret();
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ message: "No token provided" });
      return;
    }
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, secret) as Record<string, unknown>;
    (req as any).user = decoded;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
    return;
  }
}

/** Alias for legacy JS routes that import { protect } */
export const protect = authMiddleware;
/** Alias for legacy JS routes that import { authenticateToken } */
export const authenticateToken = authMiddleware;

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    if (!user || user.role !== "ADMIN") {
      res.status(403).json({ message: "Admin access required" });
      return;
    }
    next();
  } catch {
    res.status(403).json({ message: "Access denied" });
    return;
  }
}

export function requireRoles(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = (req as any).user;
      const role = String(user?.role || "").toUpperCase();
      if (!role || !allowedRoles.map((r) => r.toUpperCase()).includes(role)) {
        res.status(403).json({ message: "Insufficient permissions" });
        return;
      }
      next();
    } catch {
      res.status(403).json({ message: "Access denied" });
      return;
    }
  };
}
