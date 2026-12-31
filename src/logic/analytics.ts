import { Booking } from '@/types';
import { bookingFuelUsed, bookingNet } from './calculations';

// Everything here is added up from individual booking records. Money is in centavos.
export function bookingAnalytics(bookings: Booking[]) {
  const done = bookings.filter((b) => b.end_odometer !== null);
  const sum = (list: Booking[], pick: (b: Booking) => number) => list.reduce((t, b) => t + pick(b), 0);

  const totalKm = sum(done, (b) => b.distance_km);
  const fuelUsed = sum(done, (b) => bookingFuelUsed(b) ?? 0);
  const commissionTotal = sum(bookings, (b) => b.commission_fee);
  const lalamoveAmount = sum(bookings.filter((b) => b.source === 'LALAMOVE'), (b) => b.posted_payment);
  const withActual = done.filter((b) => b.actual_fuel_expense !== null);

  return {
    bookings: bookings.length,
    completed: done.length,
    totalKm,
    liters: sum(done, (b) => b.fuel_liters ?? 0),
    estimatedFuel: sum(done, (b) => b.fuel_expense ?? 0),
    actualFuel: withActual.length ? sum(withActual, (b) => b.actual_fuel_expense ?? 0) : null,
    fuelPerKm: totalKm > 0 ? Math.round(fuelUsed / totalKm) : null,
    commissionTotal,
    // Weighted by booking amount. Direct bookings have no commission, so they are left out.
    commissionRate: lalamoveAmount > 0 ? commissionTotal / lalamoveAmount : null,
    netEarnings: sum(done, (b) => bookingNet(b) ?? 0),
  };
}
