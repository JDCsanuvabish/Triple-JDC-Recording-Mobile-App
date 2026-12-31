import { SQLiteDatabase } from 'expo-sqlite';
import { WorkingDay } from '@/types';
import { todayLocal } from '@/logic/dates';
import { getSettings } from './settings';

export async function getOpenDay(db: SQLiteDatabase): Promise<WorkingDay | null> {
  return db.getFirstAsync<WorkingDay>("SELECT * FROM working_days WHERE status = 'OPEN'");
}

export async function startWorkingDay(
  db: SQLiteDatabase,
  startOdometer: number,
  fuelPricePerLiter: number | null // centavos
) {
  const open = await getOpenDay(db);
  if (open) throw new Error('A working day is already open.');

  const settings = await getSettings(db);
  if (!settings.fuel_efficiency_km_per_l || settings.fuel_efficiency_km_per_l <= 0) {
    throw new Error('Set the vehicle fuel efficiency in Settings first.');
  }

  const result = await db.runAsync(
    `INSERT INTO working_days
       (work_date, start_odometer, fuel_price_per_liter, fuel_efficiency_km_per_l)
     VALUES (?, ?, ?, ?)`,
    todayLocal(),
    startOdometer,
    fuelPricePerLiter,
    settings.fuel_efficiency_km_per_l
  );
  return result.lastInsertRowId;
}

export async function getDayById(db: SQLiteDatabase, id: number): Promise<WorkingDay | null> {
  return db.getFirstAsync<WorkingDay>('SELECT * FROM working_days WHERE id = ?', id);
}

export async function finalizeWorkingDay(
  db: SQLiteDatabase,
  dayId: number,
  endOdometer: number,
  fuelPricePerLiter: number // centavos
) {
  const day = await getDayById(db, dayId);
  if (!day) throw new Error('Working day not found.');
  if (day.status !== 'OPEN') throw new Error('This working day is already finalized.');
  if (endOdometer < day.start_odometer) {
    throw new Error('Final odometer cannot be lower than the starting odometer.');
  }
  const trips = await db.getFirstAsync<{ open: number; last: number | null }>(
    `SELECT COUNT(CASE WHEN start_odometer IS NOT NULL AND end_odometer IS NULL THEN 1 END) AS open,
            MAX(COALESCE(end_odometer, start_odometer)) AS last
     FROM bookings WHERE working_day_id = ?`,
    dayId
  );
  if (trips && trips.open > 0) throw new Error('Complete every booking with its ending odometer first.');
  if (trips?.last != null && endOdometer < trips.last) {
    throw new Error(`Final odometer cannot be lower than the last booking reading (${trips.last}).`);
  }
  await db.runAsync(
    "UPDATE working_days SET end_odometer = ?, fuel_price_per_liter = ?, status = 'FINALIZED' WHERE id = ? AND status = 'OPEN'",
    endOdometer,
    fuelPricePerLiter,
    dayId
  );
}

// Permanently removes a finalized day with its bookings, fees and expenses.
export async function deleteWorkingDay(db: SQLiteDatabase, dayId: number) {
  const day = await getDayById(db, dayId);
  if (!day || day.status !== 'FINALIZED') throw new Error('Only finalized days can be deleted here.');

  // Children first, because they reference the rows deleted after them.
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'DELETE FROM booking_fees WHERE booking_id IN (SELECT id FROM bookings WHERE working_day_id = ?)',
      dayId
    );
    await db.runAsync('DELETE FROM bookings WHERE working_day_id = ?', dayId);
    await db.runAsync('DELETE FROM expenses WHERE working_day_id = ?', dayId);
    await db.runAsync('DELETE FROM working_days WHERE id = ?', dayId);
  });
}
