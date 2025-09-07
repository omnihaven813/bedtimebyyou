import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// TEMP fetch tracer – remove after fix
const __origFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : (input as any)?.url ?? String(input);
  if (typeof url === "string" && url.includes("/api/submit-story-form")) {
    // eslint-disable-next-line no-console
    console.warn("[TRACE submit-story-form]", { url, stack: new Error().stack });
  }
  return __origFetch(input, init);
};

createRoot(document.getElementById("root")!).render(<App />);
