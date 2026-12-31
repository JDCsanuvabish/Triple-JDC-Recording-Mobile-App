import { SQLiteDatabase } from 'expo-sqlite';
import { SCHEMA_SQL, MIGRATION_V2_SQL, MIGRATION_V3_SQL, MIGRATION_V4_SQL } from './schema';

const DATABASE_VERSION = 4;

export async function migrateDb(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current >= DATABASE_VERSION) return;

  await db.withTransactionAsync(async () => {
    if (current < 1) await db.execAsync(SCHEMA_SQL);
    if (current < 2) await db.execAsync(MIGRATION_V2_SQL);
    if (current < 3) await db.execAsync(MIGRATION_V3_SQL);
    if (current < 4) await db.execAsync(MIGRATION_V4_SQL);
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}