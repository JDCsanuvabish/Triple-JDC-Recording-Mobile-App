import { Booking, WorkingDay } from '@/types';
import { calculateBooking, calculateDayFuel } from './calculations';

export type Settlement = {
  bookingCount: number;
  postedTotal: number;
  feesTotal: number;
  totalCustomerPayments: number;
  commissionTotal: number;
  earningsBeforeFuel: number;
  distanceKm: number;
  fuelPricePerLiter: number;
  kmPerLiter: number;
  liters: number;
  fuelExpense: number;
  netAfterFuel: number;
  otherExpenses: number;
  gasReceipts: number;
  finalNet: number;
  tipsTotal: number;
  fuelCostPerKm: number | null;
  receiptCostPerKm: number | null;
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
  let commissionTotal = 0;
  let earningsBeforeFuel = 0;
  let tipsTotal = 0;

  for (const b of bookings) {
    const c = calculateBooking(b, feeTotals[b.id] ?? 0);
    tipsTotal+= c.tip;
    postedTotal += c.posted;
    feesTotal += c.fees;
    commissionTotal += c.commission;
    earningsBeforeFuel += c.earnings;
  }

  const fuel = calculateDayFuel(
    day.start_odometer,
    endOdometer,
    day.fuel_efficiency_km_per_l,
    day.fuel_price_per_liter
  );
  const netAfterFuel = earningsBeforeFuel - fuel.fuelExpense;

  return {
    bookingCount: bookings.length,
    postedTotal,
    feesTotal,
    tipsTotal,
    totalCustomerPayments: postedTotal + feesTotal + tipsTotal,
    fuelCostPerKm: fuel.fuelCostPerKm,
    receiptCostPerKm:
  expenses.recordOnly > 0 && fuel.distanceKm > 0
    ? Math.round(expenses.recordOnly / fuel.distanceKm)
    : null,
    commissionTotal,
    earningsBeforeFuel,
    distanceKm: fuel.distanceKm,
    fuelPricePerLiter: day.fuel_price_per_liter,
    kmPerLiter: day.fuel_efficiency_km_per_l,
    liters: fuel.liters,
    fuelExpense: fuel.fuelExpense,
    netAfterFuel,
    otherExpenses: expenses.counted,
    gasReceipts: expenses.recordOnly,
    finalNet: netAfterFuel - expenses.counted,
  };
}