import { AxiosInstance } from "axios";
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
    status: "PENDING" | "PICKUP_SCHEDULED" | "PICKED_UP" | "WASHING" | "READY" | "OUT_FOR_DELIVERY" | "COMPLETED" | "CANCELLED";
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
    pickupDays: number[];
    defaultPickupTime: string;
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
    serviceDistribution: {
        [key: string]: number;
    };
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
    revenueTrend: Array<{
        date: string;
        revenue: number;
        expenses: number;
    }>;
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
    paymentMethods: Array<{
        method: string;
        count: number;
        amount: number;
    }>;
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
declare const api: AxiosInstance;
export declare const login: (phone: string, password: string) => Promise<{
    token: string;
    user: User;
}>;
export declare const getOrders: (filters?: {
    status?: string;
    page?: number;
    limit?: number;
}) => Promise<{
    orders: Order[];
    total: number;
}>;
export declare const updateOrderStatus: (orderId: string, status: string) => Promise<Order>;
export declare const assignDriver: (orderId: string, driverId: string) => Promise<Order>;
export declare const getCustomers: () => Promise<User[]>;
export declare const getDrivers: () => Promise<Driver[]>;
export declare const getDashboardStats: () => Promise<DashboardStats>;
export declare const getLoyaltyStats: () => Promise<LoyaltyStats>;
export declare const getLoyaltyRewards: () => Promise<LoyaltyReward[]>;
export declare const createLoyaltyReward: (reward: Omit<LoyaltyReward, "id">) => Promise<LoyaltyReward>;
export declare const updateLoyaltyReward: (id: string, updates: Partial<LoyaltyReward>) => Promise<LoyaltyReward>;
export declare const getLoyaltyTransactions: (limit?: number) => Promise<LoyaltyTransaction[]>;
export declare const getComplexes: () => Promise<Complex[]>;
export declare const createComplex: (complex: Omit<Complex, "id">) => Promise<Complex>;
export declare const updateComplex: (id: string, updates: Partial<Complex>) => Promise<Complex>;
export declare const getComplexResidents: (complexId: string) => Promise<Resident[]>;
export declare const getComplexPickupSchedule: (complexId: string) => Promise<BulkPickup[]>;
export declare const getComplexAnalytics: (complexId: string) => Promise<ComplexAnalytics>;
export declare const sendComplexBroadcast: (complexId: string, bulkPickupId: string) => Promise<{
    sentCount: number;
    failedCount: number;
}>;
export declare const getBulkPickups: (filters?: {
    status?: string;
    page?: number;
    limit?: number;
}) => Promise<{
    pickups: BulkPickup[];
    total: number;
}>;
export declare const createBulkPickup: (pickup: Omit<BulkPickup, "id" | "orderCount" | "totalWeightEstimate" | "totalRevenue">) => Promise<BulkPickup>;
export declare const updateBulkPickup: (id: string, updates: Partial<BulkPickup>) => Promise<BulkPickup>;
export declare const sendBulkPickupReminder: (pickupId: string) => Promise<{
    sentCount: number;
    failedCount: number;
}>;
export declare const getAccountingStats: (period: "daily" | "weekly" | "monthly") => Promise<AccountingStats>;
export declare const syncWithSage: () => Promise<{
    status: string;
    itemsSynced: number;
    timestamp: string;
}>;
export declare const exportAccountingReport: (period: "daily" | "weekly" | "monthly", format?: "csv" | "pdf") => Promise<Blob>;
export declare const getBeautyServices: () => Promise<BeautyService[]>;
export declare const getBeautyStylist: (stylistId: string) => Promise<BeautyStylist>;
export declare const getBeautyStylistList: (filters?: {
    specialty?: string;
    available?: boolean;
}) => Promise<BeautyStylist[]>;
export declare const getBeautyAppointments: (filters?: {
    status?: string;
    page?: number;
    limit?: number;
}) => Promise<{
    appointments: BeautyAppointment[];
    total: number;
}>;
export declare const createBeautyAppointment: (appointment: Omit<BeautyAppointment, "id" | "createdAt" | "customer" | "stylist" | "service">) => Promise<BeautyAppointment>;
export declare const updateBeautyAppointment: (id: string, updates: Partial<BeautyAppointment>) => Promise<BeautyAppointment>;
export declare const cancelBeautyAppointment: (appointmentId: string, reason?: string) => Promise<BeautyAppointment>;
export declare const getStylistAvailability: (stylistId: string, date: string) => Promise<Array<{
    startTime: string;
    endTime: string;
    isAvailable: boolean;
}>>;
export declare const getBeautyAppointmentStats: () => Promise<any>;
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
    queuePosition: number;
    estimatedDuration: number;
    status: "WAITING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
    enteredAt: string;
    completedAt?: string;
    totalCost: number;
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
export declare const getWashBays: () => Promise<WashBay[]>;
export declare const createWashBay: (bay: Omit<WashBay, "id">) => Promise<WashBay>;
export declare const updateWashBay: (id: string, updates: Partial<WashBay>) => Promise<WashBay>;
export declare const getWashQueue: (filters?: {
    status?: string;
    bayId?: string;
}) => Promise<WashQueue[]>;
export declare const addToWashQueue: (customerId: string, bayId?: string, estimatedDuration?: number) => Promise<WashQueue>;
export declare const updateWashQueueStatus: (queueId: string, status: string) => Promise<WashQueue>;
export declare const getWashVehicles: (customerId: string) => Promise<WashVehicle[]>;
export declare const addWashVehicle: (vehicle: Omit<WashVehicle, "id">) => Promise<WashVehicle>;
export declare const getWashStats: () => Promise<any>;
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
    status: "NEW" | "CONTACTED" | "VIEWING_SCHEDULED" | "VIEWING_COMPLETED" | "OFFER_MADE" | "CLOSED" | "LOST";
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
export declare const getProperties: (filters?: {
    type?: string;
    status?: string;
    page?: number;
    limit?: number;
}) => Promise<{
    properties: Property[];
    total: number;
}>;
export declare const createProperty: (property: Omit<Property, "id">) => Promise<Property>;
export declare const updateProperty: (id: string, updates: Partial<Property>) => Promise<Property>;
export declare const getPropertyLeads: (filters?: {
    propertyId?: string;
    status?: string;
    page?: number;
    limit?: number;
}) => Promise<{
    leads: PropertyLead[];
    total: number;
}>;
export declare const createPropertyLead: (lead: Omit<PropertyLead, "id">) => Promise<PropertyLead>;
export declare const updatePropertyLead: (id: string, updates: Partial<PropertyLead>) => Promise<PropertyLead>;
export declare const getPropertyShowings: (filters?: {
    propertyId?: string;
    status?: string;
}) => Promise<PropertyShowing[]>;
export declare const schedulePropertyShowing: (showing: Omit<PropertyShowing, "id">) => Promise<PropertyShowing>;
export declare const updatePropertyShowing: (id: string, updates: Partial<PropertyShowing>) => Promise<PropertyShowing>;
export declare const getApplications: (filters?: {
    propertyId?: string;
    status?: string;
    page?: number;
    limit?: number;
}) => Promise<{
    applications: Application[];
    total: number;
}>;
export declare const submitApplication: (application: Omit<Application, "id" | "appliedAt">) => Promise<Application>;
export declare const updateApplication: (id: string, updates: Partial<Application>) => Promise<Application>;
export declare const getEstateStats: () => Promise<any>;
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
    source: "property24" | "privateproperty";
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
    source: "property24" | "privateproperty";
    status: "NEW" | "CONTACTED" | "INTERESTED" | "NEGOTIATING" | "CLOSED";
    createdAt: string;
    contactedAt?: string;
    agentId: string;
}
export declare const searchProperty24: (filters?: {
    keyword?: string;
    minPrice?: number;
    maxPrice?: number;
    propertyType?: string;
    minBedrooms?: number;
    page?: number;
    pageSize?: number;
}) => Promise<{
    data: {
        results: PortalSearchResult[];
        totalCount: number;
        page: number;
        pageSize: number;
    };
}>;
export declare const searchPrivateProperty: (filters?: {
    keyword?: string;
    minPrice?: number;
    maxPrice?: number;
    propertyType?: string;
    minBedrooms?: number;
    page?: number;
    pageSize?: number;
}) => Promise<{
    data: {
        results: PortalSearchResult[];
        totalCount: number;
        page: number;
        pageSize: number;
    };
}>;
export declare const syncProperty24Properties: (params: {
    agentId: string;
}) => Promise<{
    data: {
        syncedCount: number;
        failedCount: number;
    };
}>;
export declare const syncPrivatePropertyListings: (params: {
    agentId: string;
}) => Promise<{
    data: {
        syncedCount: number;
        failedCount: number;
    };
}>;
export declare const getSyncedProperties: (filters?: {
    agentId: string;
    source?: "property24" | "privateproperty";
}) => Promise<{
    data: SyncedProperty[];
}>;
export declare const unsyncProperty: (params: {
    propertyId: string;
    agentId: string;
}) => Promise<{
    data: {
        success: boolean;
    };
}>;
export declare const resyncProperty: (params: {
    propertyId: string;
    agentId: string;
}) => Promise<{
    data: {
        success: boolean;
    };
}>;
export declare const getPortalLeads: (filters?: {
    agentId?: string;
    status?: string;
    source?: "property24" | "privateproperty";
}) => Promise<{
    data: PortalLead[];
}>;
export declare const updateLeadStatus: (params: {
    leadId: string;
    status: "NEW" | "CONTACTED" | "INTERESTED" | "NEGOTIATING" | "CLOSED";
    agentId: string;
}) => Promise<{
    data: PortalLead;
}>;
export declare const deleteLeadContact: (params: {
    leadId: string;
    agentId: string;
}) => Promise<{
    data: {
        success: boolean;
    };
}>;
export default api;
//# sourceMappingURL=api.d.ts.map