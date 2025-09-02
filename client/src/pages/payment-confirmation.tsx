import React, { useEffect } from "react";
import { useLocation } from "wouter";
import { telemetryEvents } from "@/lib/telemetry";

export default function PaymentConfirmation() {
  const [, nav] = useLocation();

  useEffect(() => {
    // Acquire orderId from one of the following:
    // 1) URL param e.g., /payment/confirm/:orderId
    // 2) Query string ?orderId=...
    // 3) Stripe session metadata in local storage set earlier
    let orderId = "";

    // Example: get from query string
    try {
      const q = new URLSearchParams(window.location.search);
      orderId = q.get("orderId") || "";
    } catch {}

    // Fallback: localStorage (if you saved it before redirecting to Stripe)
    if (!orderId) {
      orderId = localStorage.getItem("last_order_id") || "";
    }

    if (orderId) {
      // Track payment confirmation
      telemetryEvents.checkoutCompleted(orderId, 0);
      
      // small delay for UX (visible confirmation)
      const t = setTimeout(() => {
        nav(`/story-form?session_id=${orderId}`, { replace: true });
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [nav]);

  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Payment received ✔</h1>
      <p>We're getting your story ready… you'll be redirected shortly.</p>
    </div>
  );
}