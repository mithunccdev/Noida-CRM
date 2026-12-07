import { localDb } from './localDb.js';
import { PgDB } from './pgDb.js';

const usePostgres = Boolean(process.env.DATABASE_URL);
export const dbMode = usePostgres ? 'postgres' : 'local';

export const db = usePostgres ? new PgDB(process.env.DATABASE_URL) : localDb;

export async function initDb() {
  if (usePostgres && typeof db.init === 'function') {
    await db.init();
  }
}

export default db;
