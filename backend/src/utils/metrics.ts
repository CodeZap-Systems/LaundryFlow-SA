// backend/src/utils/metrics.ts
// In-memory metrics for MVP monitoring + alerting. Replace with Prometheus/StatsD in production.

type MetricKey =
  | "ordersPerMinute"
  | "failedPayments"
  | "payfastWebhookFailures"
  | "vodapayWebhookFailures"
  | "refundsProcessed"
  | "cancelledOrders"
  | "noShowOrders";

export const metrics: Record<MetricKey, number> = {
  ordersPerMinute: 0,
  failedPayments: 0,
  payfastWebhookFailures: 0,
  vodapayWebhookFailures: 0,
  refundsProcessed: 0,
  cancelledOrders: 0,
  noShowOrders: 0,
};

export const incrementMetric = (key: MetricKey, value = 1): void => {
  if (metrics[key] === undefined) return;
  metrics[key] += value;
};

export const getMetrics = (): Record<MetricKey, number> => ({ ...metrics });

export const checkAlerts = (): string[] => {
  const alerts: string[] = [];
  if (metrics.failedPayments > 5) {
    alerts.push(`High failed payments: ${metrics.failedPayments}`);
  }
  if (metrics.payfastWebhookFailures > 3) {
    alerts.push(`PayFast webhook failures: ${metrics.payfastWebhookFailures}`);
  }
  if (metrics.vodapayWebhookFailures > 3) {
    alerts.push(`VodaPay webhook failures: ${metrics.vodapayWebhookFailures}`);
  }
  if (metrics.noShowOrders > 10) {
    alerts.push(`High no-show orders: ${metrics.noShowOrders}`);
  }
  return alerts;
};
