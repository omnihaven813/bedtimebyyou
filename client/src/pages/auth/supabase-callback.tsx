import { useEffect } from "react";
import { useLocation } from "wouter";
import { supabase } from "@/lib/supabase";

export default function SupabaseCallback() {
  const [, setLocation] = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id") || "";
    (async () => {
      try {
        await new Promise(r => setTimeout(r, 200));
        await supabase?.auth?.getSession?.();
        const next = sessionId ? `/post-checkout?session_id=${sessionId}` : "/library";
        window.history.replaceState({}, "", window.location.pathname + (sessionId ? `?session_id=${sessionId}` : ""));
        setLocation(next);
      } catch (e) {
        setLocation("/account");
      }
    })();
  }, [setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-white text-lg">Signing you in…</div>
    </div>
  );
}