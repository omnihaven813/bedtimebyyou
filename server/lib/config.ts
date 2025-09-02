import fs from "node:fs";
import path from "node:path";

const p = path.join(process.cwd(), "config", "app.config.json");
export const appConfig = JSON.parse(fs.readFileSync(p, "utf8"));
export type AppConfig = typeof appConfig;