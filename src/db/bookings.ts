import { SQLiteDatabase } from 'expo-sqlite';
import { Booking } from '@/types';
import { calculateTripFuel, resolveCommission } from '@/logic/calculations';
import { getOpenDay } from './workingDays';

export type NewBooking = {
  source: 'LALAMOVE' | 'DIRECT';
  postedPayment: number; // centavos
  pickup: string;
  dropoff: string;
  tip: number; // centavos, 0 if none
  startOdometer: number;
  commissionMode: 'PERCENT' | 'MANUAL';
  commissionRate: number; // PERCENT mode: 0.2 means 20%
  commissionFee: number; // MANUAL mode: centavos
};

function validate(input: NewBooking, dayStart: number) {
  if (!Number.isInteger(input.postedPayment) || input.postedPayment <= 0) {
    throw new Error('The booking amount must be greater than zero.');
  }
  if (!Number.isInteger(input.tip) || input.tip < 0) throw new Error('The tip cannot be negative.');
  if (!Number.isFinite(input.startOdometer) || input.startOdometer < dayStart) {
    throw new Error(`Starting odometer cannot be lower than the day's starting reading (${dayStart}).`);
  }
  return resolveCommission(
    input.source,
    input.postedPayment,
    input.commissionMode,
    input.commissionRate,
    input.commissionFee
  );
}

export async function addBooking(db: SQLiteDatabase, input: NewBooking) {
  const day = await getOpenDay(db);
  if (!day) throw new Error('Start a working day first.');
  const c = validate(input, day.start_odometer);

  const result = await db.runAsync(
    `INSERT INTO bookings
      (working_day_id, booking_date, source, posted_payment, pickup_location, dropoff_location,
       distance_km, commission_rate, commission_mode, commission_fee, tip, start_odometer)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
    day.id,
    day.work_date,
    input.source,
    input.postedPayment,
    input.pickup,
    input.dropoff,
    c.rate,
    c.mode,
    c.fee,
    input.tip,
    input.startOdometer
  );
  return result.lastInsertRowId;
}

export async function getAllBookings(db: SQLiteDatabase): Promise<Booking[]> {
  return db.getAllAsync<Booking>('SELECT * FROM bookings ORDER BY id DESC');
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
  const booking = await getBookingById(db, id);
  const day = await getOpenDay(db);
  if (!booking || !day) throw new Error('Booking not found.');
  const c = validate(input, day.start_odometer);

  // A completed trip is recalculated with its own saved efficiency and price.
  const trip =
    booking.end_odometer === null
      ? null
      : calculateTripFuel(
          input.startOdometer,
          booking.end_odometer,
          booking.fuel_efficiency_km_per_l ?? 0,
          booking.fuel_price_per_liter ?? 0
        );

  await db.runAsync(
    `UPDATE bookings
     SET source = ?, posted_payment = ?, pickup_location = ?, dropoff_location = ?,
         commission_rate = ?, commission_mode = ?, commission_fee = ?, tip = ?, start_odometer = ?,
         distance_km = ?, fuel_liters = ?, fuel_expense = ?, fuel_expense_per_km = ?
     WHERE id = ?`,
    input.source,
    input.postedPayment,
    input.pickup,
    input.dropoff,
    c.rate,
    c.mode,
    c.fee,
    input.tip,
    input.startOdometer,
    trip ? trip.distanceKm : booking.distance_km,
    trip?.liters ?? null,
    trip?.fuelExpense ?? null,
    trip?.perKm ?? null,
    id
  );
}

export type TripCompletion = {
  endOdometer: number;
  kmPerLiter: number;
  pricePerLiter: number; // centavos
  actualFuel: number | null; // centavos
  tip: number; // centavos, 0 if none
};

export async function completeBooking(db: SQLiteDatabase, id: number, input: TripCompletion) {
  await assertBookingEditable(db, id);
  const booking = await getBookingById(db, id);
  if (!booking || booking.start_odometer === null) {
    throw new Error('Add the starting odometer first using Edit Booking.');
  }
  if (input.actualFuel !== null && (!Number.isInteger(input.actualFuel) || input.actualFuel < 0)) {
    throw new Error('Actual fuel expense cannot be negative.');
  }
  if (!Number.isInteger(input.tip) || input.tip < 0) throw new Error('The tip cannot be negative.');
  const trip = calculateTripFuel(booking.start_odometer, input.endOdometer, input.kmPerLiter, input.pricePerLiter);

  await db.runAsync(
    `UPDATE bookings
     SET end_odometer = ?, distance_km = ?, fuel_efficiency_km_per_l = ?, fuel_price_per_liter = ?,
         fuel_liters = ?, fuel_expense = ?, fuel_expense_per_km = ?, actual_fuel_expense = ?, tip = ?
     WHERE id = ?`,
    input.endOdometer,
    trip.distanceKm,
    input.kmPerLiter,
    input.pricePerLiter,
    trip.liters,
    trip.fuelExpense,
    trip.perKm,
    input.actualFuel,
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
