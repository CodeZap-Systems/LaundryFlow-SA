import { Router } from "express";
import { prisma } from "../client/prisma";
import { authMiddleware, requireRoles } from "../middleware/auth";

const router = Router();

async function resolveBusinessIdFromUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      businesses: {
        select: { id: true },
        take: 1,
      },
    },
  });

  return user?.businesses?.[0]?.id || null;
}

router.get(
  "/stats",
  authMiddleware,
  requireRoles("ADMIN", "OPERATOR"),
  async (req, res) => {
    try {
      const role = String((req as any).user?.role || "").toUpperCase();
      const userId = String((req as any).user?.id || "");
      const requestedBusinessId =
        typeof req.query.businessId === "string" ? req.query.businessId : null;

      let businessIdFilter: string | null = null;

      if (role === "ADMIN") {
        businessIdFilter = requestedBusinessId;
      } else {
        businessIdFilter = await resolveBusinessIdFromUser(userId);
        if (!businessIdFilter) {
          return res
            .status(403)
            .json({ message: "No business linked to user" });
        }
      }

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const ordersToday = await prisma.order.count({
        where: {
          createdAt: { gte: todayStart },
          ...(businessIdFilter ? { businessId: businessIdFilter } : {}),
        },
      });
      const completedToday = await prisma.order.findMany({
        where: {
          completedAt: { gte: todayStart },
          status: "COMPLETED",
          ...(businessIdFilter ? { businessId: businessIdFilter } : {}),
        },
        select: { totalAmount: true },
      });
      const revenueToday = completedToday.reduce(
        (sum, o) => sum + Number(o.totalAmount ?? 0),
        0,
      );
      const response = {
        ordersToday,
        revenueToday,
        kgProcessed: 0,
        activeDrivers: 0,
        deliveryRate: 0,
        avgResponseTime: 0,
      };
      return res.json(response);
    } catch (e) {
      return res.status(500).json({ message: "Failed to fetch stats" });
    }
  },
);

export default router;
