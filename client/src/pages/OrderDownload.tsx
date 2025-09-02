import React, { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { telemetryEvents } from "@/lib/telemetry";

export default function OrderDownload() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const [location] = useLocation() as any; // not used, but keep for parity
  const [data, setData] = useState<any>(history?.state?.usr?.order || null);

  useEffect(() => {
    if (!data && id) {
      fetch(`/api/order/${id}`)
        .then((r) => r.json())
        .then(setData)
        .catch(() => {});
    }
  }, [id, data]);

  if (!data) return <p>Loading…</p>;
  if (data.status !== "ready") return <p>Still preparing your story…</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Your story is ready 🎉</h1>

      {data.audioUrl && (
        <audio 
          controls 
          src={data.audioUrl} 
          onPlay={() => telemetryEvents.audioPlayed(id)}
        />
      )}

      {data.pdfUrl && (
        <a 
          className="inline-block px-4 py-2 rounded bg-blue-600 text-white" 
          href={data.pdfUrl} 
          target="_blank" 
          rel="noreferrer"
          onClick={() => telemetryEvents.pdfDownloaded(id)}
        >
          Open PDF
        </a>
      )}

      <details>
        <summary className="cursor-pointer">View story JSON</summary>
        <pre className="bg-gray-50 p-4 rounded overflow-auto">
          {JSON.stringify(data.storyJson, null, 2)}
        </pre>
      </details>
    </div>
  );
}