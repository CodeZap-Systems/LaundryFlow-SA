import axios, { AxiosInstance } from "axios";

// TypeScript Interfaces
export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: "CUSTOMER" | "ADMIN" | "DRIVER";
  address?: string;
  createdAt: string;
}

export interface Driver {
  id: string;
  userId: string;
  user?: User;
  vehicleType: string;
  isAvailable: boolean;
}

export interface OrderItem {
  id: string;
  orderId: string;
  serviceType: "WASH_FOLD" | "IRONING" | "DRY_CLEANING";
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  customerId: string;
  customer?: User;
  pickupAddress: string;
  deliveryAddress?: string;
  pickupType?: "PICKUP" | "DROPOFF";
  pickupTime: string;
  weightEstimate?: number;
  price?: number;
  isPaid: boolean;
  status:
    | "PENDING"
    | "PICKUP_SCHEDULED"
    | "PICKED_UP"
    | "WASHING"
    | "READY"
    | "OUT_FOR_DELIVERY"
    | "COMPLETED"
    | "CANCELLED";
  driverId?: string;
  driver?: Driver;
  items: OrderItem[];
  createdAt: string;
}

export interface DashboardStats {
  totalOrdersToday: number;
  revenueToday: number;
  activeDeliveries: number;
  pendingOrders: number;
  weeklyOrders: Array<{
    date: string;
    count: number;
  }>;
}

export interface LoyaltyReward {
  id: string;
  name: string;
  description: string;
  pointsCost: number;
  discountPercent: number;
  isActive: boolean;
}

export interface LoyaltyTransaction {
  id: string;
  userId: string;
  orderId?: string;
  points: number;
  type: "EARNED" | "REDEEMED" | "BONUS" | "EXPIRED";
  description: string;
  createdAt: string;
  user?: User;
}

export interface Complex {
  id: string;
  name: string;
  address: string;
  gateCode?: string;
  contactPerson?: string;
  phoneNumber?: string;
  pickupDays: number[]; // 0-6 (Sunday-Saturday)
  defaultPickupTime: string; // HH:MM format
  discountPercent: number;
  isActive: boolean;
  residentsCount?: number;
  createdAt?: string;
}

export interface Resident {
  id: string;
  complexId: string;
  name: string;
  phone: string;
  unitNumber?: string;
  createdAt?: string;
}

export interface BulkPickup {
  id: string;
  complexId: string;
  pickupDate: string;
  pickupTime: string;
  status: string;
  orderCount?: number;
  totalWeightEstimate?: number;
  totalRevenue?: number;
}

export interface ComplexAnalytics {
  complexId: string;
  complexName: string;
  monthlyOrderVolume: number;
  averageOrderValue: number;
  totalRevenue: number;
  mostPopularService: string;
  serviceDistribution: { [key: string]: number };
}

export interface LoyaltyStats {
  totalPointsIssuedToday: number;
  totalPointsRedeemedThisMonth: number;
  activeRewardMembers: number;
  tierDistribution: {
    BRONZE: number;
    SILVER: number;
    GOLD: number;
    PLATINUM: number;
  };
  topCustomers: Array<{
    id: string;
    name: string;
    loyaltyPoints: number;
    totalOrdersCount: number;
    loyaltyTier: string;
  }>;
}

export interface AccountingStats {
  period: string;
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  totalExpenses: number;
  netProfit: number;
  revenueTrend: Array<{ date: string; revenue: number; expenses: number }>;
  serviceRevenue: Array<{
    service: string;
    revenue: number;
    percentage: number;
  }>;
  invoiceStatus: {
    drafted: number;
    sentToSage: number;
    paid: number;
    overdue: number;
  };
  paymentMethods: Array<{ method: string; count: number; amount: number }>;
  sageSyncStatus: {
    lastSync: string;
    status: "SUCCESS" | "PENDING" | "ERROR";
    itemsSynced: number;
  };
}

export interface BeautyService {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  duration: number;
  isActive: boolean;
}

export interface BeautyStylist {
  id: string;
  userId: string;
  user?: User;
  specialties: string[];
  bio: string;
  yearsExperience: number;
  rating: number;
  reviewCount: number;
  isAvailable: boolean;
  slots?: Array<{
    date: string;
    startTime: string;
    endTime: string;
    isBooked: boolean;
  }>;
}

export interface BeautyAppointment {
  id: string;
  customerId: string;
  stylistId: string;
  serviceId: string;
  appointmentDate: string;
  appointmentTime: string;
  duration: number;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  notes?: string;
  totalPrice: number;
  createdAt: string;
  customer?: User;
  stylist?: BeautyStylist;
  service?: BeautyService;
}

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api",
});

// Request interceptor - attach token from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("laundryflow_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("laundryflow_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  },
);

// API Functions
export const login = async (
  phone: string,
  password: string,
): Promise<{ token: string; user: User }> => {
  const response = await api.post("/auth/login", { phone, password });
  const { token, user } = response.data;
  localStorage.setItem("laundryflow_token", token);
  return { token, user };
};

export const getOrders = async (filters?: {
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ orders: Order[]; total: number }> => {
  const response = await api.get("/orders", { params: filters });
  return response.data;
};

export const updateOrderStatus = async (
  orderId: string,
  status: string,
): Promise<Order> => {
  const response = await api.patch(`/orders/${orderId}/status`, { status });
  return response.data;
};

export const assignDriver = async (
  orderId: string,
  driverId: string,
): Promise<Order> => {
  const response = await api.patch(`/orders/${orderId}/driver`, { driverId });
  return response.data;
};

export const getCustomers = async (): Promise<User[]> => {
  const response = await api.get("/users/customers");
  return response.data;
};

export const getDrivers = async (): Promise<Driver[]> => {
  const response = await api.get("/drivers");
  return response.data;
};

export const getDashboardStats = async (): Promise<DashboardStats> => {
  const response = await api.get("/laundry/stats");
  return response.data;
};

export const getLoyaltyStats = async (): Promise<LoyaltyStats> => {
  return {
    totalPointsIssuedToday: 0,
    totalPointsRedeemedThisMonth: 0,
    activeRewardMembers: 0,
    tierDistribution: {
      BRONZE: 0,
      SILVER: 0,
      GOLD: 0,
      PLATINUM: 0,
    },
    topCustomers: [],
  };
};

export const getLoyaltyRewards = async (): Promise<LoyaltyReward[]> => {
  const response = await api.get("/loyalty/rewards");
  return response.data?.data || [];
};

export const createLoyaltyReward = async (
  reward: Omit<LoyaltyReward, "id">,
): Promise<LoyaltyReward> => {
  return {
    id: `draft-${Date.now()}`,
    ...reward,
  };
};

export const updateLoyaltyReward = async (
  id: string,
  updates: Partial<LoyaltyReward>,
): Promise<LoyaltyReward> => {
  return {
    id,
    name: updates.name || "Reward",
    description: updates.description || "",
    pointsCost: updates.pointsCost || 0,
    discountPercent: updates.discountPercent || 0,
    isActive: updates.isActive ?? true,
  };
};

export const getLoyaltyTransactions = async (
  limit?: number,
): Promise<LoyaltyTransaction[]> => {
  return [];
};

export const getComplexes = async (): Promise<Complex[]> => {
  const response = await api.get("/complexes");
  return response.data;
};

export const createComplex = async (
  complex: Omit<Complex, "id">,
): Promise<Complex> => {
  const response = await api.post("/complexes", complex);
  return response.data;
};

export const updateComplex = async (
  id: string,
  updates: Partial<Complex>,
): Promise<Complex> => {
  const response = await api.patch(`/complexes/${id}`, updates);
  return response.data;
};

export const getComplexResidents = async (
  complexId: string,
): Promise<Resident[]> => {
  const response = await api.get(`/complexes/${complexId}/residents`);
  return response.data;
};

export const getComplexPickupSchedule = async (
  complexId: string,
): Promise<BulkPickup[]> => {
  const response = await api.get(`/complexes/${complexId}/pickups`);
  return response.data;
};

export const getComplexAnalytics = async (
  complexId: string,
): Promise<ComplexAnalytics> => {
  const response = await api.get(`/complexes/${complexId}/analytics`);
  return response.data;
};

export const sendComplexBroadcast = async (
  complexId: string,
  bulkPickupId: string,
): Promise<{ sentCount: number; failedCount: number }> => {
  const response = await api.post(`/complexes/${complexId}/broadcast`, {
    bulkPickupId,
  });
  return response.data;
};

// Bulk Pickup API Functions
export const getBulkPickups = async (filters?: {
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ pickups: BulkPickup[]; total: number }> => {
  const response = await api.get("/bulk-pickups", { params: filters });
  return response.data;
};

export const createBulkPickup = async (
  pickup: Omit<
    BulkPickup,
    "id" | "orderCount" | "totalWeightEstimate" | "totalRevenue"
  >,
): Promise<BulkPickup> => {
  const response = await api.post("/bulk-pickups", pickup);
  return response.data;
};

export const updateBulkPickup = async (
  id: string,
  updates: Partial<BulkPickup>,
): Promise<BulkPickup> => {
  const response = await api.patch(`/bulk-pickups/${id}`, updates);
  return response.data;
};

export const sendBulkPickupReminder = async (
  pickupId: string,
): Promise<{ sentCount: number; failedCount: number }> => {
  const response = await api.post(`/bulk-pickups/${pickupId}/send-reminder`);
  return response.data;
};

// Accounting API Functions
export const getAccountingStats = async (
  period: "daily" | "weekly" | "monthly",
): Promise<AccountingStats> => {
  const response = await api.get("/accounting/stats", { params: { period } });
  return response.data;
};

export const syncWithSage = async (): Promise<{
  status: string;
  itemsSynced: number;
  timestamp: string;
}> => {
  const response = await api.post("/accounting/sage/sync");
  return response.data;
};

export const exportAccountingReport = async (
  period: "daily" | "weekly" | "monthly",
  format: "csv" | "pdf" = "csv",
): Promise<Blob> => {
  const response = await api.get("/accounting/export", {
    params: { period, format },
    responseType: "blob",
  });
  return response.data;
};

// Beauty Service API Functions
export const getBeautyServices = async (): Promise<BeautyService[]> => {
  const response = await api.get("/beautyflow/services");
  return response.data;
};

export const getBeautyStylist = async (
  stylistId: string,
): Promise<BeautyStylist> => {
  const response = await api.get(`/beautyflow/stylists/${stylistId}`);
  return response.data;
};

export const getBeautyStylistList = async (filters?: {
  specialty?: string;
  available?: boolean;
}): Promise<BeautyStylist[]> => {
  const response = await api.get("/beautyflow/stylists", { params: filters });
  return response.data;
};

export const getBeautyAppointments = async (filters?: {
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ appointments: BeautyAppointment[]; total: number }> => {
  const response = await api.get("/beautyflow/appointments", {
    params: filters,
  });
  return response.data;
};

export const createBeautyAppointment = async (
  appointment: Omit<
    BeautyAppointment,
    "id" | "createdAt" | "customer" | "stylist" | "service"
  >,
): Promise<BeautyAppointment> => {
  const response = await api.post("/beautyflow/appointments", appointment);
  return response.data;
};

export const updateBeautyAppointment = async (
  id: string,
  updates: Partial<BeautyAppointment>,
): Promise<BeautyAppointment> => {
  const response = await api.patch(`/beautyflow/appointments/${id}`, updates);
  return response.data;
};

export const cancelBeautyAppointment = async (
  appointmentId: string,
  reason?: string,
): Promise<BeautyAppointment> => {
  const response = await api.delete(
    `/beautyflow/appointments/${appointmentId}`,
    {
      data: { reason },
    },
  );
  return response.data;
};

export const getStylistAvailability = async (
  stylistId: string,
  date: string,
): Promise<
  Array<{ startTime: string; endTime: string; isAvailable: boolean }>
> => {
  const response = await api.get(
    `/beautyflow/stylists/${stylistId}/availability`,
    { params: { date } },
  );
  return response.data;
};

export const getBeautyAppointmentStats = async (): Promise<any> => {
  const response = await api.get("/beautyflow/stats");
  return response.data;
};

// ============ WASH FLOW INTERFACES ============
export interface WashBay {
  id: string;
  bayNumber: string;
  location: string;
  capacity: number;
  status: "AVAILABLE" | "IN_USE" | "MAINTENANCE" | "OFFLINE";
  pricePerHour: number;
  isActive: boolean;
  createdAt?: string;
}

export interface WashQueue {
  id: string;
  bayId?: string;
  customerId: string;
  customer?: User;
  vehicleId?: string;
  queuePosition: number;
  estimatedDuration: number;
  status: "WAITING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  enteredAt: string;
  completedAt?: string;
  totalCost: number;
  collectionRequested?: boolean;
  collectionAddress?: string;
  collectionTime?: string;
  dropoffRequested?: boolean;
  dropoffAddress?: string;
  dropoffTime?: string;
  customerNotes?: string;
  updatedAt?: string;
}

export interface WashQueueBookingInput {
  customerId: string;
  bayId?: string;
  vehicleId?: string;
  estimatedDuration?: number;
  totalCost?: number;
  collectionRequested?: boolean;
  collectionAddress?: string;
  collectionTime?: string;
  dropoffRequested?: boolean;
  dropoffAddress?: string;
  dropoffTime?: string;
  customerNotes?: string;
}

export interface WashVehicle {
  id: string;
  customerId: string;
  licensePlate: string;
  vehicleType: string;
  make: string;
  model: string;
  color: string;
  createdAt?: string;
}

// Wash Flow API Functions
export const getWashBays = async (): Promise<WashBay[]> => {
  const response = await api.get("/washflow/bays");
  return response.data;
};

export const createWashBay = async (
  bay: Omit<WashBay, "id">,
): Promise<WashBay> => {
  const response = await api.post("/washflow/bays", bay);
  return response.data;
};

export const updateWashBay = async (
  id: string,
  updates: Partial<WashBay>,
): Promise<WashBay> => {
  const response = await api.patch(`/washflow/bays/${id}`, updates);
  return response.data;
};

export const getWashQueue = async (filters?: {
  status?: string;
  bayId?: string;
}): Promise<WashQueue[]> => {
  const response = await api.get("/washflow/queue", { params: filters });
  return response.data;
};

export const addToWashQueue = async (
  customerIdOrPayload: string | WashQueueBookingInput,
  bayId?: string,
  estimatedDuration?: number,
): Promise<WashQueue> => {
  const payload: WashQueueBookingInput =
    typeof customerIdOrPayload === "string"
      ? {
          customerId: customerIdOrPayload,
          bayId,
          estimatedDuration,
        }
      : customerIdOrPayload;

  const response = await api.post("/washflow/queue", {
    ...payload,
  });
  return response.data;
};

export const updateWashQueueStatus = async (
  queueId: string,
  status: string,
): Promise<WashQueue> => {
  const response = await api.patch(`/washflow/queue/${queueId}/status`, {
    status,
  });
  return response.data;
};

export const getWashVehicles = async (
  customerId: string,
): Promise<WashVehicle[]> => {
  const response = await api.get(`/washflow/vehicles/${customerId}`);
  return response.data;
};

export const addWashVehicle = async (
  vehicle: Omit<WashVehicle, "id">,
): Promise<WashVehicle> => {
  const response = await api.post("/washflow/vehicles", vehicle);
  return response.data;
};

export const getWashStats = async (): Promise<any> => {
  const response = await api.get("/washflow/stats");
  return response.data;
};

// ============ ESTATE FLOW INTERFACES ============
export interface Property {
  id: string;
  address: string;
  type: "APARTMENT" | "HOUSE" | "TOWNHOUSE" | "COMMERCIAL";
  bedrooms?: number;
  bathrooms?: number;
  size?: number;
  price: number;
  status: "AVAILABLE" | "RENTED" | "SOLD" | "MAINTENANCE" | "UNAVAILABLE";
  description?: string;
  images?: string[];
  agentId: string;
  createdAt?: string;
}

export interface PropertyLead {
  id: string;
  propertyId: string;
  property?: Property;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status:
    | "NEW"
    | "CONTACTED"
    | "VIEWING_SCHEDULED"
    | "VIEWING_COMPLETED"
    | "OFFER_MADE"
    | "CLOSED"
    | "LOST";
  notes?: string;
  createdAt?: string;
}

export interface PropertyShowing {
  id: string;
  propertyId: string;
  property?: Property;
  leadId: string;
  showingDate: string;
  showingTime: string;
  attendee?: string;
  feedback?: string;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  createdAt?: string;
}

export interface Application {
  id: string;
  propertyId: string;
  property?: Property;
  customerId: string;
  customer?: User;
  monthlyIncome: number;
  employmentStatus: string;
  references?: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";
  appliedAt?: string;
}

// Estate Flow API Functions
export const getProperties = async (filters?: {
  type?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ properties: Property[]; total: number }> => {
  const response = await api.get("/estateflow/properties", {
    params: filters,
  });
  return response.data;
};

export const createProperty = async (
  property: Omit<Property, "id">,
): Promise<Property> => {
  const response = await api.post("/estateflow/properties", property);
  return response.data;
};

export const updateProperty = async (
  id: string,
  updates: Partial<Property>,
): Promise<Property> => {
  const response = await api.patch(`/estateflow/properties/${id}`, updates);
  return response.data;
};

export const getPropertyLeads = async (filters?: {
  propertyId?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ leads: PropertyLead[]; total: number }> => {
  const response = await api.get("/estateflow/leads", { params: filters });
  return response.data;
};

export const createPropertyLead = async (
  lead: Omit<PropertyLead, "id">,
): Promise<PropertyLead> => {
  const response = await api.post("/estateflow/leads", lead);
  return response.data;
};

export const updatePropertyLead = async (
  id: string,
  updates: Partial<PropertyLead>,
): Promise<PropertyLead> => {
  const response = await api.patch(`/estateflow/leads/${id}`, updates);
  return response.data;
};

export const getPropertyShowings = async (filters?: {
  propertyId?: string;
  status?: string;
}): Promise<PropertyShowing[]> => {
  const response = await api.get("/estateflow/showings", { params: filters });
  return response.data;
};

export const schedulePropertyShowing = async (
  showing: Omit<PropertyShowing, "id">,
): Promise<PropertyShowing> => {
  const response = await api.post("/estateflow/showings", showing);
  return response.data;
};

export const updatePropertyShowing = async (
  id: string,
  updates: Partial<PropertyShowing>,
): Promise<PropertyShowing> => {
  const response = await api.patch(`/estateflow/showings/${id}`, updates);
  return response.data;
};

export const getApplications = async (filters?: {
  propertyId?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ applications: Application[]; total: number }> => {
  const response = await api.get("/estateflow/applications", {
    params: filters,
  });
  return response.data;
};

export const submitApplication = async (
  application: Omit<Application, "id" | "appliedAt">,
): Promise<Application> => {
  const response = await api.post("/estateflow/applications", application);
  return response.data;
};

export const updateApplication = async (
  id: string,
  updates: Partial<Application>,
): Promise<Application> => {
  const response = await api.patch(`/estateflow/applications/${id}`, updates);
  return response.data;
};

export const getEstateStats = async (): Promise<any> => {
  const response = await api.get("/estateflow/stats");
  return response.data;
};

// ============ PROPERTY PORTAL INTEGRATION INTERFACES ============
export interface PortalSearchResult {
  id: string;
  address: string;
  city: string;
  bedrooms?: number;
  bathrooms?: number;
  price: number;
  propertyType: string;
  source: "property24" | "privateproperty";
  portalUrl?: string;
  images?: string[];
  description?: string;
}

export interface SyncedProperty {
  id: string;
  address: string;
  city: string;
  propertyType: string;
  price: number;
  source: "property24" | "privateproperty" | "addprop";
  status: "ACTIVE" | "PENDING" | "FAILED";
  lastSyncedAt?: string;
  portPropertyId?: string;
  syncedToAgentId: string;
}

export interface PortalLead {
  id: string;
  name: string;
  email: string;
  phone: string;
  propertyAddress: string;
  propertyCity: string;
  propertyPrice: number;
  source: "property24" | "privateproperty" | "addprop";
  status: "NEW" | "CONTACTED" | "INTERESTED" | "NEGOTIATING" | "CLOSED";
  createdAt: string;
  contactedAt?: string;
  agentId: string;
}

export interface PortalSearchResponse {
  data: {
    results: PortalSearchResult[];
    totalCount: number;
    page: number;
    pageSize: number;
  };
  cache?: {
    hit: boolean;
    stale: boolean;
  };
}

// Property Portal API Functions
export const searchProperty24 = async (filters?: {
  keyword?: string;
  minPrice?: number;
  maxPrice?: number;
  propertyType?: string;
  minBedrooms?: number;
  page?: number;
  pageSize?: number;
}): Promise<PortalSearchResponse> => {
  const response = await api.get("/estateflow/portals/property24/search", {
    params: filters,
  });
  return response.data;
};

export const searchPrivateProperty = async (filters?: {
  keyword?: string;
  minPrice?: number;
  maxPrice?: number;
  propertyType?: string;
  minBedrooms?: number;
  page?: number;
  pageSize?: number;
}): Promise<PortalSearchResponse> => {
  const response = await api.get("/estateflow/portals/privateproperty/search", {
    params: filters,
  });
  return response.data;
};

export const searchAddProp = async (filters?: {
  keyword?: string;
  minPrice?: number;
  maxPrice?: number;
  propertyType?: string;
  minBedrooms?: number;
  page?: number;
  pageSize?: number;
}): Promise<PortalSearchResponse> => {
  const response = await api.get("/estateflow/portals/addprop/search", {
    params: filters,
  });
  return response.data;
};

export const suggestEstateAreas = async (
  query: string,
  limit = 8,
): Promise<string[]> => {
  const response = await api.get("/estateflow/areas/suggest", {
    params: { q: query, limit },
  });
  return response.data?.data?.areas || [];
};

export const syncProperty24Properties = async (params: {
  agentId: string;
}): Promise<{
  data: { syncedCount: number; failedCount: number };
}> => {
  const response = await api.post(
    "/estateflow/portals/property24/sync",
    params,
  );
  return response.data;
};

export const syncPrivatePropertyListings = async (params: {
  agentId: string;
}): Promise<{
  data: { syncedCount: number; failedCount: number };
}> => {
  const response = await api.post(
    "/estateflow/portals/privateproperty/sync",
    params,
  );
  return response.data;
};

export const syncAddPropListings = async (params: {
  agentId: string;
}): Promise<{
  data: { syncedCount: number; failedCount: number };
}> => {
  const response = await api.post("/estateflow/portals/addprop/sync", params);
  return response.data;
};

export const getSyncedProperties = async (filters?: {
  agentId: string;
  source?: "property24" | "privateproperty" | "addprop";
}): Promise<{ data: SyncedProperty[] }> => {
  const response = await api.get("/estateflow/portals/synced", {
    params: filters,
  });
  return response.data;
};

export const unsyncProperty = async (params: {
  propertyId: string;
  agentId: string;
}): Promise<{ data: { success: boolean } }> => {
  const response = await api.post("/estateflow/portals/unsync", params);
  return response.data;
};

export const resyncProperty = async (params: {
  propertyId: string;
  agentId: string;
}): Promise<{ data: { success: boolean } }> => {
  const response = await api.post("/estateflow/portals/resync", params);
  return response.data;
};

export const getPortalLeads = async (filters?: {
  agentId?: string;
  status?: string;
  source?: "property24" | "privateproperty" | "addprop";
}): Promise<{ data: PortalLead[] }> => {
  const response = await api.get("/estateflow/portals/leads", {
    params: filters,
  });
  return response.data;
};

export const updateLeadStatus = async (params: {
  leadId: string;
  status: "NEW" | "CONTACTED" | "INTERESTED" | "NEGOTIATING" | "CLOSED";
  agentId: string;
}): Promise<{ data: PortalLead }> => {
  const response = await api.post(
    "/estateflow/portals/leads/update-status",
    params,
  );
  return response.data;
};

export const deleteLeadContact = async (params: {
  leadId: string;
  agentId: string;
}): Promise<{ data: { success: boolean } }> => {
  const response = await api.post("/estateflow/portals/leads/delete", params);
  return response.data;
};

export default api;
