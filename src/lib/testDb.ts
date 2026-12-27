import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = new URL("../../supabase/migrations/", import.meta.url);

/** Base en memoria con las migraciones reales, para las pruebas de SQL. */
export async function openTestDb({ before }: { before?: string } = {}) {
  const db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE SCHEMA auth;
    GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('app.uid', true), '')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT 'authenticated'::text $$;
  `);
  const files = readdirSync(MIGRATIONS).filter((file) => file.endsWith(".sql")).sort();
  const apply = async (names: string[]) => {
    for (const name of names) await db.exec(readFileSync(new URL(name, MIGRATIONS), "utf-8"));
  };
  await apply(files.filter((name) => !before || name < before));

  return {
    db,
    /** Aplica las migraciones desde `before`, como al actualizar una base con partidas. */
    migrateRest: () => apply(files.filter((name) => before && name >= before)),
    one: async <T>(sql: string, params: unknown[] = []): Promise<T> => {
      const { rows } = await db.query<T>(sql, params);
      assert.ok(rows[0]);
      return rows[0];
    },
    /** Identidad de las siguientes consultas. */
    signIn: (userId: string) => db.query(`SELECT set_config('app.uid', $1, false)`, [userId]),
  };
}

export const testUser = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
