import { readFileSync, existsSync } from "fs";

export function compile(tpl, data = {}) {
  return tpl.replace(/{{\s*([\w.]+)\s*}}/g, (_, key) => {
    const v = data[key];
    return (v === undefined || v === null) ? "" : String(v);
  });
}

// Load templates with absolute paths
const loadTemplate = (filename) => {
  try {
    const filepath = new URL(`../emails/${filename}`, import.meta.url).pathname;
    if (!existsSync(filepath)) {
      console.warn(`Template file not found: ${filename}`);
      return "";
    }
    return readFileSync(filepath, "utf8");
  } catch (error) {
    console.error(`Error loading template ${filename}:`, error.message);
    return "";
  }
};

export const templates = {
  storyReady: loadTemplate("storyReady.html"),
  episode1:   loadTemplate("episode1.html"), 
  magicLink:  loadTemplate("magicLink.html"),
  finale:     loadTemplate("finale.html"),
};