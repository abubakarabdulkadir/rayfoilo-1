import { loadEnv } from "../env.ts";
import { openDatabase } from "./client.ts";

// Opening the database applies pending migrations.
const { close } = await openDatabase(loadEnv().DATABASE_URL);
await close();
console.log("Database is up to date.");
