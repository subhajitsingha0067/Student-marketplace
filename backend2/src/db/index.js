import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool);

try {
  const result = await pool.query("SELECT NOW()");
  console.log("DB connected ✅", result.rows[0]);
} catch (error) {
  console.error("DB connection error ❌:", error.message)
  process.exit(1);
  
}
