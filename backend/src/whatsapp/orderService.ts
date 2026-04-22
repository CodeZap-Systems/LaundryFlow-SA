// Order service for WhatsApp flow (Prisma-based)
const prisma = require("../client");
const bcrypt = require("bcryptjs");

export interface CatalogService {
  id: string;
  businessId: string;
  name: string;
  basePrice: number;
  estimatedTime: number;
  icon: string | null;
}

interface OrderData {
  businessId: string;
  serviceId: string;
  service: string;
  weight: number;
  address: string;
  pickupTime: string;
  pricePerKg: number;
  totalPrice: number;
  pickupType?: 'PICKUP' | 'DROPOFF';
  deliveryAddress?: string;
}

function normalizePhoneNumber(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, "");

  if (digits.length === 9) {
    return `+27${digits}`;
  }

  if (digits.length === 10 && digits.startsWith("0")) {
    return `+27${digits.slice(1)}`;
  }

  if (digits.length === 11 && digits.startsWith("27")) {
    return `+${digits}`;
  }

  return phoneNumber.startsWith("+") ? phoneNumber : `+${digits}`;
}

export async function getActiveLaundryServices(): Promise<CatalogService[]> {
  const services = await prisma.laundryService.findMany({
    where: {
      isActive: true,
      business: {
        isActive: true,
        vertical: "LAUNDRY",
      },
    },
    select: {
      id: true,
      businessId: true,
      name: true,
      basePrice: true,
      estimatedTime: true,
      icon: true,
    },
    orderBy: [{ createdAt: "asc" }],
    take: 3,
  });

  return services;
}

export async function createOrder(customerPhone: string, data: OrderData) {
  const normalizedPhone = normalizePhoneNumber(customerPhone);
  let user = await prisma.user.findUnique({
    where: { phone: normalizedPhone },
  });

  if (!user) {
    const hashedPassword = await bcrypt.hash(`wa-${Date.now()}`, 10);
    user = await prisma.user.create({
      data: {
        name: "WhatsApp Customer",
        phone: normalizedPhone,
        businessId: data.businessId,
        password: hashedPassword,
        role: "CUSTOMER",
      },
    });
  }

  const pickupDate = new Date(data.pickupTime);
  if (Number.isNaN(pickupDate.getTime())) {
    throw new Error(
      "Pickup time is invalid. Please choose a valid pickup slot.",
    );
  }

  const isDropoff = data.pickupType === "DROPOFF";
  const order = await prisma.order.create({
    data: {
      customerId: user.id,
      businessId: data.businessId,
      pickupAddress: data.address,
      deliveryAddress: isDropoff ? null : data.deliveryAddress || data.address,
      pickupTime: pickupDate,
      pickupType: data.pickupType || "PICKUP",
      paymentMethod: isDropoff ? "INSTORE" : "ONLINE",
      service: data.service,
      weightEstimate: data.weight,
      price: data.totalPrice,
      totalAmount: data.totalPrice,
      status: "PENDING",
      notes: `WhatsApp booking | serviceId=${data.serviceId} | pricePerKg=${data.pricePerKg} | type=${data.pickupType || 'PICKUP'}`,
    },
    include: {
      customer: true,
      business: true,
    },
  });

  return order;
}

export async function getOrderStatus(customerPhone: string) {
  const normalizedPhone = normalizePhoneNumber(customerPhone);
  const user = await prisma.user.findUnique({
    where: { phone: normalizedPhone },
  });

  if (!user) {
    return null;
  }

  const order = await prisma.order.findFirst({
    where: { customerId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      driver: {
        include: {
          user: true,
        },
      },
    },
  });

  if (!order) {
    return null;
  }

  return {
    id: order.id,
    status: order.status,
    service: order.service,
    totalAmount: order.totalAmount ?? order.price,
    pickupTime: order.pickupTime,
    pickupAddress: order.pickupAddress,
    driverName: order.driver?.user?.name ?? null,
  };
}
