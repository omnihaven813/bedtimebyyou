import { useEffect } from "react";
import { useLocation } from "wouter";

export default function SupabaseCallback() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get("session_id") || "";

    async function run() {
      // If we came from Stripe via session_id, convert that session into a login cookie
      if (sid) {
        try {
          const r = await fetch(`/api/autologin?session_id=${encodeURIComponent(sid)}`, {
            credentials: "include",
          });
          await r.json().catch(() => {});
        } catch {}

        // Attach the order to the authenticated user
        try {
          await fetch("/api/orders/attach", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId: sid })
          });
        } catch {
          // If attach fails, continue with redirect (don't block login flow)
        }
      }
      
      // Go to story wizard (preserve session_id if present)
      const redirectUrl = sid ? `/story-wizard?session_id=${encodeURIComponent(sid)}` : "/story-wizard";
      setLocation(redirectUrl);
    }

    run();
  }, [setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-white text-lg">Almost there… opening your story builder.</div>
    </div>
  );
}