import { SQLiteDatabase } from 'expo-sqlite';
import { Booking } from '@/types';
import { getOpenDay } from './workingDays';

export type NewBooking = {
  source: 'LALAMOVE' | 'DIRECT';
  postedPayment: number; // centavos
  pickup: string;
  dropoff: string;
  tip: number; // centavos, 0 if none
  commissionRate: number; // 0.2 means 20%, ignored for Direct
};

export async function addBooking(db: SQLiteDatabase, input: NewBooking) {
  const day = await getOpenDay(db);
  if (!day) throw new Error('Start a working day first.');

  const rate = input.source === 'LALAMOVE' ? input.commissionRate : 0;


 const result = await db.runAsync(
    `INSERT INTO bookings
      (working_day_id, booking_date, source, posted_payment, pickup_location,
      dropoff_location, distance_km, commission_rate, tip)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    day.id,
    day.work_date,
    input.source,
    input.postedPayment,
    input.pickup,
    input.dropoff,
    rate,
    input.tip
  );
  return result.lastInsertRowId;
}

export async function getBookingsForDay(db: SQLiteDatabase, dayId: number): Promise<Booking[]> {
  return db.getAllAsync<Booking>(
    'SELECT * FROM bookings WHERE working_day_id = ? ORDER BY id DESC',
    dayId
  );
}

export async function getBookingById(db: SQLiteDatabase, id: number): Promise<Booking | null> {
  return db.getFirstAsync<Booking>('SELECT * FROM bookings WHERE id = ?', id);
}

async function assertBookingEditable(db: SQLiteDatabase, bookingId: number) {
  const row = await db.getFirstAsync<{ status: string }>(
    `SELECT d.status FROM bookings b
     JOIN working_days d ON d.id = b.working_day_id
     WHERE b.id = ?`,
    bookingId
  );
  if (!row) throw new Error('Booking not found.');
  if (row.status !== 'OPEN') throw new Error('This working day is already finalized.');
}

export async function updateBooking(db: SQLiteDatabase, id: number, input: NewBooking) {
  await assertBookingEditable(db, id);
 const rate = input.source === 'LALAMOVE' ? input.commissionRate : 0;

  await db.runAsync(
  `UPDATE bookings
   SET source = ?, posted_payment = ?, pickup_location = ?, dropoff_location = ?,
       commission_rate = ?, tip = ?
   WHERE id = ?`,
    input.source,
    input.postedPayment,
    input.pickup,
    input.dropoff,
    rate,
    input.tip,
    id
  );
}

export async function deleteBooking(db: SQLiteDatabase, id: number) {
  await assertBookingEditable(db, id);
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM booking_fees WHERE booking_id = ?', id);
    await db.runAsync('DELETE FROM bookings WHERE id = ?', id);
  });
}
