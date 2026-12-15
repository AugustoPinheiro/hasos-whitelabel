/** Runs once when the server starts: makes sure the tables exist. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  const { getDb, migrate } = await import("./lib/db");
  await migrate(getDb());
}
