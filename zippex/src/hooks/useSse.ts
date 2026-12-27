"use client";

import { useEffect, useRef } from "react";

/**
 * Subscribe to a Server-Sent Events channel with automatic fallback polling.
 */
export function useSse(
  channel: string | null,
  onEvent: (data: unknown) => void,
  pollIntervalMs = 8000
) {
  const cbRef = useRef(onEvent);
  cbRef.current = onEvent;

  useEffect(() => {
    if (!channel) return;

    let closed = false;
    const url = `/api/sse?channel=${encodeURIComponent(channel)}`;
    let es: EventSource | null = null;

    try {
      es = new EventSource(url);
      es.onmessage = (evt) => {
        if (closed) return;
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed?.type === "connected") return;
          cbRef.current(parsed);
        } catch {
          cbRef.current({ type: "refresh" });
        }
      };
    } catch {
      /* fallback polling handles updates */
    }

    const timer = setInterval(() => {
      if (!closed) cbRef.current({ type: "poll" });
    }, pollIntervalMs);

    return () => {
      closed = true;
      clearInterval(timer);
      es?.close();
    };
  }, [channel, pollIntervalMs]);
}
