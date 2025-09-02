import React, { useEffect, useState } from "react";
import { useOrderPoll } from "../hooks/useOrderPoll";
import { useLocation } from "wouter";
import { telemetryEvents } from "@/lib/telemetry";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

const steps = ["queued","processing","illustrating","narrating","ready"] as const;

export default function OrderProgress({ orderId }: { orderId: string }) {
  const [, nav] = useLocation();
  const { data, loading, err } = useOrderPoll(orderId, 2500);

  const [retrying, setRetrying] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (data?.status === "ready") {
      telemetryEvents.orderReady(orderId, 0);
      nav(`/order/${orderId}/download`, { replace: true });
    } else if (data?.status === "error") {
      telemetryEvents.orderError(orderId, data.error_message || "Unknown error");
    } else if (data?.status) {
      telemetryEvents.orderStatus(orderId, data.status);
    }
  }, [data?.status, nav, orderId]);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const response = await apiRequest("POST", `/api/order/${orderId}/retry`);
      const result = await response.json();
      if (result.ok) {
        toast({ 
          title: "Retry initiated", 
          description: "Your story is being processed again" 
        });
        // Force reload to refresh the status
        window.location.reload();
      } else {
        throw new Error(result.error || "Retry failed");
      }
    } catch (error: any) {
      toast({ 
        title: "Retry failed", 
        description: error.message,
        variant: "destructive" 
      });
    } finally {
      setRetrying(false);
    }
  };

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
        <div className="space-y-3">
          <div className="text-red-600">
            We hit a snag: {data.error_message || "Unknown error"}
          </div>
          <Button 
            onClick={handleRetry} 
            disabled={retrying}
            variant="outline"
            className="flex items-center gap-2"
          >
            {retrying ? (
              <>Retrying...</>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                Retry Story Generation
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}