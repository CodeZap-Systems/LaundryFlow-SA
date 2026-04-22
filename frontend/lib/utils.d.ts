/**
 * Status Color Utilities - Shared across all verticals
 * Provides consistent color coding for status badges
 */
export declare const STATUS_COLORS: Record<string, Record<string, string>>;
/**
 * Get status color for a given status and category
 */
export declare function getStatusColor(status: string, category?: keyof typeof STATUS_COLORS): string;
/**
 * Format status string for display
 */
export declare function formatStatus(status: string): string;
/**
 * Format date to readable string
 */
export declare function formatDate(date: string | Date): string;
/**
 * Format date and time
 */
export declare function formatDateTime(date: string | Date): string;
/**
 * Format currency
 */
export declare function formatCurrency(amount: number, currency?: string): string;
/**
 * Format phone number
 */
export declare function formatPhone(phone: string): string;
//# sourceMappingURL=utils.d.ts.map