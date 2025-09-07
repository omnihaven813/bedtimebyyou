import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// --- TEMP HOTFIX: rewrite legacy endpoint to new authenticated endpoint ---
(() => {
  const orig = window.fetch.bind(window);
  let warned = false;
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input as any)?.url ?? String(input);
    if (typeof url === "string" && url.includes("/api/submit-story-form")) {
      const newUrl = url.replace("/api/submit-story-form", "/api/story/create");
      if (!warned) {
        console.warn("[Hotfix] Rewriting /api/submit-story-form -> /api/story/create");
        warned = true;
      }
      return orig(newUrl, init);
    }
    return orig(input, init);
  };
})();

createRoot(document.getElementById("root")!).render(<App />);
