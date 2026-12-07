export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { assertDatabaseConnection } = await import("./lib/db");
    await assertDatabaseConnection();
  }
}
