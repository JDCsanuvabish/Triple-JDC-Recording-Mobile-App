import { SQLiteBindValue, SQLiteDatabase } from 'expo-sqlite';

// Parents come before children, so inserting in this order respects the foreign keys.
const TABLES = ['settings', 'working_days', 'bookings', 'booking_fees', 'expenses'] as const;
const APP_ID = 'trucking-recorder';

type Row = Record<string, SQLiteBindValue>;
type Backup = { app: string; version: number; createdAt: string; tables: Record<string, Row[]> };

async function schemaVersion(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

export async function createBackup(db: SQLiteDatabase): Promise<string> {
  const tables: Record<string, Row[]> = {};
  await db.withTransactionAsync(async () => {
    for (const table of TABLES) tables[table] = await db.getAllAsync<Row>(`SELECT * FROM ${table}`);
  });
  const backup: Backup = {
    app: APP_ID,
    version: await schemaVersion(db),
    createdAt: new Date().toISOString(),
    tables,
  };
  return JSON.stringify(backup);
}

// Replaces ALL current records. If anything fails, the transaction keeps the old ones.
export async function restoreBackup(db: SQLiteDatabase, text: string) {
  let backup: Backup;
  try {
    backup = JSON.parse(text);
  } catch {
    throw new Error('That file is not a backup of this app.');
  }
  if (backup?.app !== APP_ID || !TABLES.every((t) => Array.isArray(backup.tables?.[t]))) {
    throw new Error('That file is not a backup of this app.');
  }
  if (backup.version !== 3 && backup.version !== (await schemaVersion(db))) {
    throw new Error('This backup was made by a different version of the app.');
  }
  if (backup.tables.settings.length !== 1) throw new Error('The backup file is incomplete.');

  await db.withTransactionAsync(async () => {
    for (const table of [...TABLES].reverse()) await db.runAsync(`DELETE FROM ${table}`);
    for (const table of TABLES) {
      // Only column names that really exist are used to build the query.
      const info = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
      for (const row of backup.tables[table]) {
        // Columns missing from an older backup are left out so their defaults apply.
        const columns = info.map((c) => c.name).filter((c) => c in row);
        const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
        await db.runAsync(sql, columns.map((c) => row[c] ?? null));
      }
    }
    if (backup.version === 3) {
      await db.runAsync('UPDATE bookings SET commission_fee = CAST(ROUND(posted_payment * commission_rate) AS INTEGER)');
    }
  });
}
