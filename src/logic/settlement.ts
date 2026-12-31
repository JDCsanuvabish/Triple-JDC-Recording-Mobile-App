import { Booking, WorkingDay } from '@/types';
import { bookingFuelUsed, calculateBooking, calculateDayFuel } from './calculations';

export type Settlement = {
  bookingCount: number;
  postedTotal: number;
  feesTotal: number;
  tipsTotal: number;
  totalCustomerPayments: number;
  commissionTotal: number;
  earningsBeforeFuel: number;
  distanceKm: number;
  fuelPricePerLiter: number;
  kmPerLiter: number;
  liters: number;
  fuelExpense: number;
  bookingFuel: number;
  unbookedKm: number;
  unbookedFuel: number;
  incompleteCount: number;
  fuelCostPerKm: number | null;
  receiptCostPerKm: number | null;
  netAfterFuel: number;
  otherExpenses: number;
  gasReceipts: number;
  finalNet: number;
};

// All money amounts are in centavos.
export function calculateSettlement(
  day: WorkingDay,
  endOdometer: number,
  bookings: Booking[],
  feeTotals: Record<number, number>,
  expenses: { counted: number; recordOnly: number }
): Settlement | null {
  if (!day.fuel_price_per_liter || !day.fuel_efficiency_km_per_l) return null;

  let postedTotal = 0;
  let feesTotal = 0;
  let tipsTotal = 0;
  let commissionTotal = 0;
  let earningsBeforeFuel = 0;

  for (const b of bookings) {
    const c = calculateBooking(b, feeTotals[b.id] ?? 0);
    postedTotal += c.posted;
    feesTotal += c.fees;
    tipsTotal += c.tip;
    commissionTotal += c.commission;
    earningsBeforeFuel += c.earnings;
  }

  // Each completed booking carries its own fuel. Only driving that belongs to no booking
  // is estimated from the day's odometer, so nothing is counted twice.
  // Days without per-booking odometers therefore give the same result as before.
  let bookingFuel = 0;
  let bookedKm = 0;
  let bookedLiters = 0;
  for (const b of bookings) {
    if (b.end_odometer === null) continue;
    bookingFuel += bookingFuelUsed(b) ?? 0;
    bookedKm += b.distance_km;
    bookedLiters += b.fuel_liters ?? 0;
  }
  const distanceKm = endOdometer - day.start_odometer;
  const unbookedKm = Math.max(0, Math.round((distanceKm - bookedKm) * 1000) / 1000);
  const unbooked = calculateDayFuel(0, unbookedKm, day.fuel_efficiency_km_per_l, day.fuel_price_per_liter);
  const fuelExpense = bookingFuel + unbooked.fuelExpense;
  const netAfterFuel = earningsBeforeFuel - fuelExpense;

  return {
    bookingCount: bookings.length,
    postedTotal,
    feesTotal,
    tipsTotal,
    totalCustomerPayments: postedTotal + feesTotal + tipsTotal,
    commissionTotal,
    earningsBeforeFuel,
    distanceKm,
    fuelPricePerLiter: day.fuel_price_per_liter,
    kmPerLiter: day.fuel_efficiency_km_per_l,
    liters: bookedLiters + unbooked.liters,
    fuelExpense,
    bookingFuel,
    unbookedKm,
    unbookedFuel: unbooked.fuelExpense,
    incompleteCount: bookings.filter((b) => b.start_odometer !== null && b.end_odometer === null).length,
    fuelCostPerKm: distanceKm > 0 ? Math.round(fuelExpense / distanceKm) : null,
    receiptCostPerKm:
      expenses.recordOnly > 0 && distanceKm > 0
        ? Math.round(expenses.recordOnly / distanceKm)
        : null,
    netAfterFuel,
    otherExpenses: expenses.counted,
    gasReceipts: expenses.recordOnly,
    finalNet: netAfterFuel - expenses.counted,
  };
}