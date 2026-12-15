import { getDb, migrate } from "./lib/db";

if (process.env.DATABASE_URL) await migrate(getDb());
