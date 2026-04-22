"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncCustomerToSage = syncCustomerToSage;
exports.createInvoiceForOrder = createInvoiceForOrder;
exports.markInvoicePaid = markInvoicePaid;
exports.getDailyRevenueSummary = getDailyRevenueSummary;
var prisma_1 = __importDefault(require("../client/prisma"));
// @ts-ignore
var sageContactsService_1 = __importDefault(require("./sageContactsService"));
// @ts-ignore
var sageInvoicesService_1 = __importDefault(require("./sageInvoicesService"));
// @ts-ignore
var sagePaymentsService_1 = __importDefault(require("./sagePaymentsService"));
/**
 * Sage Laundry Sync Service
 * Synchronizes LaundryFlow data with Sage accounting system
 */
function syncCustomerToSage(userId) {
    return __awaiter(this, void 0, void 0, function () {
        var user, sageCustomer, updated, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 4, , 5]);
                    return [4 /*yield*/, prisma_1.default.user.findUnique({ where: { id: userId } })];
                case 1:
                    user = _a.sent();
                    if (!user)
                        throw new Error("User ".concat(userId, " not found"));
                    if (user.sageCustomerId)
                        return [2 /*return*/, user];
                    return [4 /*yield*/, sageContactsService_1.default.createCustomer({
                            name: user.name,
                            phone: user.phone,
                            email: user.email,
                            address: user.address,
                            city: "Johannesburg",
                            postalCode: "2000",
                        })];
                case 2:
                    sageCustomer = _a.sent();
                    return [4 /*yield*/, prisma_1.default.user.update({
                            where: { id: userId },
                            data: { sageCustomerId: sageCustomer.id },
                        })];
                case 3:
                    updated = _a.sent();
                    return [2 /*return*/, updated];
                case 4:
                    error_1 = _a.sent();
                    throw error_1;
                case 5: return [2 /*return*/];
            }
        });
    });
}
function createInvoiceForOrder(orderId) {
    return __awaiter(this, void 0, void 0, function () {
        var order, customer, glAccountMap_1, invoiceItems, subtotal, taxAmount, total, sageInvoice, updated, error_2;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 6, , 7]);
                    return [4 /*yield*/, prisma_1.default.order.findUnique({
                            where: { id: orderId },
                            include: { customer: true, items: true },
                        })];
                case 1:
                    order = _a.sent();
                    if (!order)
                        throw new Error("Order ".concat(orderId, " not found"));
                    customer = order.customer;
                    if (!!customer.sageCustomerId) return [3 /*break*/, 3];
                    return [4 /*yield*/, syncCustomerToSage(customer.id)];
                case 2:
                    customer = _a.sent();
                    _a.label = 3;
                case 3:
                    glAccountMap_1 = {
                        WASH_FOLD: "1200",
                        IRONING: "1201",
                        DRY_CLEANING: "1202",
                        WASH_DRY: "1200",
                    };
                    invoiceItems = order.items.map(function (item) { return ({
                        description: item.serviceType.replace(/_/g, " "),
                        quantity: item.quantity,
                        price: item.price,
                        glAccount: glAccountMap_1[item.serviceType] || "1200",
                    }); });
                    subtotal = invoiceItems.reduce(function (sum, item) { return sum + item.price * item.quantity; }, 0);
                    taxAmount = Math.round(subtotal * 0.15 * 100) / 100;
                    total = Math.round((subtotal + taxAmount) * 100) / 100;
                    return [4 /*yield*/, sageInvoicesService_1.default.createSalesInvoice({
                            customerId: customer.sageCustomerId,
                            invoiceDate: new Date(order.createdAt).toISOString().split("T")[0],
                            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                                .toISOString()
                                .split("T")[0],
                            items: invoiceItems,
                            taxAmount: taxAmount,
                            total: total,
                        })];
                case 4:
                    sageInvoice = _a.sent();
                    return [4 /*yield*/, prisma_1.default.order.update({
                            where: { id: orderId },
                            data: {
                                sageInvoiceId: sageInvoice.id,
                                invoiceNumber: sageInvoice.invoiceNumber,
                                sageSyncedAt: new Date(),
                                sageSync: true,
                            },
                        })];
                case 5:
                    updated = _a.sent();
                    return [2 /*return*/, updated];
                case 6:
                    error_2 = _a.sent();
                    throw error_2;
                case 7: return [2 /*return*/];
            }
        });
    });
}
function markInvoicePaid(orderId) {
    return __awaiter(this, void 0, void 0, function () {
        var order, updated, error_3;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 5, , 6]);
                    return [4 /*yield*/, prisma_1.default.order.findUnique({ where: { id: orderId } })];
                case 1:
                    order = _a.sent();
                    if (!order || !order.sageInvoiceId)
                        throw new Error("Order ".concat(orderId, " has no Sage invoice"));
                    return [4 /*yield*/, sagePaymentsService_1.default.recordPayment({
                            invoiceId: order.sageInvoiceId,
                            amount: order.price,
                            paymentDate: new Date().toISOString().split("T")[0],
                            paymentMethod: "BANK_TRANSFER",
                            reference: "LaundryFlow Order ".concat(order.id.slice(0, 8)),
                            description: "Order payment received",
                        })];
                case 2:
                    _a.sent();
                    return [4 /*yield*/, sageInvoicesService_1.default.updateInvoiceStatus(order.sageInvoiceId, "PAID")];
                case 3:
                    _a.sent();
                    return [4 /*yield*/, prisma_1.default.order.update({
                            where: { id: orderId },
                            data: { isPaid: true },
                        })];
                case 4:
                    updated = _a.sent();
                    return [2 /*return*/, updated];
                case 5:
                    error_3 = _a.sent();
                    throw error_3;
                case 6: return [2 /*return*/];
            }
        });
    });
}
function getDailyRevenueSummary(date) {
    return __awaiter(this, void 0, void 0, function () {
        var startDate, endDate, orders, serviceRevenue_1, totalRevenue_1, error_4;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    startDate = new Date(date);
                    startDate.setHours(0, 0, 0, 0);
                    endDate = new Date(date);
                    endDate.setHours(23, 59, 59, 999);
                    return [4 /*yield*/, prisma_1.default.order.findMany({
                            where: {
                                status: "COMPLETED",
                                OR: [
                                    { completedAt: { gte: startDate, lte: endDate } },
                                    { completedAt: null, createdAt: { gte: startDate, lte: endDate } },
                                ],
                            },
                            include: { items: true, customer: true },
                        })];
                case 1:
                    orders = _a.sent();
                    serviceRevenue_1 = {};
                    totalRevenue_1 = 0;
                    orders.forEach(function (order) {
                        var orderTotal = order.totalAmount || order.price || 0;
                        totalRevenue_1 += orderTotal;
                        order.items.forEach(function (item) {
                            serviceRevenue_1[item.serviceType] =
                                (serviceRevenue_1[item.serviceType] || 0) + item.price * item.quantity;
                        });
                    });
                    return [2 /*return*/, { totalRevenue: totalRevenue_1, serviceRevenue: serviceRevenue_1, orderCount: orders.length }];
                case 2:
                    error_4 = _a.sent();
                    throw error_4;
                case 3: return [2 /*return*/];
            }
        });
    });
}
