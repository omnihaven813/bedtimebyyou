import { useEffect } from "react";

export default function Attach() {
  useEffect(() => {
    (async () => {
      const sessionId = new URLSearchParams(location.search).get("session_id") ?? "";
      if (sessionId) {
        try {
          await fetch("/api/orders/attach", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId })
          });
        } catch {}
      }
      location.replace(`/story-wizard${sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : ""}`);
    })();
  }, []);
  return <div className="p-6 text-center">Linking your purchase…</div>;
}