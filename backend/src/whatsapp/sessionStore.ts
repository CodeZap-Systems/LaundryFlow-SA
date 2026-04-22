import fs from "fs/promises";
import path from "path";

export type SessionState =
  | "service"
  | "weight"
  | "pickup"
  | "address"
  | "summary"
  | "edit"
  | "payment";

export type SessionData = {
  serviceId?: string;
  serviceName?: string;
  businessId?: string;
  weight?: number;
  address?: string;
  pricePerKg?: number;
  totalPrice?: number;
  pickupTime?: string;
  pickupLabel?: string;
  orderId?: string;
};

export type UserSession = {
  state: SessionState;
  services: Array<{
    id: string;
    name: string;
    basePrice: number;
    icon?: string | null;
    businessId: string;
  }>;
  data: SessionData;
  updatedAt: string;
};

type SessionStore = Record<string, UserSession>;

const DATA_DIR = path.resolve(process.cwd(), ".data");
const SESSIONS_FILE = path.join(DATA_DIR, "whatsapp-sessions.json");
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

async function ensureStoreFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(SESSIONS_FILE);
  } catch {
    await fs.writeFile(SESSIONS_FILE, JSON.stringify({}, null, 2), "utf8");
  }
}

async function readStore(): Promise<SessionStore> {
  await ensureStoreFile();
  const raw = await fs.readFile(SESSIONS_FILE, "utf8");
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

async function writeStore(store: SessionStore): Promise<void> {
  await ensureStoreFile();
  await fs.writeFile(SESSIONS_FILE, JSON.stringify(store, null, 2), "utf8");
}

function isExpired(session: UserSession): boolean {
  const updatedMs = new Date(session.updatedAt).getTime();
  if (!Number.isFinite(updatedMs)) return true;
  return Date.now() - updatedMs > SESSION_TTL_MS;
}

export async function getSession(userId: string): Promise<UserSession | null> {
  const store = await readStore();
  const session = store[userId];
  if (!session) return null;

  if (isExpired(session)) {
    delete store[userId];
    await writeStore(store);
    return null;
  }

  return session;
}

export async function setSession(
  userId: string,
  session: Omit<UserSession, "updatedAt">,
): Promise<UserSession> {
  const store = await readStore();
  const persisted: UserSession = {
    ...session,
    updatedAt: new Date().toISOString(),
  };
  store[userId] = persisted;
  await writeStore(store);
  return persisted;
}

export async function clearSession(userId: string): Promise<void> {
  const store = await readStore();
  if (store[userId]) {
    delete store[userId];
    await writeStore(store);
  }
}
