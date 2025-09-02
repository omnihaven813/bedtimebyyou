import { sql } from "drizzle-orm";
import { db } from "../db";

export async function checkDatabaseHealth(): Promise<{ healthy: boolean; error?: string }> {
  try {
    // Simple health check query
    await db.execute(sql`SELECT 1`);
    return { healthy: true };
  } catch (error) {
    return { 
      healthy: false, 
      error: error instanceof Error ? error.message : "Database connection failed" 
    };
  }
}