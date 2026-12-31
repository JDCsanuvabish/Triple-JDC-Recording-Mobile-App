import { Booking } from '@/types';

export type BookingBreakdown = {
  posted: number;
  fees: number;
  totalCustomerPayment: number;
  commission: number;
  tip: number;
  earnings: number; // before fuel
};

// All money amounts are in centavos.
export function calculateBooking(b: Booking, feesTotal: number): BookingBreakdown {
  const commission = b.commission_fee;
  const totalCustomerPayment = b.posted_payment + feesTotal + b.tip;
  // Fees were paid by us first and reimbursed, so they cancel out. The tip is already
  // inside totalCustomerPayment and no commission is taken from it.
  const earnings = totalCustomerPayment - feesTotal - commission;
  return { posted: b.posted_payment, fees: feesTotal, totalCustomerPayment, commission, tip: b.tip, earnings };
}

// Works out the single commission amount from whichever mode is selected.
export function resolveCommission(
  source: 'LALAMOVE' | 'DIRECT',
  posted: number,
  mode: 'PERCENT' | 'MANUAL',
  rate: number, // used in PERCENT mode, 0.2 means 20%
  fee: number // used in MANUAL mode, centavos
) {
  if (source === 'DIRECT') return { mode: 'PERCENT' as const, rate: 0, fee: 0 };
  if (mode === 'MANUAL') {
    if (!Number.isInteger(fee) || fee < 0 || fee > posted) {
      throw new Error('The commission fee must be from 0 up to the booking amount.');
    }
    return { mode, rate: posted > 0 ? fee / posted : 0, fee };
  }
  if (!Number.isFinite(rate) || rate < 0 || rate > 1) throw new Error('Commission must be from 0 to 100%.');
  return { mode, rate, fee: Math.round(posted * rate) };
}

// 0.185 -> "18.5"
export const percentText = (rate: number) => String(Math.round(rate * 10000) / 100);

export function calculateTripFuel(
  startOdometer: number,
  endOdometer: number,
  kmPerLiter: number,
  pricePerLiter: number // centavos
) {
  if (!Number.isFinite(endOdometer) || endOdometer < startOdometer) {
    throw new Error('Ending odometer cannot be lower than the starting odometer.');
  }
  if (!(kmPerLiter > 0) || !(pricePerLiter > 0)) {
    throw new Error('Fuel efficiency and fuel price must be greater than zero.');
  }
  const distanceKm = Math.round((endOdometer - startOdometer) * 1000) / 1000;
  const liters = distanceKm / kmPerLiter;
  const fuelExpense = Math.round(liters * pricePerLiter);
  const perKm = distanceKm > 0 ? Math.round(fuelExpense / distanceKm) : null;
  return { distanceKm, liters, fuelExpense, perKm };
}

// Actual fuel wins over the estimate. null while the trip is not completed.
export function bookingFuelUsed(b: Booking): number | null {
  if (b.end_odometer === null) return null;
  return b.actual_fuel_expense ?? b.fuel_expense;
}

// Booking amount + tip - commission - fuel. null while the trip is not completed.
export function bookingNet(b: Booking): number | null {
  const fuel = bookingFuelUsed(b);
  return fuel === null ? null : b.posted_payment + b.tip - b.commission_fee - fuel;
}

// Fuel is calculated once per working day, from the odometer distance.
export function calculateDayFuel(
  startOdometer: number,
  endOdometer: number,
  kmPerLiter: number,
  pricePerLiter: number // centavos
) {
  const distanceKm = endOdometer - startOdometer;
  const liters = distanceKm / kmPerLiter;
  const fuelExpense = Math.round(liters * pricePerLiter);
  // null when the vehicle did not move, to avoid dividing by zero
  const fuelCostPerKm = distanceKm > 0 ? Math.round(fuelExpense / distanceKm) : null;
  return { distanceKm, liters, fuelExpense, fuelCostPerKm };
}