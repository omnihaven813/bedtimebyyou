import React, { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";

export default function OrderDownload() {
  const { id } = useParams<{ id: string }>();
  const [location] = useLocation();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (id) {
      fetch(`/api/order/${id}`).then(r => r.json()).then(setData).catch(()=>{});
    }
  }, [id]);

  if (!data) return <p>Loading…</p>;
  if (data.status !== "ready") return <p>Still preparing your story…</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Your story is ready 🎉</h1>
      {data.audioUrl && (
        <audio controls src={data.audioUrl} />
      )}
      {/* Optional: link to PDF/story viewer */}
      {data.pdfUrl && (
        <a className="btn" href={data.pdfUrl} target="_blank" rel="noreferrer">Open PDF</a>
      )}
      {/* Example: download JSON or show preview */}
      <pre className="bg-gray-50 p-4 rounded overflow-auto">{JSON.stringify(data.storyJson, null, 2)}</pre>
    </div>
  );
}