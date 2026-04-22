// Main WhatsApp flow controller for LaundryFlow
import {
  sanitizeText,
  validateService,
  validateWeight,
  validateAddress,
  validateGlobalCommand,
} from "./validation";
import {
  createOrder,
  getActiveLaundryServices,
  getOrderStatus,
} from "./orderService";
import { generatePaymentLink, checkPaymentStatus } from "./paymentService";
import { sendNotificationWithRetry } from "./notificationService";
import {
  getSession,
  setSession,
  clearSession,
  SessionData,
  SessionState,
  UserSession,
} from "./sessionStore";

type PickupOption = {
  id: string;
  label: string;
  iso: string;
};

function buildPickupOptions(): PickupOption[] {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  const morning = new Date(tomorrow);
  morning.setHours(9, 0, 0, 0);

  const afternoon = new Date(tomorrow);
  afternoon.setHours(14, 0, 0, 0);

  const evening = new Date(tomorrow);
  evening.setHours(18, 0, 0, 0);

  return [
    { id: "1", label: "Tomorrow 9:00 AM", iso: morning.toISOString() },
    { id: "2", label: "Tomorrow 2:00 PM", iso: afternoon.toISOString() },
    { id: "3", label: "Tomorrow 6:00 PM", iso: evening.toISOString() },
  ];
}

function getPickupPrompt(): string {
  const pickupOptions = buildPickupOptions();
  return [
    "Choose your pickup slot:",
    ...pickupOptions.map((option) => `${option.id}. ${option.label}`),
    "",
    "Reply 1, 2, or 3.",
  ].join("\n");
}

async function startFlow(userId: string): Promise<string> {
  const services = await getActiveLaundryServices();
  if (!services.length) {
    return "No laundry services are available right now. Please try again later or contact support.";
  }

  await setSession(userId, {
    state: "service",
    services,
    data: {},
  });

  const menu = services
    .map(
      (service, index) =>
        `${index + 1}. ${service.name} - R${service.basePrice.toFixed(2)}/kg${service.icon ? ` ${service.icon}` : ""}`,
    )
    .join("\n");

  return `Welcome to LaundryFlow.\n\nChoose a service:\n${menu}\n\nReply 1, 2, or 3.`;
}

export async function handleWhatsAppMessage(
  userId: string,
  message: string,
): Promise<string> {
  const globalCmd = validateGlobalCommand(message);
  if (globalCmd) return await handleGlobalCommand(userId, globalCmd);

  const input = sanitizeText(message);
  const normalizedInput = input.toUpperCase();

  if (["HI", "HELLO", "START"].includes(normalizedInput)) {
    await clearSession(userId);
    return startFlow(userId);
  }

  let session = (await getSession(userId)) as UserSession | null;

  if (!session) {
    return startFlow(userId);
  }

  try {
    switch (session.state) {
      case "service": {
        const selectedIndex = validateService(input, session.services.length);
        if (!selectedIndex) {
          return "Invalid service option. Reply with 1, 2, or 3 to choose a service.";
        }

        const selectedService = session.services[selectedIndex - 1];
        if (!selectedService) {
          return "That service is not available right now. Reply MENU to reload the service list.";
        }

        session = {
          ...session,
          state: "weight",
          data: {
            ...session.data,
            businessId: selectedService.businessId,
            serviceId: selectedService.id,
            serviceName: selectedService.name,
            pricePerKg: selectedService.basePrice,
          },
        };
        await setSession(userId, session);
        return `You selected ${selectedService.name} at R${selectedService.basePrice.toFixed(2)}/kg.\n\nEnter your laundry weight in kg (1 to 50).`;
      }

      case "weight": {
        const weight = validateWeight(input);
        if (!weight) {
          return "Invalid weight. Enter numbers only, between 1 and 50 kg.";
        }

        const totalPrice = Number(
          ((session.data.pricePerKg ?? 0) * weight).toFixed(2),
        );
        session = {
          ...session,
          state: "pickup",
          data: {
            ...session.data,
            weight,
            totalPrice,
          },
        };
        await setSession(userId, session);
        return `${getPickupPrompt()}\n\nEstimated total so far: R${totalPrice.toFixed(2)}.`;
      }

      case "pickup": {
        const pickupIndex = validateService(input, 3);
        if (!pickupIndex) {
          return "Invalid pickup option. Reply 1, 2, or 3 to choose your pickup slot.";
        }

        const pickupOption = buildPickupOptions()[pickupIndex - 1];
        if (!pickupOption) {
          return "That pickup slot is not available. Reply 1, 2, or 3 to choose another slot.";
        }

        session = {
          ...session,
          state: "address",
          data: {
            ...session.data,
            pickupTime: pickupOption.iso,
            pickupLabel: pickupOption.label,
          },
        };
        await setSession(userId, session);
        return `Pickup scheduled for ${pickupOption.label}.\n\nSend your full pickup address or WhatsApp location text.`;
      }

      case "address": {
        if (!validateAddress(input)) {
          return "Address is too short. Send the full street address so we can collect your laundry.";
        }

        session = {
          ...session,
          state: "summary",
          data: {
            ...session.data,
            address: input,
          },
        };
        await setSession(userId, session);
        return [
          "Order summary:",
          `Service: ${session.data.serviceName}`,
          `Weight: ${session.data.weight} kg`,
          `Price: R${(session.data.totalPrice ?? 0).toFixed(2)}`,
          `Pickup: ${session.data.pickupLabel}`,
          `Address: ${input}`,
          "",
          "1. Confirm and pay",
          "2. Edit order",
        ].join("\n");
      }

      case "summary": {
        if (input === "1") {
          const order = await createOrder(userId, {
            businessId: session.data.businessId!,
            serviceId: session.data.serviceId!,
            service: session.data.serviceName!,
            weight: session.data.weight!,
            address: session.data.address!,
            pickupTime: session.data.pickupTime!,
            pricePerKg: session.data.pricePerKg!,
            totalPrice: session.data.totalPrice!,
          });

          const paymentUrl = await generatePaymentLink(
            order.id,
            session.data.totalPrice!,
            {
              businessId: session.data.businessId,
            },
          );

          session = {
            ...session,
            state: "payment",
            data: {
              ...session.data,
              orderId: order.id,
            },
          };
          await setSession(userId, session);

          return `Order ${order.id.slice(0, 8)} created successfully.\n\nPay here: ${paymentUrl}\n\nReply PAID after payment, or RETRY if you need a fresh payment link.`;
        }

        if (input === "2") {
          session = {
            ...session,
            state: "edit",
          };
          await setSession(userId, session);
          return "What do you want to edit?\n1. Service\n2. Weight\n3. Pickup time\n4. Address";
        }

        return "Invalid option. Reply 1 to confirm and pay, or 2 to edit your order.";
      }

      case "edit": {
        if (input === "1") {
          session = { ...session, state: "service", data: {} };
          await setSession(userId, session);
          return startFlow(userId);
        }

        if (input === "2") {
          session = { ...session, state: "weight" };
          await setSession(userId, session);
          return "Enter the updated weight in kg (1 to 50).";
        }

        if (input === "3") {
          session = { ...session, state: "pickup" };
          await setSession(userId, session);
          return getPickupPrompt();
        }

        if (input === "4") {
          session = { ...session, state: "address" };
          await setSession(userId, session);
          return "Send the updated pickup address.";
        }

        return "Invalid edit option. Reply 1, 2, 3, or 4.";
      }

      case "payment": {
        const normalized = input.toUpperCase();

        if (normalized === "PAID") {
          const paid = await checkPaymentStatus(session.data.orderId!);
          if (!paid) {
            return "Payment is not confirmed yet. Reply RETRY for a new payment link or try again in a moment.";
          }

          await sendNotificationWithRetry(
            userId,
            `Booking confirmed for ${session.data.serviceName}. Pickup is scheduled for ${session.data.pickupLabel}.`,
          );

          return `Payment received. Your booking is confirmed.\nOrder ID: ${session.data.orderId}\nPickup: ${session.data.pickupLabel}\n\nReply STATUS any time to track your order.`;
        }

        if (normalized === "RETRY") {
          const paymentUrl = await generatePaymentLink(
            session.data.orderId!,
            session.data.totalPrice!,
            {
              businessId: session.data.businessId,
            },
          );
          return `Here is your payment link again: ${paymentUrl}\n\nReply PAID once payment is complete.`;
        }

        return "Reply PAID after payment, or RETRY if you need a new payment link.";
      }

      default:
        await clearSession(userId);
        return startFlow(userId);
    }
  } catch (err) {
    return `We hit a problem processing your request: ${(err as Error).message || "Please try again."}`;
  }
}

async function handleGlobalCommand(
  userId: string,
  cmd: string,
): Promise<string> {
  switch (cmd) {
    case "MENU":
      await clearSession(userId);
      return startFlow(userId);
    case "HELP":
      return "Need help? Reply with MENU to restart, STATUS to track your latest order, or contact support on 0800-123-456.";
    case "STATUS":
      const order = await getOrderStatus(userId);
      return order
        ? `Order ${order.id.slice(0, 8)}\nStatus: ${order.status}\nService: ${order.service || "Laundry order"}\nPickup: ${new Date(order.pickupTime).toLocaleString("en-ZA")}\nDriver: ${order.driverName || "Not assigned yet"}`
        : "No active order found.";
    default:
      return "Unknown command.";
  }
}
