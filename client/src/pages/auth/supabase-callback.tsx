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
      }
      // Go directly to the story builder with session_id if available
      setLocation(sid ? `/story-form?session_id=${sid}` : "/story-form");
    }

    run();
  }, [setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-white text-lg">Almost there… opening your story builder.</div>
    </div>
  );
}