// Single source of truth for absolute app URL
// In production, set APP_URL=https://bedtimebyyou.com
const fallback = process.env.NODE_ENV === 'production' 
  ? "https://bedtimebyyou.com" 
  : "https://8df5d919-95d3-4e4a-8eb5-cfddc5a4a600-00-2klilbsilz50q.picard.replit.dev";
export const BASE_URL = (process.env.APP_URL && process.env.APP_URL.trim()) ? process.env.APP_URL.trim() : fallback;

// Optional sanity log on boot
// console.log("[cfg] BASE_URL =", BASE_URL);