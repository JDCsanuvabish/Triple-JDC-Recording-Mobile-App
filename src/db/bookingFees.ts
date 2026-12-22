import { SQLiteDatabase } from 'expo-sqlite';
import { BookingFee } from '@/types';

export async function addFee(
  db: SQLiteDatabase,
  bookingId: number,
  category: string,
  amount: number,
  description: string | null
) {
  const row = await db.getFirstAsync<{ status: string }>(
    `SELECT d.status FROM bookings b
     JOIN working_days d ON d.id = b.working_day_id
     WHERE b.id = ?`,
    bookingId
  );
  if (!row) throw new Error('Booking not found.');
  if (row.status !== 'OPEN') throw new Error('This working day is already finalized.');

  await db.runAsync(
    'INSERT INTO booking_fees (booking_id, category, amount, description) VALUES (?, ?, ?, ?)',
    bookingId,
    category,
    amount,
    description
  );
}

export async function getFeesForBooking(db: SQLiteDatabase, bookingId: number): Promise<BookingFee[]> {
  return db.getAllAsync<BookingFee>(
    'SELECT * FROM booking_fees WHERE booking_id = ? ORDER BY id',
    bookingId
  );
}

// { bookingId: totalFeesInCentavos } for every booking of one day
export async function getFeeTotalsForDay(db: SQLiteDatabase, dayId: number): Promise<Record<number, number>> {
  const rows = await db.getAllAsync<{ booking_id: number; total: number }>(
    `SELECT b.id AS booking_id, COALESCE(SUM(f.amount), 0) AS total
     FROM bookings b
     LEFT JOIN booking_fees f ON f.booking_id = b.id
     WHERE b.working_day_id = ?
     GROUP BY b.id`,
    dayId
  );
  const totals: Record<number, number> = {};
  for (const r of rows) totals[r.booking_id] = r.total;
  return totals;
}
export async function deleteFee(db: SQLiteDatabase, feeId: number) {
  const row = await db.getFirstAsync<{ status: string }>(
    `SELECT d.status FROM booking_fees f
     JOIN bookings b ON b.id = f.booking_id
     JOIN working_days d ON d.id = b.working_day_id
     WHERE f.id = ?`,
    feeId
  );
  if (!row) throw new Error('Fee not found.');
  if (row.status !== 'OPEN') throw new Error('This working day is already finalized.');
  await db.runAsync('DELETE FROM booking_fees WHERE id = ?', feeId);
}