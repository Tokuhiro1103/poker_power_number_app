import { neon } from "@neondatabase/serverless";
import pg from "pg";
import { readFileSync } from "node:fs";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const statements = readFileSync(new URL("../sql/schema.sql", import.meta.url), "utf8")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

if (new URL(url).hostname.endsWith("neon.tech")) {
  const n = neon(url);
  for (const s of statements) await n.query(s);
} else {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  for (const s of statements) await client.query(s);
  await client.end();
}
console.log("migrated");
