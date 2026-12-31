import { SQLiteDatabase } from 'expo-sqlite';

export type Settings = {
  commission_rate: number;
  fuel_efficiency_km_per_l: number | null;
  fuel_price_per_liter: number | null; // centavos
};

export async function getSettings(db: SQLiteDatabase): Promise<Settings> {
  const row = await db.getFirstAsync<Settings>(
    'SELECT commission_rate, fuel_efficiency_km_per_l, fuel_price_per_liter FROM settings WHERE id = 1'
  );
  if (!row) throw new Error('Settings are missing.');
  return row;
}

// These are defaults for new entries. Saved bookings keep their own copies.
export async function saveSettings(db: SQLiteDatabase, s: Settings) {
  if (!(s.commission_rate >= 0 && s.commission_rate <= 1)) throw new Error('Commission must be from 0 to 100%.');
  if (!(s.fuel_efficiency_km_per_l && s.fuel_efficiency_km_per_l > 0)) {
    throw new Error('Fuel efficiency must be greater than zero.');
  }
  if (s.fuel_price_per_liter !== null && !(s.fuel_price_per_liter > 0)) {
    throw new Error('Fuel price must be greater than zero.');
  }
  await db.runAsync(
    'UPDATE settings SET commission_rate = ?, fuel_efficiency_km_per_l = ?, fuel_price_per_liter = ? WHERE id = 1',
    s.commission_rate,
    s.fuel_efficiency_km_per_l,
    s.fuel_price_per_liter
  );
}
