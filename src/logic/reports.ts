import { WorkingDay } from '@/types';
import { Settlement } from './settlement';
import { weekStartKey, weekLabel, monthLabel } from './dates';

export type DaySummary = { day: WorkingDay; settlement: Settlement | null };

export type PeriodTotals = {
  key: string;
  label: string;
  days: number;
  bookingCount: number;
  totalCustomerPayments: number;
  commissionTotal: number;
  earningsBeforeFuel: number;
  distanceKm: number;
  fuelExpense: number;
  netAfterFuel: number;
  otherExpenses: number;
  finalNet: number;
};

// All money amounts are in centavos.
export function groupSummaries(items: DaySummary[], mode: 'week' | 'month'): PeriodTotals[] {
  const map = new Map<string, PeriodTotals>();

  for (const { day, settlement: s } of items) {
    if (!s) continue; // days without fuel info cannot be calculated

    const key = mode === 'week' ? weekStartKey(day.work_date) : day.work_date.slice(0, 7);
    let p = map.get(key);
    if (!p) {
      p = {
        key,
        label: mode === 'week' ? weekLabel(key) : monthLabel(key),
        days: 0,
        bookingCount: 0,
        totalCustomerPayments: 0,
        commissionTotal: 0,
        earningsBeforeFuel: 0,
        distanceKm: 0,
        fuelExpense: 0,
        netAfterFuel: 0,
        otherExpenses: 0,
        finalNet: 0,
      };
      map.set(key, p);
    }

    p.days += 1;
    p.bookingCount += s.bookingCount;
    p.totalCustomerPayments += s.totalCustomerPayments;
    p.commissionTotal += s.commissionTotal;
    p.earningsBeforeFuel += s.earningsBeforeFuel;
    p.distanceKm += s.distanceKm;
    p.fuelExpense += s.fuelExpense;
    p.netAfterFuel += s.netAfterFuel;
    p.otherExpenses += s.otherExpenses;
    p.finalNet += s.finalNet;
  }

  return Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
}