const prisma = require('../client');

/**
 * Get all customers
 * Admin only
 */
exports.getCustomers = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;

    const where = { role: 'CUSTOMER' };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [customers, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          orders: { select: { id: true, status: true, price: true, createdAt: true } },
        },
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ data: customers, total });
  } catch (error) {
    next(error);
  }
};

/**
 * Get drivers
 * Admin only
 */
exports.getDrivers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;

    const [drivers, total] = await Promise.all([
      prisma.driver.findMany({
        include: {
          user: { select: { id: true, name: true, phone: true } },
          orders: { select: { id: true, status: true, createdAt: true } },
        },
        skip,
        take: parseInt(limit),
        orderBy: { user: { createdAt: 'desc' } },
      }),
      prisma.driver.count(),
    ]);

    res.json({ data: drivers, total });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single user
 */
exports.getUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        orders: { include: { items: true, driver: true }, orderBy: { createdAt: 'desc' } },
        driver: true,
        loyaltyTransactions: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user profile
 */
exports.getProfile = async (req, res, next) => {
  try {
    const { id } = req.user;

    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        orders: { take: 5, orderBy: { createdAt: 'desc' } },
        driver: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user profile
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { id } = req.user;
    const { name, email, address, smsOnly } = req.body;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
        ...(address && { address }),
        ...(typeof smsOnly === 'boolean' && { smsOnly }),
      },
      include: { orders: { take: 5 } },
    });

    res.json({ data: updated });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user loyalty summary
 */
exports.getLoyaltySummary = async (req, res, next) => {
  try {
    const { id } = req.user;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        loyaltyPoints: true,
        loyaltyTier: true,
        totalOrdersCount: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const transactions = await prisma.loyaltyTransaction.findMany({
      where: { userId: id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    res.json({ data: { ...user, recentTransactions: transactions } });
  } catch (error) {
    next(error);
  }
};

module.exports = exports;
