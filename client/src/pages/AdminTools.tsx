import React, { useState } from "react";

export default function AdminTools() {
  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState("qa@example.com");
  const [msg, setMsg] = useState("");

  async function simulate() {
    setMsg("Triggering…");
    try {
      const res = await fetch(`/api/stripe/mock-complete?orderId=${encodeURIComponent(orderId)}&email=${encodeURIComponent(email)}`, {
        headers: {
          // include token header if MOCK_WEBHOOK_TOKEN is set server-side
          ...(import.meta.env.VITE_MOCK_TOKEN ? { "x-mock-token": import.meta.env.VITE_MOCK_TOKEN } : {})
        }
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Mock failed");
      setMsg("OK — opening progress…");
      window.location.href = `/order/${orderId}/progress`;
    } catch (e:any) {
      setMsg("Error: " + e.message);
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-4 p-4">
      <h1 className="text-2xl font-bold">Admin Tools (Test Only)</h1>
      <input className="w-full border p-2 rounded" placeholder="orderId" value={orderId} onChange={e=>setOrderId(e.target.value)} />
      <input className="w-full border p-2 rounded" placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} />
      <button className="px-4 py-2 rounded bg-blue-600 text-white" onClick={simulate} disabled={!orderId}>
        Simulate Payment → Progress
      </button>
      <div className="text-sm text-gray-600">{msg}</div>
      <p className="text-xs text-gray-500">Requires server mock route enabled; do not expose publicly.</p>
    </div>
  );
}