import Database from "better-sqlite3";

const db = new Database("data.db");

// Initialize the credits table
db.exec(`
  CREATE TABLE IF NOT EXISTS entitlements (
    customer_id TEXT PRIMARY KEY,
    single_credits INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );
`);

const getEnt = db.prepare(`SELECT single_credits FROM entitlements WHERE customer_id = ?`);
const upsertEnt = db.prepare(`
  INSERT INTO entitlements (customer_id, single_credits, updated_at)
  VALUES (@customer_id, @single_credits, strftime('%s','now'))
  ON CONFLICT(customer_id) DO UPDATE SET
    single_credits = excluded.single_credits,
    updated_at = strftime('%s','now');
`);

export function addCredits(customerId: string, delta: number) {
  const row = getEnt.get(customerId) as { single_credits: number } | undefined;
  const current = row ? row.single_credits : 0;
  upsertEnt.run({ customer_id: customerId, single_credits: current + delta });
}

export function consumeOneCredit(customerId: string): boolean {
  const row = getEnt.get(customerId) as { single_credits: number } | undefined;
  if (!row || row.single_credits <= 0) return false;
  upsertEnt.run({ customer_id: customerId, single_credits: row.single_credits - 1 });
  return true;
}

export function getCredits(customerId: string): number {
  const row = getEnt.get(customerId) as { single_credits: number } | undefined;
  return row ? row.single_credits : 0;
}