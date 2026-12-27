export function inr(amount: number): string {
  return "₹" + (amount || 0).toLocaleString("en-IN");
}

export function formatDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

export const ORDER_STATUSES = [
  "placed",
  "accepted",
  "picked_up",
  "delivered",
  "rejected",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<string, string> = {
  placed: "Placed",
  accepted: "Accepted",
  picked_up: "Picked Up",
  delivered: "Delivered",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const SHOP_STATUS_LABELS: Record<string, string> = {
  pending: "Pending Approval",
  approved: "Approved",
  rejected: "Rejected",
  blocked: "Blocked",
};
