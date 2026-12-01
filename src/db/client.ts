import "server-only";
import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool as PgPool } from "pg";
import ws from "ws";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Falta DATABASE_URL. Copia .env.example a .env y pon tu cadena de Neon.");

/**
 * Neon in the cloud: the serverless driver over WebSockets, which supports
 * interactive transactions (accepting invites, confirming a date).
 * A local Postgres (localhost) uses node-postgres, so the app runs offline too.
 */
function create() {
  if (/neon\.tech|neon\.build/.test(url!)) {
    neonConfig.webSocketConstructor = ws;
    return drizzleNeon(new NeonPool({ connectionString: url }), { schema });
  }
  return drizzlePg(new PgPool({ connectionString: url }), { schema }) as unknown as ReturnType<typeof drizzleNeon<typeof schema>>;
}

const globalForDb = globalThis as unknown as { db?: ReturnType<typeof create> };
export const db = globalForDb.db ?? create();
if (process.env.NODE_ENV !== "production") globalForDb.db = db;

export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
