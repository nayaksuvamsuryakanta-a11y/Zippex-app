// Lightweight in-process pub/sub used to push Server-Sent Events.
// Works because all route handlers run in a single Node process in dev/prod.

type Listener = (data: unknown) => void;

const globalForSse = globalThis as unknown as {
  __zippexSseChannels?: Map<string, Set<Listener>>;
};

const channels =
  globalForSse.__zippexSseChannels ??
  (globalForSse.__zippexSseChannels = new Map<string, Set<Listener>>());

export function subscribe(channel: string, listener: Listener): () => void {
  let set = channels.get(channel);
  if (!set) {
    set = new Set();
    channels.set(channel, set);
  }
  set.add(listener);
  return () => {
    set.delete(listener);
    if (set.size === 0) channels.delete(channel);
  };
}

export function publish(channel: string, data: unknown): void {
  const set = channels.get(channel);
  if (!set) return;
  for (const listener of Array.from(set)) {
    try {
      listener(data);
    } catch {
      /* ignore listener errors */
    }
  }
}

/** Channel names used across the app. */
export const events = {
  shop: (shopId: string) => `shop:${shopId}`,
  order: (orderId: string) => `order:${orderId}`,
  driver: (driverId: string) => `driver:${driverId}`,
  driversPool: () => `drivers:pool`,
  adminOrders: () => `admin:orders`,
};
