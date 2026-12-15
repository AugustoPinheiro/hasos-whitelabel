import { getDb, migrate } from "../src/lib/db";

await migrate(getDb());
console.log("Tabelas prontas.");
process.exit(0);
