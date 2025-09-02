// client/src/hooks/useOrderPoll.ts
import { useEffect, useRef, useState } from "react";

type OrderData = {
  status: "queued"|"processing"|"illustrating"|"narrating"|"ready"|"error";
  storyJson?: any;
  illustrations?: string[];
  audioUrl?: string;
  pdfUrl?: string;
  error_message?: string;
};

export function useOrderPoll(orderId: string, intervalMs = 2500) {
  const [data, setData] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function tick() {
      try {
        const res = await fetch(`/api/order/${orderId}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (!cancelled) {
          setData(json);
          setErr(null);
          setLoading(false);
          if (json.status === "ready" || json.status === "error") {
            if (timer.current) window.clearInterval(timer.current);
            timer.current = null;
          }
        }
      } catch (e:any) {
        if (!cancelled) {
          setErr(e.message);
          setLoading(false);
        }
      }
    }

    // immediate + interval
    tick();
    timer.current = window.setInterval(tick, intervalMs) as any;

    return () => {
      cancelled = true;
      if (timer.current) window.clearInterval(timer.current);
      timer.current = null;
    };
  }, [orderId, intervalMs]);

  return { data, loading, err };
}