import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { openDatabase } from "./db/client.ts";
import { loadEnv } from "./env.ts";

const env = loadEnv();
const database = await openDatabase(env.DATABASE_URL);
const app = createApp({ env, db: database.db, fetch: globalThis.fetch });

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`RAYFOLIO API on http://localhost:${info.port} (${env.DATABASE_URL?.startsWith("postgres") ? "Postgres" : "embedded PGlite"}; AI ${env.XAI_API_KEY ? "on" : "off"}; billing ${env.PAYSTACK_SECRET_KEY ? "on" : "off"})`);
});

const stop = () => {
  server.close();
  void database.close().finally(() => process.exit(0));
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
