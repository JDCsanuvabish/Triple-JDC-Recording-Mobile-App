import { SQLiteDatabase } from 'expo-sqlite';
import { WorkingDay } from '@/types';
import { getBookingsForDay } from './bookings';
import { getFeeTotalsForDay } from './bookingFees';
import { getExpenseTotals } from './expenses';
import { calculateSettlement } from '@/logic/settlement';
import { DaySummary } from '@/logic/reports';

export async function getFinalizedSummaries(db: SQLiteDatabase): Promise<DaySummary[]> {
  const days = await db.getAllAsync<WorkingDay>(
    "SELECT * FROM working_days WHERE status = 'FINALIZED' ORDER BY work_date DESC, id DESC"
  );

  const result: DaySummary[] = [];
  for (const day of days) {
    const bookings = await getBookingsForDay(db, day.id);
    const feeTotals = await getFeeTotalsForDay(db, day.id);
    const expenses = await getExpenseTotals(db, day.id);
    result.push({
      day,
      settlement: calculateSettlement(day, day.end_odometer ?? day.start_odometer, bookings, feeTotals, expenses),
    });
  }
  return result;
}