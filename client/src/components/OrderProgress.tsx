import React, { useEffect } from "react";
import { useOrderPoll } from "../hooks/useOrderPoll";
import { useLocation } from "wouter";

const steps = ["queued","processing","illustrating","narrating","ready"] as const;

export default function OrderProgress({ orderId }: { orderId: string }) {
  const [, nav] = useLocation();
  const { data, loading, err } = useOrderPoll(orderId, 2500);

  useEffect(() => {
    if (data?.status === "ready") {
      nav(`/order/${orderId}/download`, { replace: true });
    }
  }, [data?.status, nav, orderId]);

  if (loading) return <p>Loading…</p>;
  if (err) return <p className="text-red-500">Error: {err}</p>;
  if (!data) return <p>Not found.</p>;

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold">Building your story…</h2>
      <ol className="space-y-2">
        {steps.map((s) => {
          const active =
            s === (data.status as any) ||
            (s !== "ready" && steps.indexOf(s) < steps.indexOf(data.status as any));
          return (
            <li
              key={s}
              className={`p-2 rounded border ${active ? "border-green-500" : "border-gray-300"}`}
            >
              <strong className="capitalize">{s}</strong>
              {s === data.status ? " — in progress" : active ? " — done" : ""}
            </li>
          );
        })}
      </ol>

      {data.status === "error" && (
        <div className="text-red-600">
          We hit a snag: {data.error_message || "Unknown error"}
        </div>
      )}
    </div>
  );
}