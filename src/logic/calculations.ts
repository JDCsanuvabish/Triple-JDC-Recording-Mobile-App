import { Booking } from '@/types';

export type BookingBreakdown = {
  posted: number;
  fees: number;
  totalCustomerPayment: number;
  commission: number;
  earnings: number; // before fuel
  tip: number;
};

// All money amounts are in centavos.
export function calculateBooking(b: Booking, feesTotal: number): BookingBreakdown {
  const commission = Math.round(b.posted_payment * b.commission_rate);
  const totalCustomerPayment = b.posted_payment + feesTotal + b.tip;
// Tips are not charged commission. Fees are reimbursed, so they cancel out.
const earnings = totalCustomerPayment - feesTotal - commission;
return { posted: b.posted_payment, fees: feesTotal, totalCustomerPayment, commission, tip: b.tip, earnings };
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
  const fuelCostPerKm = distanceKm > 0 ? Math.round(fuelExpense / distanceKm) : null;
  return { distanceKm, liters, fuelExpense, fuelCostPerKm };}