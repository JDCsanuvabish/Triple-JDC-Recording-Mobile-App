import { SQLiteDatabase } from 'expo-sqlite';

export type Settings = { commission_rate: number; fuel_efficiency_km_per_l: number | null };

export async function getSettings(db: SQLiteDatabase): Promise<Settings> {
  const row = await db.getFirstAsync<Settings>(
    'SELECT commission_rate, fuel_efficiency_km_per_l FROM settings WHERE id = 1'
  );
  if (!row) throw new Error('Settings are missing.');
  return row;
}

export async function setFuelEfficiency(db: SQLiteDatabase, kmPerLiter: number) {
  await db.runAsync('UPDATE settings SET fuel_efficiency_km_per_l = ? WHERE id = 1', kmPerLiter);
}