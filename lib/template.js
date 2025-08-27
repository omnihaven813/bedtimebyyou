import { readFileSync, existsSync } from "fs";

export function compile(tpl, data = {}) {
  return tpl.replace(/{{\s*([\w.]+)\s*}}/g, (_, key) => {
    const v = data[key];
    return (v === undefined || v === null) ? "" : String(v);
  });
}

export const templates = {
  storyReady: existsSync("emails/storyReady.html") ? readFileSync("emails/storyReady.html", "utf8") : "",
  episode1:   existsSync("emails/episode1.html")  ? readFileSync("emails/episode1.html", "utf8")  : "",
  magicLink:  existsSync("emails/magicLink.html") ? readFileSync("emails/magicLink.html", "utf8") : "",
  finale:     existsSync("emails/finale.html")    ? readFileSync("emails/finale.html", "utf8")    : "",
};