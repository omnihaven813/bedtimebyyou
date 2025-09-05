import { useEffect } from "react";
import { useLocation } from "wouter";

// This page is the target of Supabase magic-link emails (Auth -> URL Configuration -> Redirect URL)
// It finalizes the session (if needed), preserves session_id, then sends the user to Create Story.

export default function SupabaseCallback() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get("session_id") || "";

    // If we have a Stripe session_id, let the server set the cookie via /api/autologin first.
    async function go() {
      try {
        if (sid) {
          const r = await fetch(`/api/autologin?session_id=${encodeURIComponent(sid)}`, { credentials: "include" });
          await r.json().catch(()=>{});
        }
      } catch {}
      // Send to CREATE page (change if your route differs)
      setLocation("/create");
    }

    go();
  }, [setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-white text-lg">Almost there… opening your story builder.</div>
    </div>
  );
}